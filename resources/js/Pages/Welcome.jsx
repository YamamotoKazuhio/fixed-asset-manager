import React from 'react';
import { Head, Link } from '@inertiajs/react';

export default function Welcome({ auth, canLogin }) {
    return (
        <>
            <Head title="固定資産管理システム" />
            <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4">
                <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">
                        固定資産管理システム
                    </h1>
                    <p className="text-sm text-gray-600 mb-8">
                        企業内の固定資産台帳、減価償却、ライフサイクルを<br/>一元管理するシステムです。
                    </p>

                    <div className="space-y-4">
                        {auth?.user ? (
                            <Link
                                href={route('dashboard')}
                                className="w-full inline-block bg-indigo-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-indigo-700 transition"
                            >
                                ダッシュボードへ移動
                            </Link>
                        ) : (
                            canLogin && (
                                <Link
                                    href={route('login')}
                                    className="w-full inline-block bg-indigo-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-indigo-700 transition"
                                >
                                    ログインページへ
                                </Link>
                            )
                        )}
                    </div>
                </div>

                <footer className="mt-8 text-xs text-gray-500">
                    &copy; Fixed Asset Management System. All rights reserved.
                </footer>
            </div>
        </>
    );
}