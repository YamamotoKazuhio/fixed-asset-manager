import React, { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';

export default function Index({ users }) {
    const [isOpen, setIsOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [clientErrors, setClientErrors] = useState({});

    const {
        data,
        setData,
        post,
        put,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        employee_number: '',
        name: '',
        department: 'システム部',
        email: '',
        current_password: '',
        password: '',
        password_confirmation: '',
        role: 'Class_NA',
    });

    const openCreateModal = () => {
        reset();
        clearErrors();
        setClientErrors({});
        setEditingUser(null);
        setIsOpen(true);
    };

    const openEditModal = (user) => {
        clearErrors();
        setClientErrors({});
        setEditingUser(user);
        setData({
            employee_number: user.employee_number,
            name: user.name,
            department: user.department,
            email: user.email,
            current_password: '',
            password: '',
            password_confirmation: '',
            role: user.role,
        });
        setIsOpen(true);
    };

    const closeModal = () => {
        setIsOpen(false);
        clearErrors();
        setClientErrors({});
    };

    const validatePasswordInputs = () => {
        const nextErrors = {};
        const hasCurrent = Boolean(data.current_password && data.current_password.trim() !== '');
        const hasNew = Boolean(data.password && data.password.trim() !== '');
        const hasConfirm = Boolean(data.password_confirmation && data.password_confirmation.trim() !== '');

        if (editingUser) {
            // ユーザー編集時：いずれか1つでも入力されていればチェック
            if (hasCurrent || hasNew || hasConfirm) {
                if (!hasCurrent) {
                    nextErrors.current_password = '現在のパスワードを入力してください。';
                }
                if (!hasNew) {
                    nextErrors.password = '新しいパスワードを入力してください。';
                } else if (data.password.length < 8) {
                    nextErrors.password = '新しいパスワードは8文字以上で入力してください。';
                }
                if (!hasConfirm) {
                    nextErrors.password_confirmation = '新しいパスワードの再入力を入力してください。';
                } else if (data.password !== data.password_confirmation) {
                    nextErrors.password_confirmation = '新しいパスワードと新しいパスワードの再入力が一致しません。';
                }
            }
        } else {
            // 新規ユーザー登録時：パスワード欄が入力されている場合のみチェック（未入力時は初期値 Passw0rd!）
            if (hasCurrent || hasNew || hasConfirm) {
                if (!hasNew) {
                    nextErrors.password = '新しいパスワードを入力してください。';
                } else if (data.password.length < 8) {
                    nextErrors.password = '新しいパスワードは8文字以上で入力してください。';
                }
                if (!hasConfirm) {
                    nextErrors.password_confirmation = '新しいパスワードの再入力を入力してください。';
                } else if (data.password !== data.password_confirmation) {
                    nextErrors.password_confirmation = '新しいパスワードと新しいパスワードの再入力が一致しません。';
                }
            }
        }

        return nextErrors;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        clearErrors();

        const validationErrors = validatePasswordInputs();
        if (Object.keys(validationErrors).length > 0) {
            setClientErrors(validationErrors);
            return;
        }
        setClientErrors({});

        if (editingUser) {
            put(route('users.update', editingUser.id), {
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('users.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDelete = (id) => {
        if (confirm('本当にこのユーザーを削除しますか？')) {
            destroy(route('users.destroy', id));
        }
    };

    // 職域（ロール）の表示用ラベル
    const roleLabels = {
        Class_B: 'B級職',
        Class_K: 'K級職',
        Class_NA: '一般職',
    };

    // 職域ごとに異なるバッジの色を返す関数
    const getRoleBadgeStyle = (role) => {
        switch (role) {
            case 'Class_B':
                return 'bg-purple-100 text-purple-800'; // B級職：紫系
            case 'Class_K':
                return 'bg-green-100 text-green-800';   // K級職：緑系
            case 'Class_NA':
            default:
                return 'bg-blue-100 text-blue-800';     // 一般職：青系
        }
    };

    const currentPasswordError = clientErrors.current_password || errors.current_password;
    const newPasswordError = clientErrors.password || errors.password;
    const confirmPasswordError = clientErrors.password_confirmation || errors.password_confirmation;

    return (
        <>
            <Head title="ユーザー管理" />
            <div className="min-h-screen bg-gray-100 p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-2xl font-bold text-gray-800">ユーザー管理</h1>
                        <div className="space-x-4">
                            <Link href={route('dashboard')} className="text-sm text-indigo-600 hover:underline">
                                &larr; ダッシュボードに戻る
                            </Link>
                            <button
                                onClick={openCreateModal}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                            >
                                新規登録
                            </button>
                        </div>
                    </div>

                    <div className="bg-white shadow-sm rounded-lg overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">社員番号</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">部署</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">氏名</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">職域</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">メールアドレス</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">管理者権限</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {users.map((user) => (
                                    <tr key={user.id}>
                                        {/* 1. 社員番号 */}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.employee_number}</td>
                                        {/* 2. 部署 */}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.department}</td>
                                        {/* 3. 氏名 */}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.name}</td>
                                        {/* 4. 職域（色分け対応） */}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeStyle(user.role)}`}>
                                                {roleLabels[user.role] || user.role}
                                            </span>
                                        </td>
                                        {/* 5. メールアドレス */}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                                        {/* 6. 管理者権限 */}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            {user.is_admin === 1 ? (
                                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-purple-100 text-purple-800">
                                                    権限あり
                                                </span>
                                            ) : (
                                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                                    権限なし
                                                </span>
                                            )}
                                        </td>
                                        {/* 7. 操作 */}
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                            <button onClick={() => openEditModal(user)} className="text-indigo-600 hover:text-indigo-900">編集</button>
                                            <button onClick={() => handleDelete(user.id)} className="text-red-600 hover:text-red-900">削除</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* モーダル */}
                {isOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
                            <h2 className="text-lg font-bold mb-4">{editingUser ? 'ユーザー編集' : '新規ユーザー登録'}</h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">社員番号</label>
                                    <input
                                        type="text"
                                        value={data.employee_number}
                                        onChange={e => setData('employee_number', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {errors.employee_number && <div className="text-red-500 text-xs mt-1">{errors.employee_number}</div>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">氏名</label>
                                    <input
                                        type="text"
                                        value={data.name}
                                        onChange={e => setData('name', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {errors.name && <div className="text-red-500 text-xs mt-1">{errors.name}</div>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">所属部署</label>
                                    <select
                                        value={data.department}
                                        onChange={e => setData('department', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="システム部">システム部（※管理者権限あり）</option>
                                        <option value="総務部">総務部（管理者権限なし）</option>
                                        <option value="営業部">営業部（管理者権限なし）</option>
                                        <option value="開発部">開発部（管理者権限なし）</option>
                                        <option value="製造部">製造部（管理者権限なし）</option>
                                    </select>
                                    {errors.department && <div className="text-red-500 text-xs mt-1">{errors.department}</div>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">メールアドレス</label>
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={e => setData('email', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {errors.email && <div className="text-red-500 text-xs mt-1">{errors.email}</div>}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        現在のパスワード(変更する場合のみ入力)
                                    </label>
                                    <input
                                        type="password"
                                        value={data.current_password}
                                        onChange={e => {
                                            setData('current_password', e.target.value);
                                            if (clientErrors.current_password) {
                                                setClientErrors(prev => ({ ...prev, current_password: '' }));
                                            }
                                        }}
                                        placeholder="変更する場合のみ入力"
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {currentPasswordError && (
                                        <div className="text-red-500 text-xs mt-1">{currentPasswordError}</div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        新しいパスワード(変更する場合のみ入力)
                                    </label>
                                    <input
                                        type="password"
                                        value={data.password}
                                        onChange={e => {
                                            setData('password', e.target.value);
                                            if (clientErrors.password) {
                                                setClientErrors(prev => ({ ...prev, password: '' }));
                                            }
                                        }}
                                        placeholder={editingUser ? '変更する場合のみ入力（8文字以上）' : '未入力時は Passw0rd!（8文字以上）'}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {newPasswordError && (
                                        <div className="text-red-500 text-xs mt-1">{newPasswordError}</div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">
                                        新しいパスワードの再入力(変更する場合のみ入力)
                                    </label>
                                    <input
                                        type="password"
                                        value={data.password_confirmation}
                                        onChange={e => {
                                            setData('password_confirmation', e.target.value);
                                            if (clientErrors.password_confirmation) {
                                                setClientErrors(prev => ({ ...prev, password_confirmation: '' }));
                                            }
                                        }}
                                        placeholder="変更する場合のみ入力"
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm"
                                    />
                                    {confirmPasswordError && (
                                        <div className="text-red-500 text-xs mt-1">{confirmPasswordError}</div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">職域（ロール）</label>
                                    <select
                                        value={data.role}
                                        onChange={e => setData('role', e.target.value)}
                                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm border p-2 text-sm bg-white"
                                    >
                                        <option value="Class_B">B級職</option>
                                        <option value="Class_K">K級職</option>
                                        <option value="Class_NA">一般職</option>
                                    </select>
                                    {errors.role && <div className="text-red-500 text-xs mt-1">{errors.role}</div>}
                                </div>

                                <div className="flex justify-end space-x-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={closeModal}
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