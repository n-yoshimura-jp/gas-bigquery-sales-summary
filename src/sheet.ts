// このスクリプトが紐づいているスプレッドシートを返す
function getSpreadsheet_(): GoogleAppsScript.Spreadsheet.Spreadsheet {
  // スプレッドシートに紐づいていないスクリプトでは null が返る（型定義には null がないので、型を広げて確かめる）
  const ss: GoogleAppsScript.Spreadsheet.Spreadsheet | null = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error("このスクリプトはスプレッドシートに紐づいていません（ステップ2-3を確認）");
  }
  // 日付が1日ずれないよう、スプレッドシートとスクリプト（appsscript.json）のタイムゾーンがそろっているか確かめる
  const tz = Session.getScriptTimeZone();
  if (ss.getSpreadsheetTimeZone() !== tz) {
    throw new Error(`スプレッドシートのタイムゾーンを ${tz} にしてください（スプレッドシートの「ファイル」→「設定」）`);
  }
  return ss;
}
