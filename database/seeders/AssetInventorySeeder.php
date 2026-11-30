<?php

namespace Database\Seeders;

use App\Models\Asset;
use App\Models\AssetInventory;
use Illuminate\Database\Seeder;

class AssetInventorySeeder extends Seeder
{
    public function run(): void
    {
        $assets = Asset::orderBy('id')->get();
        $inspectors = [
            'システム部' => 'admin_user',
            '総務部' => 'som_b',
            '営業部' => 'eig_b',
            '開発部' => 'kai_b',
            '製造部' => 'sei_b',
        ];

        foreach ($assets as $asset) {
            $checkedBy = $inspectors[$asset->department] ?? 'admin_user';

            AssetInventory::firstOrCreate(
                [
                    'asset_id' => $asset->id,
                    'checked_date' => '2026-03-15',
                ],
                [
                    'inventory_status' => '現物あり',
                    'checked_by' => $checkedBy,
                    'notes' => "{$asset->department} 定期実査にて現物確認完了",
                ]
            );
        }
    }
}