import React, { useState, useRef, useMemo } from 'react';
import { Head, useForm, Link, router, usePage } from '@inertiajs/react';

/**
 * [戻る][1][2][3]…[次へ] 形式のページネーションアイテムを生成
 */
function buildPaginationItems(currentPage, lastPage) {
    if (lastPage <= 1) return [];

    const pages = new Set([1, lastPage]);
    for (let p = currentPage - 1; p <= currentPage + 1; p++) {
        if (p >= 1 && p <= lastPage) {
            pages.add(p);
        }
    }
    // 先頭付近では 1,2,3 が表示されるように補助
    if (currentPage <= 2 && lastPage >= 3) {
        pages.add(3);
    }

    const sorted = Array.from(pages).sort((a, b) => a - b);
    const items = [];
    let prev = null;

    for (const page of sorted) {
        if (prev !== null && page - prev > 1) {
            items.push({ type: 'ellipsis', key: `ellipsis-${prev}-${page}` });
        }
        items.push({ type: 'page', page, key: `page-${page}` });
        prev = page;
    }

    return items;
}

export default function Index({ assets, departments = [], filters = {}, filterInfo }) {
    const [isOpen, setIsOpen] = useState(false);
    const [editingAsset, setEditingAsset] = useState(null);
    const fileInputRef = useRef(null);

    // ログイン中のユーザー情報とロール・権限を取得
    const { auth } = usePage().props;
    const currentUser = auth?.user;
    const isAdmin = Number(filterInfo?.is_admin ?? currentUser?.is_admin ?? 0) === 1;
    const userDepartment = filterInfo?.department ?? currentUser?.department ?? '';
    const isAccountant = currentUser?.role === 'accountant';

    // 検索フォームステート
    const [searchAssetCode, setSearchAssetCode] = useState(filters?.asset_code ?? '');
    const [searchName, setSearchName] = useState(filters?.name ?? '');
    const [searchDepartment, setSearchDepartment] = useState(
        isAdmin ? (filters?.department ?? '') : ''
    );

    // ページネーションデータの正規化（配列または Laravel paginate オブジェクトに対応）
    const assetList = useMemo(() => {
        if (Array.isArray(assets?.data)) return assets.data;
        if (Array.isArray(assets)) return assets;
        return [];
    }, [assets]);

    const currentPage = Number(assets?.current_page ?? 1);
    const lastPage = Number(assets?.last_page ?? 1);
    const totalCount = Number(assets?.total ?? assetList.length);
    const fromCount = Number(assets?.from ?? (assetList.length > 0 ? 1 : 0));
    const toCount = Number(assets?.to ?? assetList.length);

    const paginationItems = useMemo(
        () => buildPaginationItems(currentPage, lastPage),
        [currentPage, lastPage]
    );

    // ステータスの日本語マッピング定義
    const statusMap = {
        active: '稼働中',
        idle: '遊休',
        disposed: '滅却済',
        repairing: '修理中',
    };

    const getStatusLabel = (status) => {
        return statusMap[status] || status;
    };

    const { data, setData, post, put, delete: destroy, processing, reset, errors } = useForm({
        asset_code: '',
        name: '',
        acquisition_cost: '',
        acquisition_date: '',
        useful_life: '',
        depreciation_method: '定額法',
        department: userDepartment,
        location: '',
        area: '',
        status: 'active',
    });

    const buildQueryParams = (page = 1, overrides = {}) => {
        const params = {
            asset_code: overrides.asset_code !== undefined ? overrides.asset_code : searchAssetCode,
            name: overrides.name !== undefined ? overrides.name : searchName,
            page,
        };

        if (isAdmin) {
            const deptVal = overrides.department !== undefined ? overrides.department : searchDepartment;
            if (deptVal) {
                params.department = deptVal;
            }
        }

        if (!params.asset_code) delete params.asset_code;
        if (!params.name) delete params.name;

        return params;
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        router.get(route('assets.index'), buildQueryParams(1), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleSearchReset = () => {
        setSearchAssetCode('');
        setSearchName('');
        if (isAdmin) {
            setSearchDepartment('');
        }
        router.get(route('assets.index'), {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const goToPage = (page) => {
        if (page < 1 || page > lastPage || page === currentPage) return;
        router.get(route('assets.index'), buildQueryParams(page), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const openCreateModal = () => {
        reset();
        setData((prev) => ({
            ...prev,
            department: isAdmin ? '' : userDepartment,
            depreciation_method: '定額法',
            status: 'active',
        }));
        setEditingAsset(null);
        setIsOpen(true);
    };

    const openEditModal = (asset) => {
        setEditingAsset(asset);
        setData({
            asset_code: asset.asset_code,
            name: asset.name,
            acquisition_cost: asset.acquisition_cost,
            acquisition_date: asset.acquisition_date,
            useful_life: asset.useful_life,
            depreciation_method: asset.depreciation_method,
            department: asset.department,
            location: asset.location || '',
            area: asset.area || '',
            status: asset.status,
        });
        setIsOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // 取得価額が未入力（空文字）の場合のチェック
        if (data.acquisition_cost === '' || data.acquisition_cost === null) {
            alert('取得価額を入力してください。');
            return;
        }

        const cost = Number(data.acquisition_cost);

        // 5万円未満のチェック
        if (cost < 50000) {
            alert('本件は取得金額が5万円未満のため登録することはできません。\n5万未満の物品は部門経費として計上します。');
            return;
        }

        // 30万円以上のチェック（accountantの場合のみブロック）
        if (cost >= 300000 && isAccountant) {
            alert('本件は取得金額が30万円以上のため稟議が必要です。\n稟議→購入後、管理者に連絡してください。\n管理者が登録いたします。');
            return;
        }

        if (editingAsset) {
            put(route('assets.update', editingAsset.id), {
                onSuccess: () => setIsOpen(false),
            });
        } else {
            post(route('assets.store'), {
                onSuccess: () => setIsOpen(false),
            });
        }
    };

    const handleDelete = (id) => {
        if (confirm('本当にこの資産情報を削除しますか？')) {
            destroy(route('assets.destroy', id));
        }
    };

    const handleExport = () => {
        const params = new URLSearchParams();
        if (searchAssetCode) params.set('asset_code', searchAssetCode);
        if (searchName) params.set('name', searchName);
        if (isAdmin && searchDepartment) params.set('department', searchDepartment);
        const qs = params.toString();
        window.location.href = qs ? `${route('assets.export')}?${qs}` : route('assets.export');
    };

    const handleImportClick = () => {
        fileInputRef.current.click();
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        router.post(route('assets.import'), {
            file: file,
        }, {
            onFinish: () => {
                e.target.value = '';
            },
        });
    };

    return (
        <>
            <Head title="資産台帳管理" />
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
                            <h1 className="text-2xl font-bold text-gray-800">資産台帳（マスター）管理</h1>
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

                            <button
                                onClick={openCreateModal}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                            >
                                新規登録
                            </button>
                        </div>
                    </div>

                    {/* 検索フォーム */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="bg-white shadow-sm rounded-lg p-4 mb-6 border border-gray-200"
                    >
                        <div className={`grid grid-cols-1 gap-4 items-end ${isAdmin ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    資産番号
                                </label>
                                <input
                                    type="text"
                                    value={searchAssetCode}
                                    onChange={(e) => setSearchAssetCode(e.target.value)}
                                    placeholder="例：AST-0001"
                                    className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    資産名
                                </label>
                                <input
                                    type="text"
                                    value={searchName}
                                    onChange={(e) => setSearchName(e.target.value)}
                                    placeholder="例：デスクトップPC"
                                    className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                />
                            </div>

                            {/* is_admin=1 のときのみ管理部門プルダウンを表示 */}
                            {isAdmin && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        管理部門
                                    </label>
                                    <select
                                        value={searchDepartment}
                                        onChange={(e) => setSearchDepartment(e.target.value)}
                                        className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="">すべての部署</option>
                                        {departments.map((dept) => (
                                            <option key={dept} value={dept}>
                                                {dept}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={handleSearchReset}
                                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300"
                                >
                                    クリア
                                </button>
                                <button
                                    type="submit"
                                    className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                >
                                    検索
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* 件数表示 */}
                    <div className="flex justify-between items-center mb-2 text-sm text-gray-600">
                        <div>
                            {totalCount > 0
                                ? `全 ${totalCount} 件中 ${fromCount} 〜 ${toCount} 件を表示（1ページ最大10件）`
                                : '該当する資産データはありません（0件）'}
                        </div>
                        {lastPage > 1 && (
                            <div>
                                {currentPage} / {lastPage} ページ
                            </div>
                        )}
                    </div>

                    {/* 一覧テーブル */}
                    <div className="bg-white shadow-sm rounded-lg overflow-x-auto border border-gray-200">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産番号</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産名</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">管理部門</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">設置場所 / エリア</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">取得価額</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">現在帳簿価額</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">減価償却累計額</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">取得年月日</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">耐用年数</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">償却方法</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ステータス</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {assetList.length === 0 ? (
                                    <tr>
                                        <td colSpan="12" className="px-4 py-8 text-center text-sm text-gray-500">
                                            表示対象の資産データがありません。
                                        </td>
                                    </tr>
                                ) : (
                                    assetList.map((asset) => (
                                        <tr key={asset.id}>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">{asset.asset_code}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{asset.name}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{asset.department}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                                                <div>{asset.location || '-'}</div>
                                                <div className="text-xs text-gray-400">{asset.area || '-'}</div>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">¥{Number(asset.acquisition_cost).toLocaleString()}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                                                ¥{Number(asset.current_book_value ?? 0).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                                                ¥{Number(asset.current_depreciation_total ?? 0).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{asset.acquisition_date}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{asset.useful_life}年</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{asset.depreciation_method}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{getStatusLabel(asset.status)}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                <button onClick={() => openEditModal(asset)} className="text-indigo-600 hover:text-indigo-900">編集</button>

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

                    {/* ページネーション：[戻る][1][2][3]…[次へ] */}
                    {lastPage > 1 && (
                        <nav
                            aria-label="ページネーション"
                            className="mt-6 flex justify-center items-center space-x-1 select-none"
                        >
                            <button
                                type="button"
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage <= 1}
                                className="px-3 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                戻る
                            </button>

                            {paginationItems.map((item) => {
                                if (item.type === 'ellipsis') {
                                    return (
                                        <span
                                            key={item.key}
                                            className="px-2 py-2 text-sm text-gray-500"
                                        >
                                            …
                                        </span>
                                    );
                                }

                                const isActive = item.page === currentPage;
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => goToPage(item.page)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={`px-3.5 py-2 rounded-md border text-sm font-medium ${
                                            isActive
                                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                                        }`}
                                    >
                                        {item.page}
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage >= lastPage}
                                className="px-3 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                次へ
                            </button>
                        </nav>
                    )}
                </div>

                {/* 登録・編集モーダル */}
                {isOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-lg max-w-lg w-full p-6">
                            <h2 className="text-lg font-bold mb-4">{editingAsset ? '資産編集' : '新規資産登録'}</h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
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
                                            <option value="active">稼働中</option>
                                            <option value="idle">遊休</option>
                                            <option value="disposed">滅却済</option>
                                        </select>
                                        {errors.status && <div className="text-red-500 text-xs mt-1">{errors.status}</div>}
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">設置場所</label>
                                        <input
                                            type="text"
                                            value={data.location}
                                            onChange={e => setData('location', e.target.value)}
                                            placeholder="例：本社オフィス 3F"
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        />
                                        {errors.location && <div className="text-red-500 text-xs mt-1">{errors.location}</div>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">エリア</label>
                                        <input
                                            type="text"
                                            value={data.area}
                                            onChange={e => setData('area', e.target.value)}
                                            placeholder="例：関東エリア"
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        />
                                        {errors.area && <div className="text-red-500 text-xs mt-1">{errors.area}</div>}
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
                                        disabled={processing}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                    >
                                        保存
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