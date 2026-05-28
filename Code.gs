/**
 * MTI Terminology Manager — Google Apps Script Backend
 *
 * Setup:
 *   1. Create a Google Sheet with a sheet named "Terms"
 *   2. Row 1 must be the header row (see HEADERS below)
 *   3. Extensions > Apps Script > paste this file
 *   4. Set SHEET_ID to your sheet's ID (from the URL)
 *   5. Deploy > New deployment > Web app > Execute as: Me > Access: Anyone
 *   6. Copy the Web App URL and paste it into the MTI Terminology Manager settings
 */

const SHEET_ID = 'YOUR_SHEET_ID_HERE';
const SHEET_NAME = 'Terms';

const HEADERS = [
  'id',
  'termA', 'termB',
  'posA', 'posB',
  'definitionA', 'definitionB',
  'contextA', 'contextB',
  'notesA', 'notesB',
  'sourceA', 'sourceB',
  'altTermsA', 'altTermsB',
  'domain', 'subdomain',
  'register',
  'status',
  'collocations',
  'dateAdded',
  'lastReviewedDate'
];

function getSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
  }
  return sheet;
}

function doGet(e) {
  const output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);
  try {
    const sheet = getSheet_();
    const data = sheet.getDataRange().getValues();
    if (data.length < 1) {
      return output.setContent(JSON.stringify({ status: 'ok', data: [] }));
    }
    const entries = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row[0]) continue;
      const entry = {};
      HEADERS.forEach((h, idx) => {
        entry[h] = (row[idx] !== undefined && row[idx] !== null) ? String(row[idx]) : '';
      });
      entries.push(entry);
    }
    output.setContent(JSON.stringify({ status: 'ok', data: entries }));
  } catch (err) {
    output.setContent(JSON.stringify({ status: 'error', message: err.toString() }));
  }
  return output;
}

function doPost(e) {
  const output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);
  try {
    const params = e.parameter;
    const action = params.action;
    const data = params.data ? JSON.parse(params.data) : null;
    let result;
    switch (action) {
      case 'add':        result = addEntry_(data); break;
      case 'update':     result = updateEntry_(data); break;
      case 'delete':     result = deleteEntry_(data.id); break;
      case 'clear':      result = clearAll_(); break;
      case 'import':     result = importAll_(data); break;
      default:           result = { status: 'error', message: 'Unknown action: ' + action };
    }
    output.setContent(JSON.stringify(result));
  } catch (err) {
    output.setContent(JSON.stringify({ status: 'error', message: err.toString() }));
  }
  return output;
}

function findRowById_(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return -1;
}

function entryToRow_(entry) {
  return HEADERS.map(h => {
    const val = entry[h];
    return (val !== undefined && val !== null) ? String(val) : '';
  });
}

function addEntry_(entry) {
  const sheet = getSheet_();
  sheet.appendRow(entryToRow_(entry));
  return { status: 'ok', id: entry.id };
}

function updateEntry_(entry) {
  const sheet = getSheet_();
  const rowNum = findRowById_(sheet, entry.id);
  if (rowNum === -1) {
    sheet.appendRow(entryToRow_(entry));
    return { status: 'ok', id: entry.id, action: 'appended' };
  }
  const row = entryToRow_(entry);
  sheet.getRange(rowNum, 1, 1, row.length).setValues([row]);
  return { status: 'ok', id: entry.id, action: 'updated' };
}

function deleteEntry_(id) {
  const sheet = getSheet_();
  const rowNum = findRowById_(sheet, id);
  if (rowNum === -1) {
    return { status: 'error', message: 'Entry not found: ' + id };
  }
  sheet.deleteRow(rowNum);
  return { status: 'ok', id: id };
}

function clearAll_() {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.deleteRows(2, lastRow - 1);
  }
  return { status: 'ok' };
}

function importAll_(entries) {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.deleteRows(2, lastRow - 1);
  }
  if (!entries || entries.length === 0) {
    return { status: 'ok', count: 0 };
  }
  const rows = entries.map(entryToRow_);
  const range = sheet.getRange(2, 1, rows.length, HEADERS.length);
  range.setValues(rows);
  return { status: 'ok', count: entries.length };
}
