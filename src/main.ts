// ① BigQuery から取得して集計し、「売上」シートと「集計」シートを書き直す
function importAndSummarize(): void {
  const ss = getSpreadsheet_();
  // 取得・検証・集計がすべて成功してからシートを書き換える（途中で失敗しても、シートは前回のまま残る）
  const rows = fetchSalesFromBigQuery_();
  if (rows.length === 0) {
    throw new Error("BigQuery の結果が0件でした（シートは更新していません）");
  }
  const summary = summarizeByMonthAndStaff_(rows);
  writeSales_(ss, rows);
  writeSummary_(ss, summary);
}

// 「売上」シートを丸ごと書き直す
function writeSales_(ss: GoogleAppsScript.Spreadsheet.Spreadsheet, rows: unknown[][]): void {
  const data = [SALES_HEADER, ...rows];
  const sheet = ss.getSheetByName(SALES_SHEET) ?? ss.insertSheet(SALES_SHEET);
  sheet.clear();
  sheet.getRange(1, 1, data.length, SALES_HEADER.length).setValues(data);
  sheet.getRange(2, 2, rows.length, 1).setNumberFormat("yyyy/mm/dd");
  sheet.getRange(2, 6, rows.length, 3).setNumberFormat("#,##0"); // 数量・単価・金額
}

// 「集計」シートを丸ごと書き直す
function writeSummary_(ss: GoogleAppsScript.Spreadsheet.Spreadsheet, summary: SummaryRow[]): void {
  const table = [["月", "担当者", "件数", "数量合計", "売上合計"], ...summary];
  const out = ss.getSheetByName(SUMMARY_SHEET) ?? ss.insertSheet(SUMMARY_SHEET);
  out.clear();
  // 月（"2026/09"）が日付に自動変換されないよう、先に書式を文字にしておく
  out.getRange(2, 1, summary.length, 1).setNumberFormat("@");
  out.getRange(1, 1, table.length, 5).setValues(table);
  out.getRange(2, 4, summary.length, 2).setNumberFormat("#,##0");
  out.getRange("G1").setValue(`最終更新：${Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy/MM/dd HH:mm")}`);
}

// ②（任意）毎日9時台に importAndSummarize を自動で実行する
function createDailyTrigger(): void {
  // 何度実行しても1つだけになるよう、既存のトリガーを消してから作る
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === "importAndSummarize")
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("importAndSummarize").timeBased().everyDays(1).atHour(9).create();
}
