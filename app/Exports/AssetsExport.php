<?php

namespace App\Exports;

use App\Models\Asset;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;

class AssetsExport implements FromCollection, WithHeadings
{
    public function collection()
    {
        return Asset::all();
    }

    public function headings(): array
    {
        return [
            'ID', '資産番号', '資産名', '取得価額', '耐用年数', '設置場所', '作成日', '更新日'
        ];
    }
}
