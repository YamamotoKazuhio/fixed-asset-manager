<?php

namespace Database\Seeders;

use App\Models\Asset;
use App\Models\AssetDisposal;
use Illuminate\Database\Seeder;

class AssetDisposalSeeder extends Seeder
{
    public function run(): void
    {
        $disposals = [
            [
                'asset_code' => 'AST-0008',
                'disposal_type' => '除却',
                'disposal_date' => '2026-03-31',
                'book_value' => 15000,
                'sale_price' => 0,
                'gain_or_loss' => -15000,
                'reason' => '老朽化およびサポート終了のため',
            ],
            [
                'asset_code' => 'AST-0015',
                'disposal_type' => '売却',
                'disposal_date' => '2026-03-31',
                'book_value' => 40000,
                'sale_price' => 55000,
                'gain_or_loss' => 15000,
                'reason' => 'オフィス改装に伴う不要什器売却',
            ],
        ];

        foreach ($disposals as $disposal) {
            $asset = Asset::where('asset_code', $disposal['asset_code'])->first();

            if ($asset) {
                AssetDisposal::firstOrCreate(
                    ['asset_id' => $asset->id],
                    [
                        'disposal_type' => $disposal['disposal_type'],
                        'disposal_date' => $disposal['disposal_date'],
                        'book_value' => $disposal['book_value'],
                        'sale_price' => $disposal['sale_price'],
                        'gain_or_loss' => $disposal['gain_or_loss'],
                        'reason' => $disposal['reason'],
                    ]
                );
            }
        }
    }
}