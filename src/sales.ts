type SummaryRow = [month: string, staff: string, count: number, quantity: number, total: number];

// BigQuery から取得した売上データを月別・担当者別に集計する（おかしい行があればエラーで止める）
// 並び順：月の古い順、同じ月の中では売上の多い順
// 列の並び：注文番号 | 日付 | 担当者 | 顧客 | 商品 | 数量 | 単価 | 金額
function summarizeByMonthAndStaff_(rows: unknown[][]): SummaryRow[] {
  const totals = new Map<string, SummaryRow>();

  rows.forEach((row, i) => {
    const date = row[1];
    const staff = row[2];
    const quantity = row[5];
    const amount = row[7];
    // 間違ったデータを飛ばすと合計がずれるので、行番号を出して止める
    if (
      !(date instanceof Date) || isNaN(date.getTime()) ||
      typeof staff !== "string" || staff === "" ||
      typeof quantity !== "number" || !Number.isFinite(quantity) ||
      typeof amount !== "number" || !Number.isFinite(amount)
    ) {
      throw new Error(`売上データの${i + 1}行目（注文番号：${String(row[0])}）が正しくありません（日付・担当者・数量・金額を確認）`);
    }
    // 月はスクリプトのタイムゾーン（appsscript.json の Asia/Tokyo）で判定される
    const month = `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, "0")}`;
    const key = `${month}\t${staff}`;
    const t = totals.get(key) ?? [month, staff, 0, 0, 0];
    t[2] += 1;
    t[3] += quantity;
    t[4] += amount;
    totals.set(key, t);
  });

  return Array.from(totals.values()).sort((a, b) => a[0].localeCompare(b[0]) || b[4] - a[4]);
}
