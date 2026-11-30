<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('asset_locations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('asset_id')->constrained()->cascadeOnDelete();
            $table->string('previous_department')->nullable(); // 移動前部署
            $table->string('new_department');                  // 移動後部署
            $table->string('previous_location')->nullable();   // 移動前ロケーション（フロア・部屋等）
            $table->string('new_location');                    // 移動後ロケーション
            $table->date('moved_date');                        // 移動日
            $table->text('reason')->nullable();                // 移動理由・備考
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asset_locations');
    }
};