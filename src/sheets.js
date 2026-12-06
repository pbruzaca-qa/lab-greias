const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const { ROOT_DIR } = require('./config');

function getSheetTabName() {
  return (process.env.GOOGLE_SHEETS_TAB_NAME || '').trim() || 'Lab-Greias';
}

function buildSheetRange(tabName = getSheetTabName()) {
  const escaped = String(tabName).replace(/'/g, "''");
  return `'${escaped}'!A:O`;
}

async function saveToSheets(testReport) {
  try {
    const credentialsPath = path.join(ROOT_DIR, 'credentials.json');
    if (!fs.existsSync(credentialsPath)) {
      console.error('❌ [Sheets] Missing credentials.json in project root.');
      return;
    }

    const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
    if (!spreadsheetId) {
      console.error('❌ [Sheets] GOOGLE_SHEETS_SPREADSHEET_ID not found in .env.');
      return;
    }

    const tabName = getSheetTabName();
    const range = buildSheetRange(tabName);

    const auth = new google.auth.GoogleAuth({
      keyFile: credentialsPath,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });

    const values = [
      [
        testReport.timestamp,
        testReport.sprintId,
        testReport.feature,
        testReport.bugTriggered ? 'Yes' : 'No',
        testReport.bugType,
        testReport.httpStatus,
        testReport.message,
        testReport.runId,
        testReport.scenarioId,
        testReport.executionMode,
        testReport.status,
        testReport.defectType,
        testReport.severity,
        testReport.oracleResult,
        testReport.evidenceLink,
      ],
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range,
      valueInputOption: 'USER_ENTERED',
      resource: { values },
    });

    console.log(`📊 [Sheets] Run ${testReport.runId} saved to "${tabName}" (${range})!`);
  } catch (error) {
    console.error('❌ [Sheets] Failed to save execution data:', error.message);
  }
}

module.exports = {
  buildSheetRange,
  getSheetTabName,
  saveToSheets,
};