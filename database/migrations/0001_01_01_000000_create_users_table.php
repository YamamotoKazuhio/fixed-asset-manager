<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('employee_number')->unique(); // 社員番号
            $table->string('name'); // 氏名
            $table->string('department'); // 部署 (システム部、総務部、営業部、開発部、製造部)
            $table->string('email')->unique(); // メールアドレス
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password'); // ハッシュ化パスワード (初期値: Passw0rd!)
            $table->tinyInteger('is_admin')->default(0); // 管理者権限 (1: システム部(あり), 0: その他(なし))
            $table->string('role')->default('Class_NA'); // 職位ロール (Class_NA: 一般職, Class_K: K級職, Class_B: B級職)
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};