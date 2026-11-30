<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\AssetDisposal;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Carbon\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AssetDisposalController extends Controller
{
    private function isAdminUser($user): bool
    {
        return $user && (int) $user->is_admin === 1;
    }

    private function calculateBookValue(Asset $asset): float
    {
        $cost = (float) $asset->acquisition_cost;
        $usefulLife = (int) $asset->useful_life ?: 1;
        $acquired = Carbon::parse($asset->acquisition_date);
        $elapsedYears = max(1, $acquired->diffInYears(Carbon::now()));
        $annualDepreciation = $cost / $usefulLife;

        return round(max(1, $cost - min($cost, $annualDepreciation * $elapsedYears)));
    }

    private function getFilteredDisposalsQuery(Request $request)
    {
        $user = $request->user();
        $isAdmin = $this->isAdminUser($user);
        $userDepartment = trim((string) ($user?->department ?? ''));

        $query = AssetDisposal::with('asset');

        // 権限による表示範囲制御（is_admin=1 は全件、is_admin=0 は所属部署のみ）
        if (!$isAdmin) {
            if ($userDepartment !== '') {
                $query->whereHas('asset', function ($assetQuery) use ($userDepartment) {
                    $assetQuery->where('department', $userDepartment);
                });
            } else {
                $query->whereRaw('1 = 0');
            }
        } elseif ($request->filled('department')) {
            $dept = trim((string) $request->input('department'));
            $query->whereHas('asset', function ($assetQuery) use ($dept) {
                $assetQuery->where('department', $dept);
            });
        }

        // 処理日検索
        if ($request->filled('disposal_date')) {
            $disposalDate = trim((string) $request->input('disposal_date'));
            $query->whereDate('disposal_date', $disposalDate);
        }

        // 資産名 / 番号検索
        if ($request->filled('asset_keyword')) {
            $keyword = trim((string) $request->input('asset_keyword'));
            $query->whereHas('asset', function ($assetQuery) use ($keyword) {
                $assetQuery->where(function ($sub) use ($keyword) {
                    $sub->where('name', 'like', '%' . $keyword . '%')
                        ->orWhere('asset_code', 'like', '%' . $keyword . '%');
                });
            });
        }

        // 種別検索（除却 / 売却 / 滅失）
        if ($request->filled('disposal_type')) {
            $disposalType = trim((string) $request->input('disposal_type'));
            $query->where('disposal_type', $disposalType);
        }

        return $query;
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $isAdmin = $this->isAdminUser($user);
        $userDepartment = trim((string) ($user?->department ?? ''));

        // 対象資産クエリ（is_admin=1 は全データ、is_admin=0 は所属部署の物品のみ）
        $activeAssetsQuery = Asset::whereDoesntHave('disposal')->orderBy('asset_code', 'asc');
        $allAssetsQuery = Asset::orderBy('asset_code', 'asc');

        if (!$isAdmin) {
            if ($userDepartment !== '') {
                $activeAssetsQuery->where('department', $userDepartment);
                $allAssetsQuery->where('department', $userDepartment);
            } else {
                $activeAssetsQuery->whereRaw('1 = 0');
                $allAssetsQuery->whereRaw('1 = 0');
            }
        }

        $activeAssets = $activeAssetsQuery->get()->map(function ($asset) {
            return [
                'id' => $asset->id,
                'asset_code' => $asset->asset_code,
                'name' => $asset->name,
                'department' => $asset->department ?? '',
                'acquisition_cost' => (float) $asset->acquisition_cost,
                'book_value' => $this->calculateBookValue($asset),
            ];
        })->values();

        $allAssets = $allAssetsQuery->get()->map(function ($asset) {
            return [
                'id' => $asset->id,
                'asset_code' => $asset->asset_code,
                'name' => $asset->name,
                'department' => $asset->department ?? '',
                'acquisition_cost' => (float) $asset->acquisition_cost,
                'book_value' => $this->calculateBookValue($asset),
            ];
        })->values();

        $disposals = $this->getFilteredDisposalsQuery($request)
            ->latest('disposal_date')
            ->latest('id')
            ->paginate(10)
            ->withQueryString();

        $departments = $isAdmin
            ? Asset::whereNotNull('department')
                ->where('department', '!=', '')
                ->distinct()
                ->orderBy('department', 'asc')
                ->pluck('department')
                ->values()
            : collect($userDepartment !== '' ? [$userDepartment] : []);

        return Inertia::render('Assets/Disposals', [
            'activeAssets' => $activeAssets,
            'assets' => $allAssets,
            'disposals' => $disposals,
            'departments' => $departments,
            'filters' => [
                'disposal_date' => (string) $request->input('disposal_date', ''),
                'department' => $isAdmin ? (string) $request->input('department', '') : $userDepartment,
                'asset_keyword' => (string) $request->input('asset_keyword', ''),
                'disposal_type' => (string) $request->input('disposal_type', ''),
            ],
            'filterInfo' => [
                'is_admin' => $isAdmin ? 1 : 0,
                'department' => $userDepartment,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'asset_id' => 'required|exists:assets,id',
            'disposal_type' => 'required|in:除却,売却,滅失',
            'disposal_date' => 'required|date',
            'sale_price' => 'nullable|numeric|min:0',
            'reason' => 'nullable|string|max:500',
        ]);

        $asset = Asset::findOrFail($validated['asset_id']);

        $bookValue = $this->calculateBookValue($asset);
        $salePrice = ($validated['disposal_type'] === '売却') ? (float) ($validated['sale_price'] ?? 0) : 0;
        $gainOrLoss = $salePrice - $bookValue;

        AssetDisposal::create([
            'asset_id' => $asset->id,
            'disposal_type' => $validated['disposal_type'],
            'disposal_date' => $validated['disposal_date'],
            'book_value' => round($bookValue),
            'sale_price' => round($salePrice),
            'gain_or_loss' => round($gainOrLoss),
            'reason' => $validated['reason'],
        ]);

        // 資産マスター側のステータスを更新
        $asset->update(['status' => $validated['disposal_type']]);

        return redirect()->route('assets.disposals');
    }

    public function update(Request $request, AssetDisposal $disposal)
    {
        $validated = $request->validate([
            'asset_id' => 'required|exists:assets,id',
            'disposal_type' => 'required|in:除却,売却,滅失',
            'disposal_date' => 'required|date',
            'sale_price' => 'nullable|numeric|min:0',
            'reason' => 'nullable|string|max:500',
        ]);

        $asset = Asset::findOrFail($validated['asset_id']);

        $bookValue = $this->calculateBookValue($asset);
        $salePrice = ($validated['disposal_type'] === '売却') ? (float) ($validated['sale_price'] ?? 0) : 0;
        $gainOrLoss = $salePrice - $bookValue;

        if ($disposal->asset_id !== (int) $validated['asset_id']) {
            if ($disposal->asset) {
                $disposal->asset->update(['status' => '稼働中']);
            }
            $asset->update(['status' => $validated['disposal_type']]);
        } else {
            $asset->update(['status' => $validated['disposal_type']]);
        }

        $disposal->update([
            'asset_id' => $asset->id,
            'disposal_type' => $validated['disposal_type'],
            'disposal_date' => $validated['disposal_date'],
            'book_value' => round($bookValue),
            'sale_price' => round($salePrice),
            'gain_or_loss' => round($gainOrLoss),
            'reason' => $validated['reason'],
        ]);

        return redirect()->route('assets.disposals');
    }

    public function destroy(AssetDisposal $disposal)
    {
        if ($disposal->asset) {
            $disposal->asset->update(['status' => '稼働中']);
        }

        $disposal->delete();

        return redirect()->route('assets.disposals');
    }

    public function export(Request $request)
    {
        $fileName = 'asset_disposals_' . date('Ymd_His') . '.csv';
        $filteredQuery = $this->getFilteredDisposalsQuery($request)
            ->latest('disposal_date')
            ->latest('id');

        return new StreamedResponse(function () use ($filteredQuery) {
            $handle = fopen('php://output', 'w');

            // Excel等での文字化けを防ぐためのBOM付与
            fwrite($handle, "\xEF\xBB\xBF");

            // CSVヘッダーの出力
            fputcsv($handle, ['処理日', '管理部署', '資産コード', '資産名', '処理種別', '帳簿価額', '売却価額', '損益', '理由']);

            // データをチャンク分割してメモリ効率良く出力
            $filteredQuery->chunk(100, function ($disposals) use ($handle) {
                foreach ($disposals as $item) {
                    fputcsv($handle, [
                        $item->disposal_date,
                        $item->asset?->department ?? '',
                        $item->asset?->asset_code ?? '',
                        $item->asset?->name ?? '',
                        $item->disposal_type,
                        $item->book_value,
                        $item->sale_price,
                        $item->gain_or_loss,
                        $item->reason,
                    ]);
                }
            });

            fclose($handle);
        }, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
        ]);
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt',
        ]);

        $file = $request->file('file');
        $handle = fopen($file->getRealPath(), 'r');

        // 1行目のヘッダーをスキップ
        fgetcsv($handle);

        while (($row = fgetcsv($handle)) !== false) {
            $disposalDate = $row[0] ?? null;
            $assetCode = $row[2] ?? ($row[1] ?? null);
            $disposalType = $row[4] ?? ($row[3] ?? null);
            $salePrice = (float) ($row[6] ?? ($row[5] ?? 0));
            $reason = $row[8] ?? ($row[7] ?? null);

            if (!$assetCode || !$disposalDate || !in_array($disposalType, ['除却', '売却', '滅失'])) {
                continue;
            }

            $asset = Asset::where('asset_code', $assetCode)->first();
            if (!$asset) {
                continue;
            }

            $bookValue = $this->calculateBookValue($asset);
            $parsedSalePrice = ($disposalType === '売却') ? $salePrice : 0;
            $gainOrLoss = $parsedSalePrice - $bookValue;

            AssetDisposal::updateOrCreate(
                [
                    'asset_id' => $asset->id,
                ],
                [
                    'disposal_type' => $disposalType,
                    'disposal_date' => $disposalDate,
                    'book_value' => round($bookValue),
                    'sale_price' => round($parsedSalePrice),
                    'gain_or_loss' => round($gainOrLoss),
                    'reason' => $reason,
                ]
            );

            $asset->update(['status' => $disposalType]);
        }

        fclose($handle);

        return redirect()->route('assets.disposals');
    }
}