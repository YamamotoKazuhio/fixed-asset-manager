<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Asset extends Model
{
    use HasFactory;

    protected $fillable = [
        'asset_code',
        'name',
        'acquisition_cost',
        'acquisition_date',
        'useful_life',
        'depreciation_method',
        'department',
        'location',
        'area',
        'status',
    ];

    public function locations()
    {
        return $this->hasMany(AssetLocation::class);
    }

    public function disposal()
    {
        return $this->hasOne(AssetDisposal::class);
    }

    public function inventories()
    {
        return $this->hasMany(AssetInventory::class);
    }
}
