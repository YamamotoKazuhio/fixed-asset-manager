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

export default function Disposals({
    activeAssets = [],
    assets = [],
    disposals,
    departments = [],
    filters = {},
    filterInfo,
}) {
    const { auth } = usePage().props;
    const currentUser = auth?.user;
    const isAdmin = Number(filterInfo?.is_admin ?? currentUser?.is_admin ?? 0) === 1;
    const userDepartment = filterInfo?.department ?? currentUser?.department ?? '';
    const isAccountant = currentUser?.role === 'accountant';

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingDisposal, setEditingDisposal] = useState(null);
    const [isImportOpen, setIsImportOpen] = useState(false);

    // 検索フォームステート
    const [searchDisposalDate, setSearchDisposalDate] = useState(filters?.disposal_date ?? '');
    const [searchDepartment, setSearchDepartment] = useState(
        isAdmin ? (filters?.department ?? '') : ''
    );
    const [searchAssetKeyword, setSearchAssetKeyword] = useState(filters?.asset_keyword ?? '');
    const [searchDisposalType, setSearchDisposalType] = useState(filters?.disposal_type ?? '');

    const createForm = useForm({
        asset_id: '',
        disposal_type: '除却',
        disposal_date: new Date().toISOString().split('T')[0],
        book_value: '',
        sale_price: '0',
        gain_or_loss: '0',
        reason: '',
    });

    const editForm = useForm({
        asset_id: '',
        disposal_type: '除却',
        disposal_date: '',
        book_value: '',
        sale_price: '',
        gain_or_loss: '',
        reason: '',
    });

    const importForm = useForm({
        file: null,
    });

    const deleteForm = useForm({});

    // ページネーションデータの正規化
    const disposalList = useMemo(() => {
        if (Array.isArray(disposals?.data)) return disposals.data;
        if (Array.isArray(disposals)) return disposals;
        return [];
    }, [disposals]);

    const currentPage = Number(disposals?.current_page ?? 1);
    const lastPage = Number(disposals?.last_page ?? 1);
    const totalCount = Number(disposals?.total ?? disposalList.length);
    const fromCount = Number(disposals?.from ?? (disposalList.length > 0 ? 1 : 0));
    const toCount = Number(disposals?.to ?? disposalList.length);

    const paginationItems = useMemo(
        () => buildPaginationItems(currentPage, lastPage),
        [currentPage, lastPage]
    );

    // 権限に応じた対象資産プルダウン候補（is_admin=1 は全データ、is_admin=0 は所属部署のみ）
    const selectableActiveAssets = useMemo(() => {
        const list = Array.isArray(activeAssets) ? activeAssets : [];
        if (isAdmin) return list;
        return list.filter((a) => (a.department ?? '') === userDepartment);
    }, [activeAssets, isAdmin, userDepartment]);

    const selectableEditAssets = useMemo(() => {
        const list = Array.isArray(assets) ? assets : [];
        if (isAdmin) return list;
        return list.filter((a) => (a.department ?? '') === userDepartment);
    }, [assets, isAdmin, userDepartment]);

    // 管理部署プルダウン選択肢
    const departmentOptions = useMemo(() => {
        if (Array.isArray(departments) && departments.length > 0) {
            return departments;
        }
        const set = new Set([
            ...disposalList.map((d) => d.asset?.department).filter(Boolean),
            ...(Array.isArray(assets) ? assets.map((a) => a.department).filter(Boolean) : []),
        ]);
        return Array.from(set).sort();
    }, [departments, disposalList, assets]);

    const buildQueryParams = (page = 1, overrides = {}) => {
        const params = {
            disposal_date: overrides.disposal_date !== undefined ? overrides.disposal_date : searchDisposalDate,
            asset_keyword: overrides.asset_keyword !== undefined ? overrides.asset_keyword : searchAssetKeyword,
            disposal_type: overrides.disposal_type !== undefined ? overrides.disposal_type : searchDisposalType,
            page,
        };

        if (isAdmin) {
            const deptVal = overrides.department !== undefined ? overrides.department : searchDepartment;
            if (deptVal) {
                params.department = deptVal;
            }
        }

        if (!params.disposal_date) delete params.disposal_date;
        if (!params.asset_keyword) delete params.asset_keyword;
        if (!params.disposal_type) delete params.disposal_type;

        return params;
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        router.get(route('assets.disposals'), buildQueryParams(1), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleSearchReset = () => {
        setSearchDisposalDate('');
        setSearchAssetKeyword('');
        setSearchDisposalType('');
        if (isAdmin) {
            setSearchDepartment('');
        }
        router.get(route('assets.disposals'), {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const goToPage = (page) => {
        if (page < 1 || page > lastPage || page === currentPage) return;
        router.get(route('assets.disposals'), buildQueryParams(page), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        createForm.post(route('assets.disposals.store'), {
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const openEditModal = (item) => {
        setEditingDisposal(item);
        editForm.setData({
            asset_id: item.asset_id,
            disposal_type: item.disposal_type,
            disposal_date: item.disposal_date,
            book_value: item.book_value,
            sale_price: item.sale_price ?? '0',
            gain_or_loss: item.gain_or_loss,
            reason: item.reason || '',
        });
    };

    const handleEditSubmit = (e) => {
        e.preventDefault();
        editForm.put(route('assets.disposals.update', editingDisposal.id), {
            onSuccess: () => {
                setEditingDisposal(null);
                editForm.reset();
            },
        });
    };

    const handleDelete = (id) => {
        if (confirm('このライフサイクル（除却・売却）履歴を削除してもよろしいですか？')) {
            deleteForm.delete(route('assets.disposals.destroy', id));
        }
    };

    const handleExport = () => {
        const params = new URLSearchParams();
        if (searchDisposalDate) params.set('disposal_date', searchDisposalDate);
        if (isAdmin && searchDepartment) params.set('department', searchDepartment);
        if (searchAssetKeyword) params.set('asset_keyword', searchAssetKeyword);
        if (searchDisposalType) params.set('disposal_type', searchDisposalType);
        const qs = params.toString();
        window.location.href = qs ? `${route('assets.disposals.export')}?${qs}` : route('assets.disposals.export');
    };

    const handleImportSubmit = (e) => {
        e.preventDefault();
        importForm.post(route('assets.disposals.import'), {
            onSuccess: () => {
                setIsImportOpen(false);
                importForm.reset();
            },
        });
    };

    return (
        <>
            <Head title="ライフサイクル管理（除却・売却）" />
            <div className="min-h-screen bg-gray-100 p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">ライフサイクル管理（除却・売却）</h1>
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

                            {!isAccountant && (
                                <button
                                    onClick={() => setIsImportOpen(true)}
                                    className="bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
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

                            {!isAccountant && (
                                <button
                                    onClick={() => setIsCreateOpen(true)}
                                    className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                >
                                    除却・売却を登録
                                </button>
                            )}
                        </div>
                    </div>

                    {/* 検索フォーム */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="bg-white shadow-sm rounded-lg p-4 mb-6 border border-gray-200"
                    >
                        <div className={`grid grid-cols-1 gap-4 items-end ${isAdmin ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    処理日
                                </label>
                                <input
                                    type="date"
                                    value={searchDisposalDate}
                                    onChange={(e) => setSearchDisposalDate(e.target.value)}
                                    className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                />
                            </div>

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

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    資産名 / 番号
                                </label>
                                <input
                                    type="text"
                                    value={searchAssetKeyword}
                                    onChange={(e) => setSearchAssetKeyword(e.target.value)}
                                    placeholder="例：AST-0001 / ノートPC"
                                    className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    種別
                                </label>
                                <select
                                    value={searchDisposalType}
                                    onChange={(e) => setSearchDisposalType(e.target.value)}
                                    className="block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                >
                                    <option value="">すべての種別</option>
                                    <option value="除却">除却</option>
                                    <option value="売却">売却</option>
                                    <option value="滅失">滅失</option>
                                </select>
                            </div>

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
                                : '該当するライフサイクル履歴はありません（0件）'}
                        </div>
                        {lastPage > 1 && (
                            <div>
                                {currentPage} / {lastPage} ページ
                            </div>
                        )}
                    </div>

                    <div className="bg-white shadow-sm rounded-lg overflow-x-auto p-6 border border-gray-200">
                        <p className="text-sm text-gray-600 mb-6">
                            固定資産の除却、売却、滅失などのライフサイクル終了に関する履歴一覧です。
                        </p>

                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">処理日</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">管理部署</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">資産名 / 番号</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">種別</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">帳簿価額</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">売却価額</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">損益</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">理由</th>
                                    {!isAccountant && (
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {disposalList.length === 0 ? (
                                    <tr>
                                        <td colSpan={isAccountant ? '8' : '9'} className="px-4 py-8 text-center text-sm text-gray-500">
                                            表示対象のライフサイクル履歴がありません。
                                        </td>
                                    </tr>
                                ) : (
                                    disposalList.map((item) => (
                                        <tr key={item.id}>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">{item.disposal_date}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">{item.asset?.department || '-'}</td>
                                            <td className="px-4 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">{item.asset?.name || '-'}</div>
                                                <div className="text-xs text-gray-500">{item.asset?.asset_code || '-'}</div>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                                    item.disposal_type === '売却' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'
                                                }`}>
                                                    {item.disposal_type}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">¥{Number(item.book_value).toLocaleString()}</td>
                                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">¥{Number(item.sale_price).toLocaleString()}</td>
                                            <td className={`px-4 py-4 whitespace-nowrap text-sm font-semibold ${item.gain_or_loss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                ¥{Number(item.gain_or_loss).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-gray-500">{item.reason || '-'}</td>
                                            {!isAccountant && (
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
                                            )}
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

                {/* 新規登録モーダル */}
                {isCreateOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-md w-full p-6">
                            <h2 className="text-lg font-bold mb-4">除却・売却の登録</h2>
                            <form onSubmit={handleCreateSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        対象資産 {isAdmin ? '（全資産）' : `（所属部署：${userDepartment || '未設定'}）`}
                                    </label>
                                    <select
                                        value={createForm.data.asset_id}
                                        onChange={(e) => {
                                            const selectedId = e.target.value;
                                            const found = selectableActiveAssets.find((a) => a.id == selectedId);
                                            createForm.setData((data) => ({
                                                ...data,
                                                asset_id: selectedId,
                                                book_value: found ? found.book_value : data.book_value,
                                            }));
                                        }}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="">選択してください</option>
                                        {selectableActiveAssets.map((asset) => (
                                            <option key={asset.id} value={asset.id}>
                                                {asset.asset_code} : {asset.name}（{asset.department || '-'} / 帳簿価額: ¥{Number(asset.book_value).toLocaleString()}）
                                            </option>
                                        ))}
                                    </select>
                                    {createForm.errors.asset_id && <div className="text-red-500 text-xs mt-1">{createForm.errors.asset_id}</div>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">処理種別</label>
                                    <select
                                        value={createForm.data.disposal_type}
                                        onChange={(e) => createForm.setData('disposal_type', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="除却">除却</option>
                                        <option value="売却">売却</option>
                                        <option value="滅失">滅失</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">処理日</label>
                                    <input
                                        type="date"
                                        value={createForm.data.disposal_date}
                                        onChange={(e) => createForm.setData('disposal_date', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">帳簿価額</label>
                                        <input
                                            type="number"
                                            value={createForm.data.book_value}
                                            onChange={(e) => createForm.setData('book_value', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">売却価額</label>
                                        <input
                                            type="number"
                                            value={createForm.data.sale_price}
                                            onChange={(e) => createForm.setData('sale_price', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">損益 (売却価額 - 帳簿価額等)</label>
                                    <input
                                        type="number"
                                        value={createForm.data.gain_or_loss}
                                        onChange={(e) => createForm.setData('gain_or_loss', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">理由・備考</label>
                                    <textarea
                                        value={createForm.data.reason}
                                        onChange={(e) => createForm.setData('reason', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        rows="2"
                                    ></textarea>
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
                {editingDisposal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-md w-full p-6">
                            <h2 className="text-lg font-bold mb-4">除却・売却情報の編集</h2>
                            <form onSubmit={handleEditSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        対象資産 {isAdmin ? '（全資産）' : `（所属部署：${userDepartment || '未設定'}）`}
                                    </label>
                                    <select
                                        value={editForm.data.asset_id}
                                        onChange={(e) => editForm.setData('asset_id', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="">選択してください</option>
                                        {selectableEditAssets.map((asset) => (
                                            <option key={asset.id} value={asset.id}>
                                                {asset.asset_code} : {asset.name}（{asset.department || '-'}）
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">処理種別</label>
                                    <select
                                        value={editForm.data.disposal_type}
                                        onChange={(e) => editForm.setData('disposal_type', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="除却">除却</option>
                                        <option value="売却">売却</option>
                                        <option value="滅失">滅失</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">処理日</label>
                                    <input
                                        type="date"
                                        value={editForm.data.disposal_date}
                                        onChange={(e) => editForm.setData('disposal_date', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">帳簿価額</label>
                                        <input
                                            type="number"
                                            value={editForm.data.book_value}
                                            onChange={(e) => editForm.setData('book_value', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">売却価額</label>
                                        <input
                                            type="number"
                                            value={editForm.data.sale_price}
                                            onChange={(e) => editForm.setData('sale_price', e.target.value)}
                                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">損益</label>
                                    <input
                                        type="number"
                                        value={editForm.data.gain_or_loss}
                                        onChange={(e) => editForm.setData('gain_or_loss', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">理由・備考</label>
                                    <textarea
                                        value={editForm.data.reason}
                                        onChange={(e) => editForm.setData('reason', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                        rows="2"
                                    ></textarea>
                                </div>
                                <div className="flex justify-end space-x-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setEditingDisposal(null)}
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

                {/* インポートモーダル */}
                {isImportOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-md w-full p-6">
                            <h2 className="text-lg font-bold mb-4">ライフサイクル履歴インポート</h2>
                            <form onSubmit={handleImportSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">CSVファイル</label>
                                    <input
                                        type="file"
                                        onChange={(e) => importForm.setData('file', e.target.files[0])}
                                        className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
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
                                        className="bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
                                    >
                                        インポート実行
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