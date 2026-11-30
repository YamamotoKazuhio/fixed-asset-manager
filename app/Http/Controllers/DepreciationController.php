<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Carbon\Carbon;
use Illuminate\Support\Facades\Response;

class DepreciationController extends Controller
{
    public function index()
    {
        $assets = Asset::all()->map(function ($asset) {
            $cost = (float) $asset->acquisition_cost;
            $usefulLife = (int) $asset->useful_life;
            $method = $asset->depreciation_method;
            
            // 簡易計算ロジック（定額法 / 定率法）
            $annualDepreciation = 0;
            if ($usefulLife > 0) {
                if ($method === '定額法') {
                    $annualDepreciation = $cost / $usefulLife;
                } else {
                    $rate = 1 / $usefulLife * 2;
                    $annualDepreciation = $cost * $rate;
                }
            }

            // 経過年数の算出（取得日から現在まで）
            $acquired = Carbon::parse($asset->acquisition_date);
            $elapsedYears = max(1, $acquired->diffInYears(Carbon::now()));
            
            // 累計償却額と期末帳簿価額の概算
            $accumulatedDepreciation = min($cost, $annualDepreciation * $elapsedYears);
            $bookValue = max(1, $cost - $accumulatedDepreciation);

            // シミュレーション（次年度以降3年間の予測）
            $simulation = [];
            $currentBookValue = $bookValue;
            for ($i = 1; $i <= 3; $i++) {
                $dep = ($method === '定額法') ? ($cost / $usefulLife) : ($currentBookValue * (1 / $usefulLife * 2));
                $dep = min($currentBookValue, $dep);
                $currentBookValue = max(1, $currentBookValue - $dep);
                $simulation[] = [
                    'year' => Carbon::now()->year + $i,
                    'depreciation' => round($dep),
                    'book_value' => round($currentBookValue),
                ];
            }

            return [
                'id' => $asset->id,
                'asset_code' => $asset->asset_code,
                'name' => $asset->name,
                'acquisition_cost' => $cost,
                'acquisition_date' => $asset->acquisition_date,
                'useful_life' => $usefulLife,
                'depreciation_method' => $method,
                'department' => $asset->department,
                'status' => $asset->status,
                'annual_depreciation' => round($annualDepreciation),
                'book_value' => round($bookValue),
                'simulation' => $simulation,
            ];
        });

        return Inertia::render('Assets/Depreciation', [
            'assets' => $assets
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
            'status' => 'required|string|max:50',
        ]);

        Asset::create($validated);

        return redirect()->route('assets.depreciation');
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
            'status' => 'required|string|max:50',
        ]);

        $asset->update($validated);

        return redirect()->route('assets.depreciation');
    }

    public function destroy(Asset $asset)
    {
        $asset->delete();
        return redirect()->route('assets.depreciation');
    }

    /**
     * エクスポート処理（CSVダウンロード）
     */
    public function export()
    {
        $filename = 'depreciation_assets_' . date('Ymd_His') . '.csv';
        $assets = Asset::all();

        $headers = [
            "Content-Type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=\"$filename\"",
        ];

        $callback = function() use ($assets) {
            $file = fopen('php://output', 'w');
            // BOM付与（Excelでの文字化け防止）
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));

            // ヘッダー行
            fputcsv($file, ['資産番号', '資産名', '取得価額', '取得年月日', '耐用年数', '償却方法', '管理部門', 'ステータス']);

            // データ行
            foreach ($assets as $asset) {
                fputcsv($file, [
                    $asset->asset_code,
                    $asset->name,
                    $asset->acquisition_cost,
                    $asset->acquisition_date,
                    $asset->useful_life,
                    $asset->depreciation_method,
                    $asset->department,
                    $asset->status,
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * インポート処理（CSV/Excelファイルアップロード）
     */
    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt,xlsx,xls',
        ]);

        $file = $request->file('file');
        
        if (($handle = fopen($file->getRealPath(), 'r')) !== FALSE) {
            // ヘッダー行をスキップ
            fgetcsv($handle);

            while (($data = fgetcsv($handle)) !== FALSE) {
                if (count($data) < 8) {
                    continue;
                }

                Asset::updateOrCreate(
                    ['asset_code' => $data[0]], // 資産番号をキーに重複確認・更新
                    [
                        'name' => $data[1],
                        'acquisition_cost' => $data[2],
                        'acquisition_date' => $data[3],
                        'useful_life' => $data[4],
                        'depreciation_method' => $data[5],
                        'department' => $data[6],
                        'status' => $data[7] ?? 'active',
                    ]
                );
            }
            fclose($handle);
        }

        return redirect()->route('assets.depreciation');
    }
}