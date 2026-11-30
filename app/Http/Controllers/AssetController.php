<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\AssetsExport;
use App\Imports\AssetsImport;
use Carbon\Carbon;

class AssetController extends Controller
{
    /**
     * 権限（is_admin）および検索条件に応じた資産クエリを取得
     * is_admin = 1: 全件（department 検索があれば絞り込み）
     * is_admin = 0（それ以外）: 所属部署（department）一致のみ
     */
    private function getFilteredAssetsQuery(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user && (int) $user->is_admin === 1;

        $query = Asset::query();

        if (!$isAdmin) {
            $department = $user?->department;
            if (!empty($department)) {
                $query->where('department', $department);
            } else {
                $query->whereRaw('1 = 0');
            }
        } elseif ($request->filled('department')) {
            $query->where('department', $request->input('department'));
        }

        if ($request->filled('asset_code')) {
            $query->where('asset_code', 'like', '%' . trim((string) $request->input('asset_code')) . '%');
        }

        if ($request->filled('name')) {
            $query->where('name', 'like', '%' . trim((string) $request->input('name')) . '%');
        }

        return $query;
    }

    /**
     * 減価償却・現在帳簿価額の算出
     */
    private function enrichAssetWithDepreciation(Asset $asset, Carbon $today): Asset
    {
        $acquisitionDate = Carbon::parse($asset->acquisition_date);
        $acquisitionCost = (float) $asset->acquisition_cost;
        $usefulLife = (int) $asset->useful_life;
        $method = $asset->depreciation_method;

        // 取得日から現在日までの経過年数
        $yearsElapsed = $acquisitionDate->diffInYears($today);
        if ($yearsElapsed > $usefulLife) {
            $yearsElapsed = $usefulLife; // 耐用年数を上限とする
        }

        $depreciationTotal = 0;

        if ($method === '定額法') {
            // 定額法: (取得価額 / 耐用年数) * 経過年数
            if ($usefulLife > 0) {
                $annualDepreciation = $acquisitionCost / $usefulLife;
                $depreciationTotal = min($acquisitionCost, $annualDepreciation * $yearsElapsed);
            }
        } else {
            // 定率法（簡易計算: 200%定率法）
            $bookValue = $acquisitionCost;
            if ($usefulLife > 0) {
                $rate = (1 / $usefulLife) * 2;
                for ($i = 0; $i < $yearsElapsed; $i++) {
                    $annualDepreciation = $bookValue * $rate;
                    // 備忘価額1円まで
                    if ($bookValue - $annualDepreciation < 1) {
                        $annualDepreciation = max(0, $bookValue - 1);
                    }
                    $depreciationTotal += $annualDepreciation;
                    $bookValue -= $annualDepreciation;
                }
            }
        }

        $bookValue = max(1, $acquisitionCost - $depreciationTotal); // 帳簿価額（最低1円）

        $asset->current_book_value = round($bookValue);
        $asset->current_depreciation_total = round($depreciationTotal);

        return $asset;
    }

    public function index(Request $request)
    {
        $today = Carbon::today();
        $user = $request->user();
        $isAdmin = $user && (int) $user->is_admin === 1;

        $paginatedAssets = $this->getFilteredAssetsQuery($request)
            ->orderBy('asset_code', 'asc')
            ->paginate(10)
            ->withQueryString();

        $paginatedAssets->getCollection()->transform(function ($asset) use ($today) {
            return $this->enrichAssetWithDepreciation($asset, $today);
        });

        $departments = $isAdmin
            ? Asset::whereNotNull('department')
                ->where('department', '!=', '')
                ->distinct()
                ->orderBy('department', 'asc')
                ->pluck('department')
                ->values()
            : collect(!empty($user?->department) ? [$user->department] : []);

        return Inertia::render('Assets/Index', [
            'assets' => $paginatedAssets,
            'departments' => $departments,
            'filters' => [
                'asset_code' => (string) $request->input('asset_code', ''),
                'name' => (string) $request->input('name', ''),
                'department' => $isAdmin ? (string) $request->input('department', '') : (string) ($user?->department ?? ''),
            ],
            'filterInfo' => [
                'is_admin' => $isAdmin ? 1 : 0,
                'department' => $user?->department ?? '',
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'asset_code' => 'required|string|max:50|unique:assets',
            'name' => 'required|string|max:255',
            'acquisition_cost' => 'required|numeric|min:0',
            'acquisition_date' => 'required|date',
            'useful_life' => 'required|integer|min:1',
            'depreciation_method' => 'required|string|max:50',
            'department' => 'required|string|max:255',
            'location' => 'nullable|string|max:255',
            'area' => 'nullable|string|max:255',
            'status' => 'required|string|max:50',
        ]);

        Asset::create($validated);

        return redirect()->route('assets.index');
    }

    public function update(Request $request, Asset $asset)
    {
        $validated = $request->validate([
            'asset_code' => 'required|string|max:50|unique:assets,asset_code,' . $asset->id,
            'name' => 'required|string|max:255',
            'acquisition_cost' => 'required|numeric|min:0',
            'acquisition_date' => 'required|date',
            'useful_life' => 'required|integer|min:1',
            'depreciation_method' => 'required|string|max:50',
            'department' => 'required|string|max:255',
            'location' => 'nullable|string|max:255',
            'area' => 'nullable|string|max:255',
            'status' => 'required|string|max:50',
        ]);

        $asset->update($validated);

        return redirect()->route('assets.index');
    }

    public function destroy(Asset $asset)
    {
        $asset->delete();

        return redirect()->route('assets.index');
    }

    public function export(Request $request)
    {
        $filename = 'assets_' . date('Ymd_His') . '.csv';

        $headers = [
            'Content-type'        => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename={$filename}",
            'Pragma'              => 'no-cache',
            'Cache-Control'       => 'must-revalidate, post-check=0, pre-check=0',
            'Expires'             => '0',
        ];

        $query = $this->getFilteredAssetsQuery($request)->orderBy('id', 'asc');

        $callback = function () use ($query) {
            $file = fopen('php://output', 'w');

            // UTF-8のBOMを出力（Excelで文字化けを防ぐため）
            fprintf($file, chr(0xEF) . chr(0xBB) . chr(0xBF));

            // 正しいヘッダー行の定義
            fputcsv($file, [
                'ID', '資産番号', '資産名', '取得価額', '取得年月日',
                '耐用年数', '償却方法', '管理部門', '設置場所', 'エリア',
                'ステータス', '作成日', '更新日',
            ]);

            // データの書き出し
            $query->get()->each(function ($asset) use ($file) {
                fputcsv($file, [
                    $asset->id,
                    $asset->asset_code,
                    $asset->name,
                    $asset->acquisition_cost,
                    $asset->acquisition_date,
                    $asset->useful_life,
                    $asset->depreciation_method,
                    $asset->department,
                    $asset->location,
                    $asset->area,
                    $asset->status,
                    $asset->created_at,
                    $asset->updated_at,
                ]);
            });

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|mimes:xlsx,csv,txt',
        ]);

        Excel::import(new AssetsImport, $request->file('file'));

        return redirect()->route('assets.index')->with('success', '資産データをインポートしました。');
    }
}