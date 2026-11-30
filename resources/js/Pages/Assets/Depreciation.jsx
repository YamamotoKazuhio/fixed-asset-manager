import React, { useState, useRef, useMemo } from 'react';
import { Head, Link, useForm, router, usePage } from '@inertiajs/react';

// ステータスの日本語マッピング定義
const statusMap = {
    'active': '稼働中',
    'idle': '遊休',
    'disposed': '滅却済',
    'repairing': '修理中', // 既存データへの後方互換用
};

export default function Depreciation({ assets = [] }) {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedAssetId, setSelectedAssetId] = useState('');
    const fileInputRef = useRef(null);

    // ログイン中のユーザー情報を取得
    const { auth } = usePage().props;
    const currentUser = auth?.user;
    const isAdmin = Number(currentUser?.is_admin) === 1;
    const userDepartment = currentUser?.department ?? '';
    const isAccountant = currentUser?.role === 'accountant';

    // is_admin=1 なら全件、is_admin=0（それ以外）なら所属部署のデータのみに絞る
    const filteredAssets = useMemo(() => {
        if (!Array.isArray(assets)) {
            return [];
        }
        if (isAdmin) {
            return assets;
        }
        if (!userDepartment) {
            return [];
        }
        return assets.filter((asset) => asset.department === userDepartment);
    }, [assets, isAdmin, userDepartment]);

    const { data, setData, put, processing, reset, errors } = useForm({
        asset_code: '',
        name: '',
        acquisition_cost: '',
        acquisition_date: '',
        useful_life: '',
        depreciation_method: '定額法',
        department: '',
        status: 'active',
    });

    // 「資産編集」ボタンを押したときの処理（モーダルを開く）
    const openEditModal = () => {
        reset();
        setSelectedAssetId('');
        setIsOpen(true);
    };

    // 一覧の各行にある「編集」ボタンを押したときの処理
    const openRowEditModal = (asset) => {
        setSelectedAssetId(asset.id);
        setData({
            asset_code: asset.asset_code || '',
            name: asset.name || '',
            acquisition_cost: asset.acquisition_cost || '',
            acquisition_date: asset.acquisition_date || '',
            useful_life: asset.useful_life || '',
            depreciation_method: asset.depreciation_method || '定額法',
            department: asset.department || '',
            status: asset.status || 'active',
        });
        setIsOpen(true);
    };

    // モーダル内のセレクトボックスで資産番号が変更されたときの処理
    const handleAssetSelect = (e) => {
        const assetId = e.target.value;
        setSelectedAssetId(assetId);

        if (!assetId) {
            reset();
            return;
        }

        const targetAsset = filteredAssets.find((a) => String(a.id) === String(assetId));
        if (targetAsset) {
            setData({
                asset_code: targetAsset.asset_code || '',
                name: targetAsset.name || '',
                acquisition_cost: targetAsset.acquisition_cost || '',
                acquisition_date: targetAsset.acquisition_date || '',
                useful_life: targetAsset.useful_life || '',
                depreciation_method: targetAsset.depreciation_method || '定額法',
                department: targetAsset.department || '',
                status: targetAsset.status || 'active',
            });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!selectedAssetId) {
            alert('編集する資産を選択してください。');
            return;
        }

        put(route('assets.depreciation.update', selectedAssetId), {
            onSuccess: () => setIsOpen(false),
        });
    };

    const handleDelete = (id) => {
        if (confirm('本当にこの資産情報を削除しますか？')) {
            // 注意: 元コードのままですが、削除メソッドを使用する場合は useForm の destroy を使うか router を利用してください
        }
    };

    const handleExport = () => {
        window.location.href = route('assets.depreciation.export');
    };

    const handleImportClick = () => {
        fileInputRef.current.click();
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        router.post(route('assets.depreciation.import'), {
            file: file,
        }, {
            onFinish: () => {
                e.target.value = '';
            },
        });
    };

    return (
        <>
            <Head title="減価償却計算・期末処理" />
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".csv, .xlsx, .xls"
                className="hidden"
            />
            <div className="min-h-screen bg-gray-100 p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">減価償却計算・期末処理・シミュレーション</h1>
                            <p className="text-sm text-gray-600 mt-1">
                                {isAdmin
                                    ? '表示対象：全管理部門（管理者権限）'
                                    : `表示対象：所属部署「${userDepartment || '未設定'}」のみ`}
                            </p>
                        </div>
                        <div className="space-x-4 flex items-center">
                            <Link href={route('dashboard')} className="text-sm text-indigo-600 hover:underline">
                                &larr; メインメニューに戻る
                            </Link>

                            {/* accountant以外のときだけインポート・エクスポートボタンを表示 */}
                            {!isAccountant && (
                                <>
                                    <button
                                        onClick={handleImportClick}
                                        className="bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700"
                                    >
                                        インポート
                                    </button>
                                    <button
                                        onClick={handleExport}
                                        className="bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
                                    >
                                        エクスポート
                                    </button>
                                </>
                            )}

                            {/* 「新規登録」ボタンを「資産編集」に変更 */}
                            <button
                                onClick={openEditModal}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                            >
                                資産編集
                            </button>
                        </div>
                    </div>

                    <div className="bg-white shadow-sm rounded-lg overflow-hidden p-6">
                        <p className="text-sm text-gray-600 mb-6">
                            保有している固定資産の自動計算された当期償却額、期末帳簿価額、および次年度以降のシミュレーション一覧です。
                        </p>

                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産番号 / 名称</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">管理部門</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">取得価額 / 年月日</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">償却方法 / 耐用年数</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">当期償却額</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">期末帳簿価額</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                        <Link
                                            href={route('assets.depreciation.help')}
                                            className="text-indigo-600 hover:text-indigo-900 underline flex items-center gap-1"
                                            title="計算方法の解説を見る"
                                        >
                                            将来シミュレーション (3年) ⓘ
                                        </Link>
                                    </th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredAssets.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="px-4 py-8 text-center text-sm text-gray-500">
                                            表示対象の資産データがありません。
                                        </td>
                                    </tr>
                                ) : (
                                    filteredAssets.map((asset) => (
                                        <tr key={asset.id}>
                                            <td className="px-4 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">{asset.name}</div>
                                                <div className="text-xs text-gray-500">{asset.asset_code}</div>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {asset.department || '-'}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                                                <div>¥{Number(asset.acquisition_cost ?? 0).toLocaleString()}</div>
                                                <div className="text-xs text-gray-500">{asset.acquisition_date}</div>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                                                <div>{asset.depreciation_method}</div>
                                                <div className="text-xs">{asset.useful_life}年</div>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-indigo-600 font-semibold">
                                                ¥{Number(asset.annual_depreciation ?? 0).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                                                ¥{Number(asset.book_value ?? 0).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-4 text-xs text-gray-500">
                                                {(asset.simulation || []).map((sim, idx) => (
                                                    <div key={idx}>
                                                        {sim.year}年: ¥{Number(sim.depreciation ?? 0).toLocaleString()} (帳簿: ¥{Number(sim.book_value ?? 0).toLocaleString()})
                                                    </div>
                                                ))}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                <button onClick={() => openRowEditModal(asset)} className="text-indigo-600 hover:text-indigo-900">編集</button>

                                                {/* accountant以外のときだけ削除ボタンを表示 */}
                                                {!isAccountant && (
                                                    <button onClick={() => handleDelete(asset.id)} className="text-red-600 hover:text-red-900">削除</button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* 編集モーダル */}
                {isOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-lg max-w-lg w-full p-6">
                            <h2 className="text-lg font-bold mb-4">資産情報編集</h2>
                            <form onSubmit={handleSubmit} className="space-y-4">

                                {/* 資産選択セレクトボックス */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">編集する資産を選択（資産番号 / 名称）</label>
                                    <select
                                        value={selectedAssetId}
                                        onChange={handleAssetSelect}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="">-- 資産を選択してください --</option>
                                        {filteredAssets.map((asset) => (
                                            <option key={asset.id} value={asset.id}>
                                                {asset.asset_code} : {asset.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* 資産が選択されている場合のみフォーム項目を表示 */}
                                {selectedAssetId && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">資産番号</label>
                                                <input
                                                    type="text"
                                                    value={data.asset_code}
                                                    onChange={e => setData('asset_code', e.target.value)}
                                                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                                />
                                                {errors.asset_code && <div className="text-red-500 text-xs mt-1">{errors.asset_code}</div>}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">資産名</label>
                                                <input
                                                    type="text"
                                                    value={data.name}
                                                    onChange={e => setData('name', e.target.value)}
                                                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                                />
                                                {errors.name && <div className="text-red-500 text-xs mt-1">{errors.name}</div>}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">取得価額 (円)</label>
                                                <input
                                                    type="number"
                                                    value={data.acquisition_cost}
                                                    onChange={e => setData('acquisition_cost', e.target.value)}
                                                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                                />
                                                {errors.acquisition_cost && <div className="text-red-500 text-xs mt-1">{errors.acquisition_cost}</div>}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">取得年月日</label>
                                                <input
                                                    type="date"
                                                    value={data.acquisition_date}
                                                    onChange={e => setData('acquisition_date', e.target.value)}
                                                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                                />
                                                {errors.acquisition_date && <div className="text-red-500 text-xs mt-1">{errors.acquisition_date}</div>}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">耐用年数 (年)</label>
                                                <input
                                                    type="number"
                                                    value={data.useful_life}
                                                    onChange={e => setData('useful_life', e.target.value)}
                                                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                                />
                                                {errors.useful_life && <div className="text-red-500 text-xs mt-1">{errors.useful_life}</div>}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">償却方法</label>
                                                <select
                                                    value={data.depreciation_method}
                                                    onChange={e => setData('depreciation_method', e.target.value)}
                                                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                                >
                                                    <option value="定額法">定額法</option>
                                                    <option value="定率法">定率法</option>
                                                </select>
                                                {errors.depreciation_method && <div className="text-red-500 text-xs mt-1">{errors.depreciation_method}</div>}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">管理部門</label>
                                                <input
                                                    type="text"
                                                    value={data.department}
                                                    onChange={e => setData('department', e.target.value)}
                                                    readOnly={!isAdmin}
                                                    className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm ${!isAdmin ? 'bg-gray-100 text-gray-600' : ''}`}
                                                />
                                                {errors.department && <div className="text-red-500 text-xs mt-1">{errors.department}</div>}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">ステータス</label>
                                                <select
                                                    value={data.status}
                                                    onChange={e => setData('status', e.target.value)}
                                                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                                >
                                                    {Object.entries(statusMap).map(([key, label]) => (
                                                        <option key={key} value={key}>
                                                            {label}
                                                        </option>
                                                    ))}
                                                </select>
                                                {errors.status && <div className="text-red-500 text-xs mt-1">{errors.status}</div>}
                                            </div>
                                        </div>
                                    </>
                                )}

                                <div className="flex justify-end space-x-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsOpen(false)}
                                        className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium"
                                    >
                                        キャンセル
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing || !selectedAssetId}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        更新
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}