<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assets', function (Blueprint $table) {
            $table->id(); // 一意の資産ID
            $table->string('asset_code')->unique(); // 資産管理番号
            $table->string('name'); // 資産名
            $table->decimal('acquisition_cost', 12, 2); // 取得価額
            $table->date('acquisition_date'); // 取得年月日
            $table->integer('useful_life'); // 法定耐用年数
            $table->string('depreciation_method'); // 償却方法 (straight_line, declining_balance 等)
            $table->string('department'); // 管理部門 (または department_id)[cite: 1, 2]
            $table->string('status')->default('active'); // ステータス (active, disposed 等)
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assets');
    }
};