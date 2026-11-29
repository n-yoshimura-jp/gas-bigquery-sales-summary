# gas-bigquery-sales-summary

BigQuery の売上データを Google スプレッドシートに取り込み、月別・担当者別に集計する Google Apps Script（TypeScript）です。毎日の自動実行も設定できます。

## 主な機能

- BigQuery から売上データを SQL で取得し、「売上」シートに書き込む
- 月別・担当者別に件数・数量・売上を集計し、「集計」シートに書き出す
- 時間主導型トリガーで、毎日9時台に自動で実行する（任意）

## 処理の流れ

```
BigQuery（sales_demo.sales テーブル）
   │  ① SQL で取得（bigquery.ts）
   ▼
② データを検証し、月別・担当者別に集計（sales.ts）
   │  ③ ①と②がすべて成功してから書き込み（main.ts）
   ▼
スプレッドシートの「売上」シートと「集計」シート
```

## 出力例

「集計」シート（サンプルデータ30件から作成）

| 月 | 担当者 | 件数 | 数量合計 | 売上合計 |
| --- | --- | --: | --: | --: |
| 2026/09 | 鈴木 | 3 | 12 | 558,000 |
| 2026/09 | 佐藤 | 3 | 16 | 450,000 |
| 2026/09 | 高橋 | 2 | 5 | 182,000 |
| 2026/09 | 田中 | 2 | 7 | 100,000 |
| 2026/10 | 高橋 | 3 | 14 | 765,000 |
| … | | | | |

月の古い順に並び、同じ月の中では売上の多い順に並びます。G1 セルには最終更新日時を書き込みます。

## 使用技術

| 分類 | 内容 |
| --- | --- |
| 言語 | TypeScript 7.0（tsc で ES2019 の JavaScript に変換） |
| 実行環境 | Google Apps Script（V8 ランタイム、スプレッドシートに紐づいたスクリプト） |
| データ取得 | BigQuery（Apps Script の高度なサービス BigQuery API v2） |
| デプロイ | clasp 3.4 |

## 設計で工夫した点

- **失敗してもシートを壊さない**：取得・検証・集計がすべて成功してから、シートを書き換えます。結果が0件のときや、日付・担当者・数量・金額が欠けた行があるときは、行番号付きのエラーで止まり、シートは前回のまま残ります。
- **権限を最小限にする**：`appsscript.json` の `oauthScopes` で、次の3つだけを求めます。
  - `spreadsheets.currentonly`：紐づいたスプレッドシートだけを読み書きする
  - `bigquery.readonly`：BigQuery でクエリを実行する（読み取りのみ）
  - `script.scriptapp`：トリガーを作る
- **設定値をコードに書かない**：Google Cloud のプロジェクトIDは、スクリプト プロパティに保存します。
- **数式インジェクションを防ぐ**：`=` `+` `-` `@` で始まる文字列は、先頭に `'` を付けて文字として書き込みます。
- **想定外の課金を防ぐ**：`maximumBytesBilled` を指定し、処理量が1GBを超えるクエリは、料金が発生する前に失敗させます。
- **日付のずれを防ぐ**：スプレッドシートとスクリプトのタイムゾーンがそろっているかを、実行時に確かめます。BigQuery の DATE 型は、Asia/Tokyo の0時として扱います。
- **ログに個人情報を残さない**：成功したときはログを出しません。エラーメッセージに含めるのは注文番号だけです。

## フォルダ構成

```
├── sample-data/
│   └── sales.csv        # BigQuery に読み込むサンプルデータ（架空の30件）
├── src/
│   ├── config.ts        # テーブル名・シート名などの設定値
│   ├── sheet.ts         # 紐づいたスプレッドシートの取得とタイムゾーンの確認
│   ├── bigquery.ts      # BigQuery でのクエリ実行と、シートに書ける形への変換
│   ├── sales.ts         # データの検証と、月別・担当者別の集計
│   └── main.ts          # GAS から実行する関数
├── dist/
│   ├── appsscript.json  # GAS の設定ファイル（マニフェスト）
│   └── *.js             # tsc の出力（Git の管理対象外）
├── setup-guide.txt      # 画面操作を含む詳しいセットアップ手順書
├── tsconfig.json
└── package.json
```

## セットアップ

画面操作を含む詳しい手順は、[setup-guide.txt](setup-guide.txt) にまとめています。ここでは流れだけを示します。

### 前提

- Node.js 22 以上
- Googleアカウント（BigQuery、clasp、GAS の実行は、すべて同じアカウントで行います）
- [Apps Script API](https://script.google.com/home/usersettings) がオンになっていること

### 手順

1. Google Cloud でプロジェクトを作り、BigQuery API を有効にします。
2. BigQuery にデータセット `sales_demo` を作り、`sample-data/sales.csv` からテーブル `sales` を作ります（スキーマは手順書のステップ1-8）。
3. 依存パッケージを入れ、clasp にログインします。

   ```bash
   npm install
   npx clasp login
   ```

4. 空のスプレッドシートを作り、そのスプレッドシートに紐づいた GAS プロジェクトを作ります。

   ```bash
   npx clasp create-script --parentId "スプレッドシートID" --title "gas-bigquery-sales-summary" --rootDir dist
   ```

   このコマンドは `dist/appsscript.json` を初期の内容で上書きし、`dist/Code.js` を作ります。次のコマンドで元に戻します。

   ```bash
   git checkout -- dist/appsscript.json
   rm -f dist/Code.js
   ```

5. ビルドしてアップロードし、GAS のエディタを開きます。

   ```bash
   npm run push
   npm run open
   ```

6. GAS のエディタの「プロジェクトの設定」→「スクリプト プロパティ」に、次を追加します。

   | プロパティ | 値 |
   | --- | --- |
   | `GCP_PROJECT_ID` | Google Cloud のプロジェクトID（プロジェクト名ではありません） |

## 使い方

GAS のエディタで `main.gs` を開き、関数を選んで実行します。初回は権限の承認を求められます。

| 関数 | 内容 |
| --- | --- |
| `importAndSummarize` | BigQuery から「売上」シートに取り込み、続けて「集計」シートを作ります |
| `createDailyTrigger` | `importAndSummarize` を毎日9時台に実行するトリガーを作ります（何度実行しても1つだけになります） |

コードを直すときは、`src` の `.ts` ファイルを編集してから `npm run push` を実行します。GAS のエディタで直接書き換えた内容は、次の push で上書きされます。

### npm スクリプト

| コマンド | 内容 |
| --- | --- |
| `npm run build` | tsc で型チェックし、`dist` に JavaScript を出力します |
| `npm run push` | build のあと、clasp で GAS にアップロードします |
| `npm run open` | GAS のエディタをブラウザで開きます |

## 制限事項

- 取得結果は1ページ分（最大約10MB）までです。超える場合や、クエリが30秒以内に終わらない場合は、エラーで止まります。
- 「売上」シートと「集計」シートは、実行のたびに丸ごと書き直します。手で入力した内容は消えます。
- トリガーは作った人の権限で動きます。スプレッドシートの編集者はコードを書き換えられるので、データを見るだけの人には「閲覧者」で共有してください。
- BigQuery サンドボックス（課金なし）では、テーブルが60日で削除されます。

## ライセンス

[MIT License](LICENSE)
