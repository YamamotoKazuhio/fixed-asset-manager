<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            // UserSeeder::class,
            AssetMasterSeeder::class,
            DepreciationSeeder::class,
            AssetLocationSeeder::class,
            AssetDisposalSeeder::class,
            AssetInventorySeeder::class,
        ]);
    }
}
