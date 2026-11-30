import React, { useState, useMemo } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';

const STATUS_OPTIONS = [
    '未実施',
    '現物あり',
    '現物なし',
    '要修繕',
    '所在不明',
];

const getStatusBadgeClass = (status) => {
    switch (status) {
        case '現物あり':
            return 'bg-green-100 text-green-800';
        case '要修繕':
            return 'bg-yellow-100 text-yellow-800';
        case '現物なし':
        case '所在不明':
            return 'bg-red-100 text-red-800';
        case '未実施':
        default:
            return 'bg-gray-100 text-gray-700';
    }
};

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

export default function Inventories({
    assets = [],
    inventories = [],
    rows = [],
    departments = [],
    departmentUsers = [],
    filters = {},
    filterInfo,
}) {
    const { auth } = usePage().props;
    const currentUser = auth?.user;
    const isAdmin = Number(filterInfo?.is_admin ?? currentUser?.is_admin ?? 0) === 1;
    const userDepartment = filterInfo?.department ?? currentUser?.department ?? '';

    // 検索条件ステート
    const [selectedDepartment, setSelectedDepartment] = useState(
        isAdmin ? (filters?.department ?? '') : userDepartment
    );
    const [searchAssetCode, setSearchAssetCode] = useState(filters?.asset_code ?? '');
    const [searchAssetName, setSearchAssetName] = useState(filters?.asset_name ?? '');

    // 行クリック編集モーダル用ステート
    const [editingRow, setEditingRow] = useState(null);

    const editForm = useForm({
        inventory_id: null,
        asset_id: '',
        checked_date: '',
        inventory_status: '未実施',
        checked_by: '',
        notes: '',
    });

    // rows がページネーションオブジェクトか配列か判定
    const isPaginated = Boolean(rows && !Array.isArray(rows) && Array.isArray(rows.data));

    const displayRows = useMemo(() => {
        if (isPaginated) {
            return rows.data;
        }
        if (Array.isArray(rows) && rows.length > 0) {
            return rows;
        }

        const latestByAssetId = {};
        if (Array.isArray(inventories)) {
            for (const inv of inventories) {
                if (!latestByAssetId[inv.asset_id]) {
                    latestByAssetId[inv.asset_id] = inv;
                }
            }
        }

        return (Array.isArray(assets) ? assets : []).map((asset) => {
            const latest = latestByAssetId[asset.id];
            return {
                row_key: `asset-${asset.id}`,
                inventory_id: latest?.id ?? null,
                asset_id: asset.id,
                department: asset.department ?? '',
                checked_date: latest?.checked_date ?? '',
                asset_code: asset.asset_code ?? '',
                asset_name: asset.name ?? '',
                location: asset.location ?? '',
                area: asset.area ?? '',
                inventory_status: latest?.inventory_status ?? '未実施',
                checked_by: latest?.checked_by ?? '',
                notes: latest?.notes ?? '',
            };
        });
    }, [isPaginated, rows, assets, inventories]);

    const currentPage = Number(isPaginated ? rows.current_page : 1);
    const lastPage = Number(isPaginated ? rows.last_page : 1);
    const totalCount = Number(isPaginated ? rows.total : displayRows.length);
    const fromCount = Number(isPaginated ? (rows.from ?? 0) : (displayRows.length > 0 ? 1 : 0));
    const toCount = Number(isPaginated ? (rows.to ?? 0) : displayRows.length);

    const paginationItems = useMemo(
        () => buildPaginationItems(currentPage, lastPage),
        [currentPage, lastPage]
    );

    // 部署プルダウン選択肢
    const departmentOptions = useMemo(() => {
        if (Array.isArray(departments) && departments.length > 0) {
            return departments;
        }
        const set = new Set(displayRows.map((r) => r.department).filter(Boolean));
        return Array.from(set).sort();
    }, [departments, displayRows]);

    const buildQueryParams = (page = 1, overrides = {}) => {
        const params = {
            asset_code: overrides.asset_code !== undefined ? overrides.asset_code : searchAssetCode,
            asset_name: overrides.asset_name !== undefined ? overrides.asset_name : searchAssetName,
            page,
        };

        if (isAdmin) {
            const deptVal = overrides.department !== undefined ? overrides.department : selectedDepartment;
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
        router.get(route('assets.inventories'), buildQueryParams(1), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleResetSearch = () => {
        const resetDept = isAdmin ? '' : userDepartment;
        setSelectedDepartment(resetDept);
        setSearchAssetCode('');
        setSearchAssetName('');

        router.get(route('assets.inventories'), {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const goToPage = (page) => {
        if (page < 1 || page > lastPage || page === currentPage) return;
        router.get(route('assets.inventories'), buildQueryParams(page), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    // 行クリックでモーダルを開く
    const handleRowClick = (row) => {
        setEditingRow(row);
        editForm.setData({
            inventory_id: row.inventory_id ?? null,
            asset_id: row.asset_id,
            checked_date: row.checked_date || new Date().toISOString().split('T')[0],
            inventory_status: STATUS_OPTIONS.includes(row.inventory_status)
                ? row.inventory_status
                : '未実施',
            checked_by: row.checked_by || '',
            notes: row.notes || '',
        });
        editForm.clearErrors();
    };

    const closeModal = () => {
        setEditingRow(null);
        editForm.reset();
        editForm.clearErrors();
    };

    const handleSaveRow = (e) => {
        e.preventDefault();
        if (!editingRow) return;

        if (editForm.data.inventory_id) {
            editForm.put(route('assets.inventories.update', editForm.data.inventory_id), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        } else {
            editForm.post(route('assets.inventories.store'), {
                preserveScroll: true,
                onSuccess: () => closeModal(),
            });
        }
    };

    return (
        <>
            <Head title="棚卸（実査）管理 - 固定資産管理システム" />
            <div className="min-h-screen bg-gray-100 p-6">
                <div className="max-w-7xl mx-auto">
                    {/* ヘッダー */}
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">棚卸（実査）管理</h1>
                            <p className="text-sm text-gray-600 mt-1">
                                {isAdmin
                                    ? '表示対象：全部署（管理者権限）｜行をクリックすると棚卸結果を登録・編集できます。'
                                    : `表示対象：所属部署「${userDepartment || '未設定'}」のみ｜行をクリックすると棚卸結果を登録・編集できます。`}
                            </p>
                        </div>
                        <div className="flex items-center space-x-4">
                            <Link href={route('dashboard')} className="text-sm text-indigo-600 hover:underline">
                                &larr; メインメニューに戻る
                            </Link>
                        </div>
                    </div>

                    {/* 検索エリア */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="bg-white shadow-sm rounded-lg p-4 mb-6 border border-gray-200"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    部署名
                                </label>
                                <select
                                    value={selectedDepartment}
                                    onChange={(e) => setSelectedDepartment(e.target.value)}
                                    disabled={!isAdmin && Boolean(userDepartment)}
                                    className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white disabled:bg-gray-100"
                                >
                                    {isAdmin && <option value="">すべての部署</option>}
                                    {departmentOptions.map((dept) => (
                                        <option key={dept} value={dept}>
                                            {dept}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    資産管理番号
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

                            <div className="flex justify-end space-x-2">
                                <button
                                    type="button"
                                    onClick={handleResetSearch}
                                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300"
                                >
                                    検索条件をクリア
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
                                : '該当する棚卸データはありません（0件）'}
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
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">部署名</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">実査日</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産管理番号</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産名</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">設置場所 / エリア</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">実査ステータス</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">確認者</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">備考</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {displayRows.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="px-4 py-8 text-center text-sm text-gray-500">
                                            該当する棚卸データがありません。
                                        </td>
                                    </tr>
                                ) : (
                                    displayRows.map((row) => (
                                        <tr
                                            key={row.row_key}
                                            onClick={() => handleRowClick(row)}
                                            className="hover:bg-indigo-50 cursor-pointer transition-colors"
                                            title="クリックして棚卸結果を登録・編集"
                                        >
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                                                {row.department || '-'}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {row.checked_date || '-'}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {row.asset_code || '-'}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                {row.asset_name || '-'}
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                                                <div>{row.location || '-'}</div>
                                                <div className="text-xs text-gray-400">{row.area || '-'}</div>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap">
                                                <span
                                                    className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeClass(
                                                        row.inventory_status
                                                    )}`}
                                                >
                                                    {row.inventory_status || '未実施'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                                                {row.checked_by || '-'}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-gray-500">
                                                {row.notes || '-'}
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

                {/* 行クリック時の棚卸結果 登録・編集モーダル */}
                {editingRow && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
                            <h2 className="text-lg font-bold text-gray-900 mb-1">
                                棚卸結果の登録・編集
                            </h2>
                            <p className="text-xs text-gray-500 mb-4">
                                {editingRow.department || '-'} / {editingRow.asset_code} : {editingRow.asset_name}
                            </p>

                            <form onSubmit={handleSaveRow} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        実査日
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.data.checked_date}
                                        onChange={(e) => editForm.setData('checked_date', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {editForm.errors.checked_date && (
                                        <div className="text-red-500 text-xs mt-1">{editForm.errors.checked_date}</div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        実査ステータス
                                    </label>
                                    <select
                                        value={editForm.data.inventory_status}
                                        onChange={(e) => editForm.setData('inventory_status', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        {STATUS_OPTIONS.map((status) => (
                                            <option key={status} value={status}>
                                                {status}
                                            </option>
                                        ))}
                                    </select>
                                    {editForm.errors.inventory_status && (
                                        <div className="text-red-500 text-xs mt-1">{editForm.errors.inventory_status}</div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        確認者（所属部署：{userDepartment || '未設定'}）
                                    </label>
                                    <select
                                        value={editForm.data.checked_by}
                                        onChange={(e) => editForm.setData('checked_by', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="">選択してください</option>
                                        {editForm.data.checked_by &&
                                            !departmentUsers.some((u) => u.name === editForm.data.checked_by) && (
                                                <option value={editForm.data.checked_by}>
                                                    {editForm.data.checked_by}
                                                </option>
                                            )}
                                        {departmentUsers.map((u) => (
                                            <option key={u.id} value={u.name}>
                                                {u.name}
                                            </option>
                                        ))}
                                    </select>
                                    {editForm.errors.checked_by && (
                                        <div className="text-red-500 text-xs mt-1">{editForm.errors.checked_by}</div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        備考
                                    </label>
                                    <textarea
                                        value={editForm.data.notes}
                                        onChange={(e) => editForm.setData('notes', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        rows="3"
                                    />
                                    {editForm.errors.notes && (
                                        <div className="text-red-500 text-xs mt-1">{editForm.errors.notes}</div>
                                    )}
                                </div>

                                <div className="flex justify-end space-x-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300"
                                    >
                                        キャンセル
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={editForm.processing}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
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