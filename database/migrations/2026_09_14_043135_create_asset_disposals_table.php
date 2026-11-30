<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('asset_disposals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('asset_id')->constrained()->cascadeOnDelete();
            $table->string('disposal_type'); // 除却, 売却, 滅失
            $table->date('disposal_date');   // 処分日
            $table->decimal('book_value', 12, 2);       // 処分時の帳簿価額
            $table->decimal('sale_price', 12, 2)->default(0); // 売却価額（売却時のみ）
            $table->decimal('gain_or_loss', 12, 2);     // 処分損益（プラスなら売却益、マイナスなら除却損・処分損）
            $table->text('reason')->nullable();         // 理由・備考
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asset_disposals');
    }
};