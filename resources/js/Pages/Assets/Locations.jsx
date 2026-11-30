import React, { useState, useMemo } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';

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

export default function Locations({
    locations,
    assets = [],
    departments = [],
    filters = {},
    filterInfo,
    auth: authProp,
}) {
    const { auth: pageAuth } = usePage().props;
    const currentUser = pageAuth?.user ?? authProp?.user;
    const isAdmin = Number(filterInfo?.is_admin ?? currentUser?.is_admin ?? 0) === 1;
    const userDepartment = filterInfo?.department ?? currentUser?.department ?? '';

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [editingLocation, setEditingLocation] = useState(null);

    // 検索フォームステート
    const [searchAssetCode, setSearchAssetCode] = useState(filters?.asset_code ?? '');
    const [searchAssetName, setSearchAssetName] = useState(filters?.asset_name ?? '');
    const [searchDepartment, setSearchDepartment] = useState(
        isAdmin ? (filters?.department ?? '') : ''
    );

    // 管理者以外のユーザーにインポート案内を表示
    const showContactMessage = !isAdmin;

    const createForm = useForm({
        asset_id: '',
        previous_department: '',
        new_department: '',
        previous_location: '',
        new_location: '',
        moved_date: new Date().toISOString().split('T')[0],
        reason: '',
    });

    const editForm = useForm({
        asset_id: '',
        previous_department: '',
        new_department: '',
        previous_location: '',
        new_location: '',
        moved_date: '',
        reason: '',
    });

    const importForm = useForm({
        file: null,
    });

    const deleteForm = useForm({});

    // ページネーションデータの正規化
    const locationList = useMemo(() => {
        if (Array.isArray(locations?.data)) return locations.data;
        if (Array.isArray(locations)) return locations;
        return [];
    }, [locations]);

    const currentPage = Number(locations?.current_page ?? 1);
    const lastPage = Number(locations?.last_page ?? 1);
    const totalCount = Number(locations?.total ?? locationList.length);
    const fromCount = Number(locations?.from ?? (locationList.length > 0 ? 1 : 0));
    const toCount = Number(locations?.to ?? locationList.length);

    const paginationItems = useMemo(
        () => buildPaginationItems(currentPage, lastPage),
        [currentPage, lastPage]
    );

    const departmentOptions = useMemo(() => {
        if (Array.isArray(departments) && departments.length > 0) {
            return departments;
        }
        const set = new Set(
            locationList
                .map((loc) => loc.new_department || loc.previous_department || loc.asset?.department)
                .filter(Boolean)
        );
        return Array.from(set).sort();
    }, [departments, locationList]);

    const buildQueryParams = (page = 1, overrides = {}) => {
        const params = {
            asset_code: overrides.asset_code !== undefined ? overrides.asset_code : searchAssetCode,
            asset_name: overrides.asset_name !== undefined ? overrides.asset_name : searchAssetName,
            page,
        };

        if (isAdmin) {
            const deptVal = overrides.department !== undefined ? overrides.department : searchDepartment;
            if (deptVal) {
                params.department = deptVal;
            }
        }

        if (!params.asset_code) delete params.asset_code;
        if (!params.asset_name) delete params.asset_name;

        return params;
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        router.get(route('assets.locations'), buildQueryParams(1), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleSearchReset = () => {
        setSearchAssetCode('');
        setSearchAssetName('');
        if (isAdmin) {
            setSearchDepartment('');
        }
        router.get(route('assets.locations'), {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const goToPage = (page) => {
        if (page < 1 || page > lastPage || page === currentPage) return;
        router.get(route('assets.locations'), buildQueryParams(page), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    // 資産選択時に現在の部署と設置場所を自動設定する関数
    const handleAssetChange = (e, formInstance) => {
        const selectedAssetId = e.target.value;
        formInstance.setData('asset_id', selectedAssetId);

        if (selectedAssetId) {
            const asset = assets.find((a) => a.id == selectedAssetId);
            if (asset) {
                formInstance.setData((data) => ({
                    ...data,
                    asset_id: selectedAssetId,
                    previous_department: asset.department || '',
                    previous_location: asset.location || '',
                }));
            }
        } else {
            formInstance.setData((data) => ({
                ...data,
                asset_id: '',
                previous_department: '',
                previous_location: '',
            }));
        }
    };

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        createForm.post(route('assets.locations.store'), {
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const openEditModal = (item) => {
        setEditingLocation(item);
        editForm.setData({
            asset_id: item.asset_id,
            previous_department: item.previous_department || '',
            new_department: item.new_department || '',
            previous_location: item.previous_location || '',
            new_location: item.new_location || '',
            moved_date: item.moved_date || '',
            reason: item.reason || '',
        });
    };

    const handleEditSubmit = (e) => {
        e.preventDefault();
        editForm.put(route('assets.locations.update', editingLocation.id), {
            onSuccess: () => {
                setEditingLocation(null);
                editForm.reset();
            },
        });
    };

    const handleImportSubmit = (e) => {
        e.preventDefault();
        importForm.post(route('assets.locations.import'), {
            onSuccess: () => {
                setIsImportOpen(false);
                importForm.reset();
            },
        });
    };

    const handleDelete = (id) => {
        if (confirm('この異動・ロケーション履歴を削除してもよろしいですか？')) {
            deleteForm.delete(route('assets.locations.destroy', id));
        }
    };

    const handleExport = () => {
        const params = new URLSearchParams();
        if (searchAssetCode) params.set('asset_code', searchAssetCode);
        if (searchAssetName) params.set('asset_name', searchAssetName);
        if (isAdmin && searchDepartment) params.set('department', searchDepartment);
        const qs = params.toString();
        window.location.href = qs ? `${route('assets.locations.export')}?${qs}` : route('assets.locations.export');
    };

    return (
        <>
            <Head title="移動・ロケーション管理" />
            <div className="min-h-screen bg-gray-100 p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">移動・ロケーション管理</h1>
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

                            {/* 管理者の場合のみインポートボタンを表示 */}
                            {isAdmin && (
                                <button
                                    onClick={() => setIsImportOpen(true)}
                                    className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                                >
                                    インポート
                                </button>
                            )}

                            <button
                                onClick={handleExport}
                                className="bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700"
                            >
                                エクスポート
                            </button>
                            <button
                                onClick={() => setIsCreateOpen(true)}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                            >
                                ロケーション異動を登録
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
                                    value={searchAssetName}
                                    onChange={(e) => setSearchAssetName(e.target.value)}
                                    placeholder="例：ノートPC"
                                    className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                />
                            </div>

                            {/* is_admin=1 のときのみ管理部署プルダウンを表示 */}
                            {isAdmin && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        管理部署
                                    </label>
                                    <select
                                        value={searchDepartment}
                                        onChange={(e) => setSearchDepartment(e.target.value)}
                                        className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="">すべての部署</option>
                                        {departmentOptions.map((dept) => (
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
                                : '該当する異動・ロケーション履歴はありません（0件）'}
                        </div>
                        {lastPage > 1 && (
                            <div>
                                {currentPage} / {lastPage} ページ
                            </div>
                        )}
                    </div>

                    <div className="bg-white shadow-sm rounded-lg overflow-hidden p-6 border border-gray-200">
                        <p className="text-sm text-gray-600 mb-6">
                            固定資産の設置場所や部署の異動履歴一覧です。
                            {showContactMessage && (
                                <>
                                    <br />
                                    インポートを希望する場合には、管理者にご連絡ください。
                                </>
                            )}
                        </p>

                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">移動日</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産番号</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産名</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">管理部署</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">設置場所</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">備考</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {locationList.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-4 py-8 text-center text-sm text-gray-500">
                                            表示対象の異動・ロケーション履歴がありません。
                                        </td>
                                    </tr>
                                ) : (
                                    locationList.map((item) => (
                                        <tr key={item.id}>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">{item.moved_date}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">{item.asset?.asset_code || '-'}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.asset?.name || '-'}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">{item.new_department}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">{item.new_location}</td>
                                            <td className="px-4 py-4 text-sm text-gray-500">{item.reason || '-'}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                <button
                                                    onClick={() => openEditModal(item)}
                                                    className="text-indigo-600 hover:text-indigo-900"
                                                >
                                                    編集
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(item.id)}
                                                    className="text-red-600 hover:text-red-900"
                                                >
                                                    削除
                                                </button>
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

                {/* インポートモーダル */}
                {isImportOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-md w-full p-6">
                            <h2 className="text-lg font-bold mb-4">ロケーション履歴のインポート</h2>
                            <form onSubmit={handleImportSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">CSVファイルを選択</label>
                                    <input
                                        type="file"
                                        accept=".csv, .xlsx"
                                        onChange={e => importForm.setData('file', e.target.files[0])}
                                        className="mt-1 block w-full text-sm text-gray-500
                                            file:mr-4 file:py-2 file:px-4
                                            file:rounded-md file:border-0
                                            file:text-sm file:font-semibold
                                            file:bg-blue-50 file:text-blue-700
                                            hover:file:bg-blue-100"
                                    />
                                    {importForm.errors.file && <div className="text-red-500 text-xs mt-1">{importForm.errors.file}</div>}
                                </div>
                                <div className="flex justify-end space-x-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsImportOpen(false)}
                                        className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium"
                                    >
                                        キャンセル
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={importForm.processing}
                                        className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                                    >
                                        インポート実行
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* 新規登録モーダル */}
                {isCreateOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
                            <h2 className="text-lg font-bold mb-4">ロケーション異動の登録</h2>
                            <form onSubmit={handleCreateSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">対象資産</label>
                                    <select
                                        value={createForm.data.asset_id}
                                        onChange={e => handleAssetChange(e, createForm)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    >
                                        <option value="">資産を選択してください</option>
                                        {assets?.map(asset => (
                                            <option key={asset.id} value={asset.id}>
                                                {asset.asset_code} : {asset.name}
                                            </option>
                                        ))}
                                    </select>
                                    {createForm.errors.asset_id && <div className="text-red-500 text-xs mt-1">{createForm.errors.asset_id}</div>}
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更前部署</label>
                                        <input
                                            type="text"
                                            value={createForm.data.previous_department}
                                            onChange={e => createForm.setData('previous_department', e.target.value)}
                                            className="mt-1 block w-full bg-gray-50 border-gray-300 rounded-md shadow-sm border p-2 text-sm text-gray-600"
                                            placeholder="自動入力"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更後部署</label>
                                        <input
                                            type="text"
                                            value={createForm.data.new_department}
                                            onChange={e => createForm.setData('new_department', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                            placeholder="空欄なら変更前と同じ"
                                        />
                                        {createForm.errors.new_department && <div className="text-red-500 text-xs mt-1">{createForm.errors.new_department}</div>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更前設置場所</label>
                                        <input
                                            type="text"
                                            value={createForm.data.previous_location}
                                            onChange={e => createForm.setData('previous_location', e.target.value)}
                                            className="mt-1 block w-full bg-gray-50 border-gray-300 rounded-md shadow-sm border p-2 text-sm text-gray-600"
                                            placeholder="自動入力"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更後設置場所</label>
                                        <input
                                            type="text"
                                            value={createForm.data.new_location}
                                            onChange={e => createForm.setData('new_location', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                            placeholder="空欄なら変更前と同じ"
                                        />
                                        {createForm.errors.new_location && <div className="text-red-500 text-xs mt-1">{createForm.errors.new_location}</div>}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">移動日</label>
                                    <input
                                        type="date"
                                        value={createForm.data.moved_date}
                                        onChange={e => createForm.setData('moved_date', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {createForm.errors.moved_date && <div className="text-red-500 text-xs mt-1">{createForm.errors.moved_date}</div>}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">備考（理由など）</label>
                                    <textarea
                                        value={createForm.data.reason}
                                        onChange={e => createForm.setData('reason', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        rows="2"
                                    ></textarea>
                                    {createForm.errors.reason && <div className="text-red-500 text-xs mt-1">{createForm.errors.reason}</div>}
                                </div>

                                <div className="flex justify-end space-x-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsCreateOpen(false)}
                                        className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium"
                                    >
                                        キャンセル
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={createForm.processing}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                    >
                                        登録
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* 編集モーダル */}
                {editingLocation && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
                            <h2 className="text-lg font-bold mb-4">ロケーション異動の編集</h2>
                            <form onSubmit={handleEditSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">対象資産</label>
                                    <select
                                        value={editForm.data.asset_id}
                                        onChange={e => handleAssetChange(e, editForm)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    >
                                        <option value="">資産を選択してください</option>
                                        {assets?.map(asset => (
                                            <option key={asset.id} value={asset.id}>
                                                {asset.asset_code} : {asset.name}
                                            </option>
                                        ))}
                                    </select>
                                    {editForm.errors.asset_id && <div className="text-red-500 text-xs mt-1">{editForm.errors.asset_id}</div>}
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更前部署</label>
                                        <input
                                            type="text"
                                            value={editForm.data.previous_department}
                                            onChange={e => editForm.setData('previous_department', e.target.value)}
                                            className="mt-1 block w-full bg-gray-50 border-gray-300 rounded-md shadow-sm border p-2 text-sm text-gray-600"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更後部署</label>
                                        <input
                                            type="text"
                                            value={editForm.data.new_department}
                                            onChange={e => editForm.setData('new_department', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                            placeholder="空欄なら変更前と同じ"
                                        />
                                        {editForm.errors.new_department && <div className="text-red-500 text-xs mt-1">{editForm.errors.new_department}</div>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更前設置場所</label>
                                        <input
                                            type="text"
                                            value={editForm.data.previous_location}
                                            onChange={e => editForm.setData('previous_location', e.target.value)}
                                            className="mt-1 block w-full bg-gray-50 border-gray-300 rounded-md shadow-sm border p-2 text-sm text-gray-600"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">変更後設置場所</label>
                                        <input
                                            type="text"
                                            value={editForm.data.new_location}
                                            onChange={e => editForm.setData('new_location', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                            placeholder="空欄なら変更前と同じ"
                                        />
                                        {editForm.errors.new_location && <div className="text-red-500 text-xs mt-1">{editForm.errors.new_location}</div>}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">移動日</label>
                                    <input
                                        type="date"
                                        value={editForm.data.moved_date}
                                        onChange={e => editForm.setData('moved_date', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {editForm.errors.moved_date && <div className="text-red-500 text-xs mt-1">{editForm.errors.moved_date}</div>}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">備考（理由など）</label>
                                    <textarea
                                        value={editForm.data.reason}
                                        onChange={e => editForm.setData('reason', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        rows="2"
                                    ></textarea>
                                    {editForm.errors.reason && <div className="text-red-500 text-xs mt-1">{editForm.errors.reason}</div>}
                                </div>

                                <div className="flex justify-end space-x-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setEditingLocation(null)}
                                        className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium"
                                    >
                                        キャンセル
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={editForm.processing}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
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