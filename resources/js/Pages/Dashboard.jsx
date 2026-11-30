import React from 'react';
import { Head, Link } from '@inertiajs/react';

export default function Dashboard({ auth }) {
    const user = auth?.user;

    // ① 管理者権限の判定 (is_admin が 1 なら管理者)
    const isAdmin = Boolean(user && Number(user.is_admin) === 1);

    // ② 職位・ロールの判定 (一般職, K級職, B級職)
    const userRole = user?.role;
    const roleLabels = {
        Class_NA: '一般職',
        Class_K: 'K級職',
        Class_B: 'B級職',
    };

    const isClassBOrK = userRole === 'Class_B' || userRole === 'Class_K';
    const isClassNA = userRole === 'Class_NA';
    const isValidRole = isClassBOrK || isClassNA;

    // 権限およびロールごとのメニュー表示判定
    // ・is_admin=1 かつ Class_B / Class_K / Class_NA：すべて表示
    // ・is_admin=0 かつ Class_B / Class_K：(6)ユーザー一覧以外を表示
    // ・is_admin=0 かつ Class_NA：(5)棚卸（実査）機能のみ表示
    const showManagementMenus = (isAdmin && isValidRole) || (!isAdmin && isClassBOrK);
    const showAssetManagement = showManagementMenus;
    const showDepreciation = showManagementMenus;
    const showLocations = showManagementMenus;
    const showDisposals = showManagementMenus;
    const showInventory = (isAdmin && isValidRole) || (!isAdmin && isClassNA) || (!isAdmin && isClassBOrK);
    const showUserList = isAdmin && isValidRole;

    // サインアウト処理：固定資産管理システムのサブパスを通らず、直接 http://18.182.179.224/ へ遷移
    const handleLogout = (e) => {
        e.preventDefault();

        // 戻るボタン対策および確実に親ポータルへ遷移させるため、
        // location.replace を用いて履歴を残さずにトップへリダイレクトします。
        window.location.replace('http://18.182.179.224/');
    };

    return (
        <>
            <Head title="ダッシュボード - 固定資産管理システム" />
            <div className="min-h-screen bg-gray-100">
                {/* ナビゲーションヘッダー */}
                <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center space-x-6">
                        <h1 className="text-xl font-bold text-gray-800">
                            固定資産管理システム
                        </h1>
                        {/* 親ポータルへの戻るボタン */}
                        <a
                            href="http://18.182.179.224/dashboard"
                            className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            &larr; ポータルに戻る
                        </a>
                    </div>

                    <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-600">
                            {user?.name}（部署: {user?.department} / 職位: {roleLabels[userRole] || userRole} / 権限: {isAdmin ? '管理者' : '一般'}）
                        </span>
                        <a
                            href="#"
                            onClick={handleLogout}
                            className="text-sm text-red-600 hover:text-red-800 font-medium cursor-pointer"
                        >
                            サインアウト
                        </a>
                    </div>
                </nav>

                {/* メインコンテンツ */}
                <main className="max-w-7xl mx-auto px-6 py-8">
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold text-gray-900">
                            メインメニュー
                        </h2>
                        <p className="text-sm text-gray-600">
                            権限および所属に応じて利用可能なメニューが表示されています。
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {/* (1) 資産台帳（マスター）管理 */}
                        {showAssetManagement && (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-semibold text-indigo-600 mb-2">
                                    (1) 資産台帳（マスター）管理
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">
                                    資産番号、取得価額、耐用年数、設置場所などの<br />登録・編集およびタグ管理。
                                </p>
                                <Link
                                    href={route('assets.index')}
                                    className="text-sm font-medium text-indigo-600 hover:underline"
                                >
                                    資産台帳を開く &rarr;
                                </Link>
                            </div>
                        )}

                        {/* (2) 減価償却・期末処理 */}
                        {showDepreciation && (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-semibold text-indigo-600 mb-2">
                                    (2) 減価償却・期末処理
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">
                                    定額法・定率法に基づく償却費の自動計算、<br />帳簿価額算出、シミュレーション。
                                </p>
                                <Link
                                    href={route('assets.depreciation')}
                                    className="text-sm font-medium text-indigo-600 hover:underline"
                                >
                                    減価償却画面を開く &rarr;
                                </Link>
                            </div>
                        )}

                        {/* (3) 移動・ロケーション管理 */}
                        {showLocations && (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-semibold text-indigo-600 mb-2">
                                    (3) 移動・ロケーション管理
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">
                                    部署移動やフロア間移動に伴うロケーション履歴のトラッキング。
                                </p>
                                <Link
                                    href={route('assets.locations')}
                                    className="text-sm font-medium text-indigo-600 hover:underline"
                                >
                                    移動管理画面を開く &rarr;
                                </Link>
                            </div>
                        )}

                        {/* (4) ライフサイクル管理 */}
                        {showDisposals && (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-semibold text-indigo-600 mb-2">
                                    (4) ライフサイクル管理
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">
                                    除却、売却、滅失処理および除却損・売却益の自動算出。
                                </p>
                                <Link
                                    href={route('assets.disposals')}
                                    className="text-sm font-medium text-indigo-600 hover:underline"
                                >
                                    ライフサイクル管理画面を開く &rarr;
                                </Link>
                            </div>
                        )}

                        {/* (5) 棚卸（実査）機能 */}
                        {showInventory && (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-semibold text-indigo-600 mb-2">
                                    (5) 棚卸（実査）機能
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">
                                    定期棚卸しの実施、現物あり・所在不明・要修繕などの<br />ステータス記録。
                                </p>
                                <Link
                                    href={route('assets.inventories')}
                                    className="text-sm font-medium text-indigo-600 hover:underline"
                                >
                                    棚卸管理画面を開く &rarr;
                                </Link>
                            </div>
                        )}

                        {/* (6) ユーザー一覧（管理者のみ） */}
                        {showUserList && (
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-semibold text-indigo-600 mb-2">
                                    (6) ユーザー一覧
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">
                                    システム利用ユーザーの登録情報、部署、権限の管理。
                                </p>
                                <Link
                                    href={route('users.index')}
                                    className="text-sm font-medium text-indigo-600 hover:underline"
                                >
                                    ユーザー管理画面を開く &rarr;
                                </Link>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </>
    );
}