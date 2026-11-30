<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\UserController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\AssetController;
use App\Http\Controllers\DepreciationController;
use App\Http\Controllers\AssetLocationController;
use App\Http\Controllers\AssetDisposalController;
use App\Http\Controllers\AssetInventoryController;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

// --- 固定資産管理システム用のSSO自動ログインエンドポイント ---
Route::get('/sso-login', function (Request $request) {
    $email = $request->query('email');
    $expires = $request->query('expires');
    $signature = $request->query('signature');

    // 1. 有効期限のチェック
    if (!$expires || now()->timestamp > $expires) {
        abort(403, 'Link expired.');
    }

    // 2. 署名の検証（email と expires を結合してハッシュ化）
    $expectedSignature = hash_hmac('sha256', $email . $expires, config('app.key'));
    if (!hash_equals($expectedSignature, $signature)) {
        abort(403, 'Invalid signature.');
    }

    // 3. ユーザーの取得とログイン処理
    $user = User::where('email', $email)->first();

    if ($user) {
        Auth::login($user);
        $request->session()->regenerate();
        
        return redirect('/dashboard')
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            ->header('Pragma', 'no-cache');
    }

    abort(403, 'User not found.');
})->name('sso.login');

// --- ログアウト処理 ---
Route::match(['get', 'post'], '/logout', function (Request $request) {
    Auth::guard('web')->logout();

    $request->session()->invalidate();
    $request->session()->regenerateToken();

    $targetUrl = 'http://18.182.179.224/';

    return redirect($targetUrl)
        ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache');
})->name('logout');

// --- ルート（/）へのアクセス：未認証なら即座に親ポータルへ弾き、キャッシュを持たせない ---
Route::get('/', function () {
    if (!Auth::check()) {
        return redirect('http://18.182.179.224/')
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            ->header('Pragma', 'no-cache');
    }

    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

// --- ダッシュボード：キャッシュを一切持たせないレスポンスを返す ---
Route::get('/dashboard', function () {
    if (!Auth::check()) {
        return redirect('http://18.182.179.224/')
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            ->header('Pragma', 'no-cache');
    }

    return Inertia::render('Dashboard')
        ->toResponse(request())
        ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('users', UserController::class);

    // 減価償却画面および関連アクション
    Route::get('/assets/depreciation/export', [DepreciationController::class, 'export'])->name('assets.depreciation.export');
    Route::post('/assets/depreciation/import', [DepreciationController::class, 'import'])->name('assets.depreciation.import');
    Route::get('/assets/depreciation', [DepreciationController::class, 'index'])->name('assets.depreciation');
    
    // 💡 減価償却の解説ページ用ルートを追加
    Route::get('/assets/depreciation/help', function () {
        return Inertia::render('Assets/DepreciationHelp');
    })->name('assets.depreciation.help');

    Route::post('/assets/depreciation', [DepreciationController::class, 'store'])->name('assets.depreciation.store');
    Route::put('/assets/depreciation/{asset}', [DepreciationController::class, 'update'])->name('assets.depreciation.update');
    Route::delete('/assets/depreciation/{asset}', [DepreciationController::class, 'destroy'])->name('assets.depreciation.destroy');

    // 異動・ロケーション管理関連
    Route::get('/assets/locations/export', [AssetLocationController::class, 'export'])->name('assets.locations.export');
    Route::post('/assets/locations/import', [AssetLocationController::class, 'import'])->name('assets.locations.import');
    Route::get('/assets/locations', [AssetLocationController::class, 'index'])->name('assets.locations');
    Route::post('/assets/locations', [AssetLocationController::class, 'store'])->name('assets.locations.store');
    Route::put('/assets/locations/{location}', [AssetLocationController::class, 'update'])->name('assets.locations.update');
    Route::delete('/assets/locations/{location}', [AssetLocationController::class, 'destroy'])->name('assets.locations.destroy');

    // ライフサイクル管理関連
    Route::get('/assets/disposals/export', [AssetDisposalController::class, 'export'])->name('assets.disposals.export');
    Route::post('/assets/disposals/import', [AssetDisposalController::class, 'import'])->name('assets.disposals.import');
    Route::get('/assets/disposals', [AssetDisposalController::class, 'index'])->name('assets.disposals');
    Route::post('/assets/disposals', [AssetDisposalController::class, 'store'])->name('assets.disposals.store');
    Route::put('/assets/disposals/{disposal}', [AssetDisposalController::class, 'update'])->name('assets.disposals.update');
    Route::delete('/assets/disposals/{disposal}', [AssetDisposalController::class, 'destroy'])->name('assets.disposals.destroy');

    // 棚卸（実査）管理関連
    Route::get('/assets/inventories/export', [AssetInventoryController::class, 'export'])->name('assets.inventories.export');
    Route::post('/assets/inventories/import', [AssetInventoryController::class, 'import'])->name('assets.inventories.import');
    Route::get('/assets/inventories', [AssetInventoryController::class, 'index'])->name('assets.inventories');
    Route::post('/assets/inventories', [AssetInventoryController::class, 'store'])->name('assets.inventories.store');
    Route::put('/assets/inventories/{inventory}', [AssetInventoryController::class, 'update'])->name('assets.inventories.update');
    Route::delete('/assets/inventories/{inventory}', [AssetInventoryController::class, 'destroy'])->name('assets.inventories.destroy');

    // 資産のインポート・エクスポート
    Route::get('assets/export', [AssetController::class, 'export'])->name('assets.export');
    Route::post('assets/import', [AssetController::class, 'import'])->name('assets.import');

    Route::resource('assets', AssetController::class);
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// --- 未認証時にポータルへ強制送還 ---
Route::get('/login', function () {
    return redirect('http://18.182.179.224/')
        ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache');
})->name('login');

require __DIR__.'/auth.php';