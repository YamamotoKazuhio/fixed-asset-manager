<?php

namespace App\Imports;

use App\Models\Asset;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class AssetsImport implements ToModel, WithHeadingRow
{
    public function model(array $row)
    {
        return new Asset([
            'asset_number' => $row['shi_chan_hao'] ?? $row['asset_number'], // カラム名に合わせて調整
            'name'         => $row['shi_chan_ming'] ?? $row['name'],
            'price'        => $row['qu_de_jia_e'] ?? $row['price'],
            'useful_life'  => $row['nai_yong_nian_shu'] ?? $row['useful_life'],
            'location'     => $row['she_zhi_chang_suo'] ?? $row['location'],
        ]);
    }
}