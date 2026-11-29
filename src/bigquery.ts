// BigQuery から売上データを取得し、「売上」シートに書ける形で返す
// 列の並び：注文番号 | 日付 | 担当者 | 顧客 | 商品 | 数量 | 単価 | 金額
function fetchSalesFromBigQuery_(): unknown[][] {
  // サービスが無効だと BigQuery という名前自体がないので、typeof で確かめる
  if (typeof BigQuery === "undefined") {
    throw new Error("BigQuery サービスが有効になっていません（appsscript.json を確認）");
  }
  const projectId = PropertiesService.getScriptProperties().getProperty(GCP_PROJECT_KEY);
  if (!projectId) {
    throw new Error(`スクリプト プロパティ ${GCP_PROJECT_KEY} がありません`);
  }

  const res = BigQuery.Jobs.query(
    {
      query: `SELECT order_id, sale_date, staff, customer, product, quantity, unit_price, amount
              FROM \`${BQ_TABLE}\`
              ORDER BY sale_date, order_id`,
      useLegacySql: false,
      timeoutMs: 30000,
      // 処理量が1GBを超えるクエリは、料金がかかる前に失敗させる（大きなテーブルに変えたときの高額請求を防ぐ）
      maximumBytesBilled: "1000000000",
    },
    projectId,
  );
  if (!res.jobComplete) {
    throw new Error("BigQuery のクエリが30秒以内に終わりませんでした");
  }
  // shortcut: 最初の1ページ分（最大約10MB）だけ取得する。超える場合は pageToken で続きを取得する
  if (res.pageToken) {
    throw new Error("結果が1ページに収まりません。SQL で件数を絞ってください");
  }

  return (res.rows ?? []).map((r) => toSheetRow_((r.f ?? []).map((c) => c.v)));
}

// BigQuery の値はすべて文字列（NULL は null）で返るので、日付と数値を変換する
function toSheetRow_(values: unknown[]): unknown[] {
  const [orderId, date, staff, customer, product, quantity, unitPrice, amount] = values;
  return [
    asText_(orderId),
    // 時刻を付けると、スクリプトのタイムゾーン（Asia/Tokyo）の0時になる（日付だけだとUTCの0時＝日本時間の9時になる）
    date == null ? "" : new Date(`${date}T00:00:00`),
    asText_(staff),
    asText_(customer),
    asText_(product),
    asNumber_(quantity),
    asNumber_(unitPrice),
    asNumber_(amount),
  ];
}

// NULL は空にしておき、集計のチェックで行番号付きのエラーにする
function asNumber_(value: unknown): number | "" {
  return value == null ? "" : Number(value);
}

// 「=」などで始まる文字はシートで数式として動いてしまうので、先頭に ' を付けて文字として書く
function asText_(value: unknown): string {
  const s = value == null ? "" : String(value);
  return /^[=+\-@]/.test(s) ? `'${s}` : s;
}
