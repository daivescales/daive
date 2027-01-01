// DAIVE DEVELOPMENT: puts every application into this Google Sheet.
// In the sheet: Extensions > Apps Script > delete what's there > paste all of this.
// Put the secret from Supabase between the quotes below, save, then Deploy (steps in README.md).

const SECRET = 'PASTE_THE_SECRET_HERE';

const TAB = 'Applications';
const MAKES = { '0': 'Nothing yet', 'under-1k': 'Under $1,000', '1k-5k': '$1,000 to $5,000', '5k-20k': '$5,000 to $20,000', '20k-plus': '$20,000 or more' };
const WANTS = { 'under-5k': 'Up to $5,000', '5k-10k': '$5,000 to $10,000', '10k-50k': '$10,000 to $50,000', '50k-plus': '$50,000 or more' };

// Heading in the sheet, what goes under it, and how wide it is.
// You can move these columns, and add your own next to them. Just don't rename them.
const COLUMNS = [
  ['ID', a => a.id, 80],
  ['Applied', a => new Date(a.created_at), 150],
  ['Status', a => a.status, 90],
  ['First name', a => a.first_name || a.name, 120],
  ['Last name', a => a.last_name, 120],
  ['Email', a => a.email, 220],
  ['Social media', a => a.handles || a.link, 240],
  ['Makes a month', a => MAKES[a.income], 150],
  ['Wants a month', a => WANTS[a.goal], 150],
  ['Why us', a => a.why || a.message, 340],
  ['What they want', a => a.outcome, 340],
];

function doPost(e) {
  let data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return reply('not understood'); }
  if (SECRET.length < 32 || data.secret !== SECRET) return reply('wrong secret');
  const lock = LockService.getScriptLock();
  lock.waitLock(25000); // two applications at the same moment take turns
  try {
    const sheet = getTab();
    (data.removed || []).forEach(id => { const row = findRow(sheet, id); if (row) sheet.deleteRow(row); });
    (data.rows || []).forEach(a => save(sheet, a));
    SpreadsheetApp.flush();
    return reply('ok');
  } finally { lock.releaseLock(); }
}

function reply(text) { return ContentService.createTextOutput(text); }
function headings(sheet) { return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]; }

function getTab() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(TAB);
  if (sheet && sheet.getLastRow() > 0) return sheet;
  if (!sheet) sheet = book.insertSheet(TAB, 0);
  sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS.map(c => c[0])]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#ea1019');
  COLUMNS.forEach((c, i) => sheet.setColumnWidth(i + 1, c[2]));
  sheet.setFrozenRows(1);
  sheet.hideColumns(1); // the ID is only there so the script can find each row
  return sheet;
}

function findRow(sheet, id) {
  const last = sheet.getLastRow(), col = headings(sheet).indexOf('ID') + 1;
  if (!col) throw new Error('The ID column is missing');
  if (last < 2) return 0;
  const at = sheet.getRange(2, col, last - 1, 1).getValues().findIndex(r => r[0] === id);
  return at < 0 ? 0 : at + 2;
}

function save(sheet, a) {
  const heads = headings(sheet), found = findRow(sheet, a.id), row = found || sheet.getLastRow() + 1;
  const now = found ? sheet.getRange(row, 1, 1, heads.length).getValues()[0] : [];
  COLUMNS.forEach(([name, get]) => {
    const col = heads.indexOf(name); if (col < 0) return;
    const v = get(a) || '', old = now[col];
    if (v instanceof Date) { if (!(old instanceof Date) || old.getTime() !== v.getTime()) sheet.getRange(row, col + 1).setValue(v).setNumberFormat('d mmm yyyy, h:mm am/pm'); }
    // the ' keeps what people type as plain text, so nobody can slip a formula into your sheet
    else if (String(old === undefined ? '' : old) !== v) sheet.getRange(row, col + 1).setValue(v === '' ? '' : "'" + v);
  });
}
