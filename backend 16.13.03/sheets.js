const { google } = require('googleapis');
require('dotenv').config();

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

// Column layouts for each tab. Order matters - it matches the header row
// that setupSheet() writes, and the order values are read/written in.
const SCHEMAS = {
  Clients: ['ID', 'Name', 'Phone', 'Email', 'Address', 'Notes', 'CreatedAt'],
  Drivers: ['ID', 'Name', 'Phone', 'License', 'PayType', 'BaseAmount', 'Notes', 'CreatedAt'],
  Trips: [
    'ID', 'Date', 'ClientID', 'ClientName', 'DriverID', 'DriverName',
    'CarLabel', 'StartKM', 'EndKM', 'KMRun', 'Income', 'FuelCost',
    'DriverExpense', 'OtherExpense', 'TotalExpense', 'Profit', 'MarginPct',
    'Notes', 'CreatedAt'
  ],
  Expenses: ['ID', 'Date', 'Category', 'Description', 'Amount', 'CreatedAt']
};

let sheetsClient = null;

async function getSheetsClient() {
  if (sheetsClient) return sheetsClient;
  const auth = new google.auth.GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });
  const client = await auth.getClient();
  sheetsClient = google.sheets({ version: 'v4', auth: client });
  return sheetsClient;
}

// Creates any missing tabs and writes header rows. Safe to call every startup.
async function ensureSheetsExist() {
  const sheets = await getSheetsClient();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const existingTitles = meta.data.sheets.map(s => s.properties.title);

  const missing = Object.keys(SCHEMAS).filter(name => !existingTitles.includes(name));
  if (missing.length) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: missing.map(title => ({ addSheet: { properties: { title } } }))
      }
    });
  }

  for (const [tabName, headers] of Object.entries(SCHEMAS)) {
    const existing = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${tabName}!A1:Z1`
    });
    if (!existing.data.values || existing.data.values.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `${tabName}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [headers] }
      });
    }
  }
}

function rowToObject(tabName, row) {
  const headers = SCHEMAS[tabName];
  const obj = {};
  headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? row[i] : ''; });
  return obj;
}

function objectToRow(tabName, obj) {
  return SCHEMAS[tabName].map(h => (obj[h] !== undefined ? obj[h] : ''));
}

async function getAllRows(tabName) {
  const sheets = await getSheetsClient();
  const headers = SCHEMAS[tabName];
  const lastCol = String.fromCharCode(65 + headers.length - 1);
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${tabName}!A2:${lastCol}100000`
  });
  const rows = res.data.values || [];
  return rows
    .map((row, idx) => ({ _rowNumber: idx + 2, ...rowToObject(tabName, row) }))
    .filter(r => r.ID); // skip blank trailing rows
}

async function appendRow(tabName, obj) {
  const sheets = await getSheetsClient();
  const row = objectToRow(tabName, obj);
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${tabName}!A1`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] }
  });
}

async function updateRow(tabName, rowNumber, obj) {
  const sheets = await getSheetsClient();
  const headers = SCHEMAS[tabName];
  const lastCol = String.fromCharCode(65 + headers.length - 1);
  const row = objectToRow(tabName, obj);
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${tabName}!A${rowNumber}:${lastCol}${rowNumber}`,
    valueInputOption: 'RAW',
    requestBody: { values: [row] }
  });
}

async function deleteRow(tabName, rowNumber) {
  const sheets = await getSheetsClient();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const sheet = meta.data.sheets.find(s => s.properties.title === tabName);
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [{
        deleteDimension: {
          range: {
            sheetId: sheet.properties.sheetId,
            dimension: 'ROWS',
            startIndex: rowNumber - 1,
            endIndex: rowNumber
          }
        }
      }]
    }
  });
}

module.exports = {
  SCHEMAS, ensureSheetsExist, getAllRows, appendRow, updateRow, deleteRow
};
