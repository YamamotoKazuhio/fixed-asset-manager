<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AssetLocation extends Model
{
    use HasFactory;

    protected $fillable = [
        'asset_id',
        'previous_department',
        'new_department',
        'previous_location',
        'new_location',
        'moved_date',
        'reason',
    ];

    public function asset()
    {
        return $this->belongsTo(Asset::class);
    }
}
