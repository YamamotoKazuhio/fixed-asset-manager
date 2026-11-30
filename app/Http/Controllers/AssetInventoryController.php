<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\AssetInventory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AssetInventoryController extends Controller
{
    private function isAdminUser($user): bool
    {
        return $user && (int) $user->is_admin === 1;
    }

    public function index(Request $request)
    {
        $user = Auth::user();
        $isAdmin = $this->isAdminUser($user);

        // 検索パラメータの取得
        $filterDepartment = $isAdmin
            ? trim((string) $request->input('department', ''))
            : (string) ($user?->department ?? '');
        $filterAssetCode = trim((string) $request->input('asset_code', ''));
        $filterAssetName = trim((string) $request->input('asset_name', ''));

        // 対象資産の取得（is_admin=1 は全件、それ以外は所属部署のみ）
        $assetsQuery = Asset::query()->orderBy('asset_code', 'asc');
        if (!$isAdmin) {
            if (!empty($user?->department)) {
                $assetsQuery->where('department', $user->department);
            } else {
                $assetsQuery->whereRaw('1 = 0');
            }
        }
        $assets = $assetsQuery->get();

        // 対象資産に紐づく棚卸履歴を取得（資産ごとの最新レコードをマッピング）
        $assetIds = $assets->pluck('id');
        $inventories = AssetInventory::with('asset')
            ->whereIn('asset_id', $assetIds)
            ->latest('checked_date')
            ->latest('id')
            ->get();

        $latestByAssetId = [];
        foreach ($inventories as $inv) {
            if (!isset($latestByAssetId[$inv->asset_id])) {
                $latestByAssetId[$inv->asset_id] = $inv;
            }
        }

        // 各資産に行データを組み立てる
        $allRows = $assets->map(function ($asset) use ($latestByAssetId) {
            $latest = $latestByAssetId[$asset->id] ?? null;

            return [
                'row_key' => 'asset-' . $asset->id,
                'inventory_id' => $latest?->id,
                'asset_id' => $asset->id,
                'department' => $asset->department ?? '',
                'checked_date' => $latest?->checked_date ?? '',
                'asset_code' => $asset->asset_code ?? '',
                'asset_name' => $asset->name ?? '',
                'location' => $asset->location ?? '',
                'area' => $asset->area ?? '',
                'inventory_status' => $latest?->inventory_status ?? '未実施',
                'checked_by' => $latest?->checked_by ?? '',
                'notes' => $latest?->notes ?? '',
            ];
        })->values();

        // 権限＋検索条件で絞り込み
        $filteredRows = $allRows->filter(function ($row) use ($isAdmin, $user, $filterDepartment, $filterAssetCode, $filterAssetName) {
            if (!$isAdmin) {
                $userDept = (string) ($user?->department ?? '');
                if ($userDept === '' || (string) $row['department'] !== $userDept) {
                    return false;
                }
            } elseif ($filterDepartment !== '' && (string) $row['department'] !== $filterDepartment) {
                return false;
            }

            if (
                $filterAssetCode !== '' &&
                mb_stripos((string) $row['asset_code'], $filterAssetCode) === false
            ) {
                return false;
            }

            if (
                $filterAssetName !== '' &&
                mb_stripos((string) $row['asset_name'], $filterAssetName) === false
            ) {
                return false;
            }

            return true;
        })->values();

        // 1ページあたり最大10件でページネーション
        $perPage = 10;
        $currentPage = LengthAwarePaginator::resolveCurrentPage();
        $total = $filteredRows->count();
        $itemsForPage = $filteredRows->slice(($currentPage - 1) * $perPage, $perPage)->values();

        $paginatedRows = new LengthAwarePaginator(
            $itemsForPage,
            $total,
            $perPage,
            $currentPage,
            [
                'path' => $request->url(),
                'query' => $request->query(),
            ]
        );

        // 部署一覧（プルダウン用）
        $departments = $isAdmin
            ? Asset::whereNotNull('department')
                ->where('department', '!=', '')
                ->distinct()
                ->orderBy('department', 'asc')
                ->pluck('department')
                ->values()
            : collect(!empty($user?->department) ? [$user->department] : []);

        // 確認者候補（ログインユーザーと同じ部署のユーザー一覧）
        $departmentUsers = !empty($user?->department)
            ? User::where('department', $user->department)
                ->select('id', 'name', 'department', 'employee_number')
                ->orderBy('employee_number', 'asc')
                ->orderBy('name', 'asc')
                ->get()
            : collect();

        return Inertia::render('Assets/Inventories', [
            'assets' => $assets,
            'inventories' => $inventories,
            'rows' => $paginatedRows,
            'departments' => $departments,
            'departmentUsers' => $departmentUsers,
            'filters' => [
                'department' => $filterDepartment,
                'asset_code' => $filterAssetCode,
                'asset_name' => $filterAssetName,
            ],
            'filterInfo' => [
                'is_admin' => $isAdmin ? 1 : 0,
                'department' => $user?->department ?? '',
            ],
        ]);
    }

    private function syncAssetStatus(int $assetId, string $inventoryStatus): void
    {
        $asset = Asset::findOrFail($assetId);

        if ($inventoryStatus === '要修繕') {
            $asset->update(['status' => '要修繕']);
        } elseif ($inventoryStatus === '現物あり') {
            $asset->update(['status' => 'active']);
        }
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'asset_id' => 'required|exists:assets,id',
            'inventory_status' => 'required|in:未実施,現物あり,現物なし,要修繕,所在不明',
            'checked_date' => 'nullable|date',
            'checked_by' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:500',
        ]);

        $payload = [
            'asset_id' => $validated['asset_id'],
            'inventory_status' => $validated['inventory_status'],
            'checked_date' => $validated['checked_date'] ?: now()->toDateString(),
            'checked_by' => $validated['checked_by'] ?? '',
            'notes' => $validated['notes'] ?? '',
        ];

        AssetInventory::create($payload);
        $this->syncAssetStatus((int) $payload['asset_id'], $payload['inventory_status']);

        return redirect()->route('assets.inventories');
    }

    public function update(Request $request, AssetInventory $inventory)
    {
        $validated = $request->validate([
            'asset_id' => 'required|exists:assets,id',
            'inventory_status' => 'required|in:未実施,現物あり,現物なし,要修繕,所在不明',
            'checked_date' => 'nullable|date',
            'checked_by' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:500',
        ]);

        $payload = [
            'asset_id' => $validated['asset_id'],
            'inventory_status' => $validated['inventory_status'],
            'checked_date' => $validated['checked_date'] ?: now()->toDateString(),
            'checked_by' => $validated['checked_by'] ?? '',
            'notes' => $validated['notes'] ?? '',
        ];

        $inventory->update($payload);
        $this->syncAssetStatus((int) $payload['asset_id'], $payload['inventory_status']);

        return redirect()->route('assets.inventories');
    }

    public function destroy(AssetInventory $inventory)
    {
        $inventory->delete();

        return redirect()->route('assets.inventories');
    }
}