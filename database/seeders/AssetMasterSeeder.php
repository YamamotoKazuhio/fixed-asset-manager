<?php

namespace Database\Seeders;

use App\Models\Asset;
use Illuminate\Database\Seeder;

class AssetMasterSeeder extends Seeder
{
    public function run(): void
    {
        $departments = [
            'システム部' => [
                'location' => '本社サーバールーム',
                'area' => '関東エリア',
                'items' => [
                    ['name' => '基幹系管理サーバー (Rack 01)', 'acquisition_cost' => 1200000, 'acquisition_date' => '2022-05-20', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'バックアップストレージ (NAS 16TB)', 'acquisition_cost' => 680000, 'acquisition_date' => '2023-02-15', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'コアスイッチ (L3 48ポート)', 'acquisition_cost' => 540000, 'acquisition_date' => '2022-08-01', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'UTM セキュリティアプライアンス', 'acquisition_cost' => 480000, 'acquisition_date' => '2024-01-10', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '無停電電源装置 (UPS 3000VA)', 'acquisition_cost' => 260000, 'acquisition_date' => '2023-06-01', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'インフラ監視用ワークステーション', 'acquisition_cost' => 240000, 'acquisition_date' => '2024-04-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '社内Wi-Fiコントローラー＆APセット', 'acquisition_cost' => 320000, 'acquisition_date' => '2023-10-15', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'KVMスイッチ (16ポート IP対応)', 'acquisition_cost' => 190000, 'acquisition_date' => '2022-11-20', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => '検証環境用ミニサーバー', 'acquisition_cost' => 210000, 'acquisition_date' => '2024-07-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => 'ネットワーク測定器・ケーブルテスター', 'acquisition_cost' => 150000, 'acquisition_date' => '2023-04-10', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                ],
            ],
            '総務部' => [
                'location' => '本社オフィス 1F',
                'area' => '関東エリア',
                'items' => [
                    ['name' => '総務部カラー複合機 (A3対応)', 'acquisition_cost' => 850000, 'acquisition_date' => '2021-10-10', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => '業務用大型シュレッダー', 'acquisition_cost' => 280000, 'acquisition_date' => '2022-04-01', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => '会議室用大型モニター (75インチ)', 'acquisition_cost' => 340000, 'acquisition_date' => '2023-05-12', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'Web会議システムセット (カメラ・マイク)', 'acquisition_cost' => 185000, 'acquisition_date' => '2023-09-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '耐火金庫 (生体認証・テンキー式)', 'acquisition_cost' => 310000, 'acquisition_date' => '2021-06-15', 'useful_life' => 8, 'depreciation_method' => '定額法'],
                    ['name' => '勤怠・入退室管理カードリーダー端末', 'acquisition_cost' => 160000, 'acquisition_date' => '2024-02-01', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => '受付案内用タブレット＆スタンド', 'acquisition_cost' => 135000, 'acquisition_date' => '2024-04-10', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '事務用ノートPC (14インチ)', 'acquisition_cost' => 155000, 'acquisition_date' => '2023-11-05', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '応接セット (ソファ・テーブル)', 'acquisition_cost' => 420000, 'acquisition_date' => '2022-03-20', 'useful_life' => 8, 'depreciation_method' => '定額法'],
                    ['name' => 'プロジェクター＆電動スクリーン', 'acquisition_cost' => 230000, 'acquisition_date' => '2023-01-25', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                ],
            ],
            '営業部' => [
                'location' => '大阪支社 2F',
                'area' => '関西エリア',
                'items' => [
                    ['name' => '営業用ノートPC (Let\'s note 01)', 'acquisition_cost' => 180000, 'acquisition_date' => '2023-07-15', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '営業用ノートPC (Let\'s note 02)', 'acquisition_cost' => 180000, 'acquisition_date' => '2023-07-15', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '営業用ノートPC (Let\'s note 03)', 'acquisition_cost' => 195000, 'acquisition_date' => '2024-04-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '法人向けスマートフォン (営業1号)', 'acquisition_cost' => 110000, 'acquisition_date' => '2024-03-01', 'useful_life' => 3, 'depreciation_method' => '定額法'],
                    ['name' => '法人向けスマートフォン (営業2号)', 'acquisition_cost' => 110000, 'acquisition_date' => '2024-03-01', 'useful_life' => 3, 'depreciation_method' => '定額法'],
                    ['name' => '商談用タブレット (iPad Pro)', 'acquisition_cost' => 148000, 'acquisition_date' => '2023-12-10', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => 'モバイルプロジェクター', 'acquisition_cost' => 125000, 'acquisition_date' => '2023-08-20', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '展示会用デジタルサイネージ', 'acquisition_cost' => 290000, 'acquisition_date' => '2022-09-15', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'ポータブルスキャナー (名刺・契約書用)', 'acquisition_cost' => 115000, 'acquisition_date' => '2024-01-20', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '営業車搭載ドライブレコーダー＆GPS', 'acquisition_cost' => 130000, 'acquisition_date' => '2023-05-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                ],
            ],
            '開発部' => [
                'location' => '本社オフィス 3F',
                'area' => '関東エリア',
                'items' => [
                    ['name' => '開発用デスクトップPC (Core i7 / 32GB)', 'acquisition_cost' => 220000, 'acquisition_date' => '2024-04-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '開発用デスクトップPC (Core i9 / 64GB)', 'acquisition_cost' => 310000, 'acquisition_date' => '2024-04-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '開発用ノートPC (MacBook Pro 16)', 'acquisition_cost' => 360000, 'acquisition_date' => '2023-10-01', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '4Kウルトラワイドモニター (34インチ)', 'acquisition_cost' => 145000, 'acquisition_date' => '2024-02-15', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => '4Kデュアルモニターセット (27インチ×2)', 'acquisition_cost' => 130000, 'acquisition_date' => '2023-11-20', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => 'ローカルビルド用ミニPCサーバー', 'acquisition_cost' => 250000, 'acquisition_date' => '2023-06-10', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '実機検証用Android端末セット', 'acquisition_cost' => 165000, 'acquisition_date' => '2024-01-15', 'useful_life' => 3, 'depreciation_method' => '定額法'],
                    ['name' => '実機検証用iOS端末セット', 'acquisition_cost' => 190000, 'acquisition_date' => '2024-01-15', 'useful_life' => 3, 'depreciation_method' => '定額法'],
                    ['name' => 'エルゴノミクスチェア (開発席用)', 'acquisition_cost' => 128000, 'acquisition_date' => '2022-07-01', 'useful_life' => 8, 'depreciation_method' => '定額法'],
                    ['name' => 'ハードウェアデバッガ・計測器セット', 'acquisition_cost' => 215000, 'acquisition_date' => '2023-03-18', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                ],
            ],
            '製造部' => [
                'location' => '群馬工場 棟内',
                'area' => '関東エリア',
                'items' => [
                    ['name' => '製造ライン用検査端末 (Line A)', 'acquisition_cost' => 350000, 'acquisition_date' => '2023-01-10', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '製造ライン用検査端末 (Line B)', 'acquisition_cost' => 350000, 'acquisition_date' => '2023-01-10', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => 'CNCフライス盤 制御ユニット', 'acquisition_cost' => 1450000, 'acquisition_date' => '2021-08-01', 'useful_life' => 7, 'depreciation_method' => '定額法'],
                    ['name' => '三次元測定機 (品質管理室)', 'acquisition_cost' => 1800000, 'acquisition_date' => '2022-02-10', 'useful_life' => 7, 'depreciation_method' => '定額法'],
                    ['name' => 'バーコード・QRハンディターミナル (5台)', 'acquisition_cost' => 420000, 'acquisition_date' => '2023-09-15', 'useful_life' => 4, 'depreciation_method' => '定額法'],
                    ['name' => '工場ラベルプリンター (産業用)', 'acquisition_cost' => 275000, 'acquisition_date' => '2023-04-20', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => '電動パレットトラック (倉庫搬送用)', 'acquisition_cost' => 620000, 'acquisition_date' => '2022-11-01', 'useful_life' => 6, 'depreciation_method' => '定額法'],
                    ['name' => 'デジタルマイクロメーター・ノギス一式', 'acquisition_cost' => 195000, 'acquisition_date' => '2024-03-10', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                    ['name' => '防塵・耐衝撃現場用タブレット', 'acquisition_cost' => 210000, 'acquisition_date' => '2024-05-01', 'useful_life' => 3, 'depreciation_method' => '定額法'],
                    ['name' => 'ライン稼働監視用大型サイネージ', 'acquisition_cost' => 245000, 'acquisition_date' => '2023-12-01', 'useful_life' => 5, 'depreciation_method' => '定額法'],
                ],
            ],
        ];

        $counter = 1;

        foreach ($departments as $departmentName => $config) {
            foreach ($config['items'] as $item) {
                $assetCode = sprintf('AST-%04d', $counter);

                Asset::firstOrCreate(
                    ['asset_code' => $assetCode],
                    [
                        'name' => $item['name'],
                        'acquisition_cost' => $item['acquisition_cost'],
                        'acquisition_date' => $item['acquisition_date'],
                        'useful_life' => $item['useful_life'],
                        'depreciation_method' => $item['depreciation_method'],
                        'department' => $departmentName,
                        'location' => $config['location'],
                        'area' => $config['area'],
                        'status' => 'active',
                    ]
                );

                $counter++;
            }
        }
    }
}