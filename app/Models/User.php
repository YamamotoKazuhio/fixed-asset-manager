<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * 親サイト（PortalSight）のデータベース接続を指定
     *
     * @var string
     */
    protected $connection = 'portal_mysql';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'employee_number',
        'name',
        'full_name',
        'furigana',
        'birthday',
        'address_city',
        'department',
        'role',
        'joined_date',
        'email',
        'password',
        'is_admin',
        'show_asset_management',
        'show_fixed_assets',
        'show_supply_order',
        'show_car_reservation',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'birthday' => 'date',
            'joined_date' => 'date',
            'is_admin' => 'integer',
            'show_asset_management' => 'boolean',
            'show_fixed_assets' => 'boolean',
            'show_supply_order' => 'boolean',
            'show_car_reservation' => 'boolean',
        ];
    }
}