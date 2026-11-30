import React from 'react';
import { Head, Link } from '@inertiajs/react';

export default function DepreciationHelp() {
    return (
        <>
            <Head title="減価償却の計算方法とシミュレーションの解説" />
            <div className="min-h-screen bg-gray-100 p-6">
                <div className="max-w-4xl mx-auto bg-white shadow-sm rounded-lg p-8">
                    <div className="mb-6">
                        <Link href={route('assets.depreciation')} className="text-sm text-indigo-600 hover:underline">
                            &larr; 減価償却一覧に戻る
                        </Link>
                    </div>

                    <h1 className="text-2xl font-bold text-gray-800 mb-6">
                        減価償却（定額法および200%定率法）の仕組みと計算式
                    </h1>
                    
                    <p className="text-gray-700 mb-6">
                        日本の税法（法人税法・所得税法）に基づく、法定耐用年数に応じた減価償却の具体的な計算式と<br />償却率の仕組みについて解説します。
                    </p>

                    <section className="mb-8">
                        <h2 className="text-xl font-semibold text-gray-800 mb-3">1. 定額法の計算式と償却率</h2>
                        <p className="text-gray-700 mb-3">
                            定額法は、資産の取得価額に毎年の償却率を乗じて、毎年同額の減価償却費を計上する方法です。
                        </p>
                        
                        <h3 className="font-medium text-gray-800 mt-4 mb-2">基本計算式</h3>
                        <div className="bg-gray-50 p-3 rounded border text-center font-mono my-2">
                            年間減価償却費 = 取得価額 × 定額法償却率
                        </div>

                        <h3 className="font-medium text-gray-800 mt-4 mb-2">耐用年数に応じた償却率の例（財務省令による定め）</h3>
                        <ul className="list-disc list-inside text-gray-700 space-y-1 mb-3">
                            <li>耐用年数 3年: 0.334</li>
                            <li>耐用年数 5年: 0.200</li>
                            <li>耐用年数 6年: 0.167</li>
                            <li>耐用年数 10年: 0.100</li>
                        </ul>

                        <p className="text-sm text-gray-600 bg-yellow-50 p-3 rounded border border-yellow-200">
                            <strong>留意点:</strong> 平成19年（2007年）4月1日以後に取得した資産の場合、耐用年数を経過する最終期には、<br />備忘価額（1円）を残してそれ以上の償却を行わないよう調整されます。
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-xl font-semibold text-gray-800 mb-3">2. 定率法の計算式と償却率（200%定率法）</h2>
                        <p className="text-gray-700 mb-3">
                            現在の日本の税制では、原則として200%定率法（2倍定率法）が採用されています。<br />期初の帳簿価額（未償却残高）に対して一定の率を掛けるため、初期の償却額が大きく、年々減っていくのが特徴です。
                        </p>

                        <h3 className="font-medium text-gray-800 mt-4 mb-2">基本計算式</h3>
                        <div className="bg-gray-50 p-3 rounded border text-center font-mono my-2">
                            年間減価償却費 = 期初帳簿価額 × 定率法償却率
                        </div>

                        <h3 className="font-medium text-gray-800 mt-4 mb-2">定率法償却率の考え方</h3>
                        <p className="text-gray-700 mb-2">
                            基本の計算式は 「1 ÷ 耐用年数 × 2（200%）」です。
                        </p>
                        <p className="text-gray-700 mb-3">
                            <strong>耐用年数 5年の場合:</strong><br />
                            1 ÷ 5 × 2 = 0.400 （償却率 40%）
                        </p>

                        <h3 className="font-medium text-gray-800 mt-4 mb-2">実務・システム実装における複雑なルール（償却保証額と改定定率法）</h3>
                        <p className="text-gray-700 mb-3">
                            定率法をプログラムで正確にシミュレーションする場合、単に「期初帳簿価額 × 償却率」を繰り返すだけではなく、<br />以下の税法上の特例ロジックを組み込む必要があります。
                        </p>
                        
                        <div className="space-y-3 text-gray-700">
                            <div>
                                <h4 className="font-semibold text-gray-800">償却保証額</h4>
                                <p>資産の取得価額にあらかじめ定められた「保証率」を掛けた金額です。<br />各年の計算結果がこの「償却保証額」を下回るようになった事業年度からは、計算方法を切り替える必要があります。</p>
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800">改定定率法（切り替え後の計算）</h4>
                                <p>償却保証額を下回った年度以降は、以降の償却額が毎年同額になるよう、<br />「改定取得価額（切り替え前年度の期初帳簿価額など）」に「改定償却率」を掛けた金額を毎年の償却額として固定します。</p>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}