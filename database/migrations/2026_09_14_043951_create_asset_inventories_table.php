<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('asset_inventories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('asset_id')->constrained()->cascadeOnDelete();
            $table->string('inventory_status'); // 現物あり, 所在不明, 要修繕
            $table->date('checked_date');       // 実査日
            $table->string('checked_by');       // 実施者・担当者
            $table->text('notes')->nullable();  // 備考・特記事項
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asset_inventories');
    }
};