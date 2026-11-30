<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AssetDisposal extends Model
{
    use HasFactory;

    protected $fillable = [
        'asset_id',
        'disposal_type',
        'disposal_date',
        'book_value',
        'sale_price',
        'gain_or_loss',
        'reason',
    ];

    public function asset()
    {
        return $this->belongsTo(Asset::class);
    }
}
