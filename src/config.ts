// Google Cloud のプロジェクトIDはコードに書かず、スクリプト プロパティに保存する。これはそのキー
const GCP_PROJECT_KEY = "GCP_PROJECT_ID";

// 読み込む BigQuery のテーブル（データセット名.テーブル名）
const BQ_TABLE = "sales_demo.sales";

const SALES_SHEET = "売上";
const SUMMARY_SHEET = "集計";

// 「売上」シートの見出し（BigQuery の SELECT と同じ並び）
const SALES_HEADER = ["注文番号", "日付", "担当者", "顧客", "商品", "数量", "単価", "金額"];
