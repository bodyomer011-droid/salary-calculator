/**
 * Aln Nmer Payroll — Google Apps Script Backend (Code.gs)
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 */

const SPREADSHEET_ID = '1543xH4r2AhQFIQto4FPRU8nMZ8nbgb2Jg-hUIm3JGbE';
const USERS_SHEET_NAME = 'Users';

function getTargetSpreadsheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function doGet(e) {
  if (e.parameter && e.parameter.action === 'login') {
    return handleLogin(e.parameter.username, e.parameter.password);
  }
  if (e.parameter && e.parameter.action === 'import') {
    return handleImport(e.parameter.username, e.parameter.month);
  }
  return jsonOutput({ status: 'ok', service: 'Aln Nmer Payroll API' });
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'exportExcel') {
      return handleExportExcel(data);
    }
    return handleSave(data);
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleLogin(username, password) {
  try {
    const ss = getTargetSpreadsheet();
    const sheet = ss.getSheetByName(USERS_SHEET_NAME);
    if (!sheet) return jsonOutput({ status: 'error', message: 'Users sheet not found' });

    const values = sheet.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim().toLowerCase() === String(username).trim().toLowerCase()) {
        if (String(values[i][1]).trim() === String(password).trim()) {
          return jsonOutput({ status: 'success', username: values[i][0] });
        }
        return jsonOutput({ status: 'error', message: 'كلمة المرور غير صحيحة' });
      }
    }
    return jsonOutput({ status: 'error', message: 'المستخدم غير مسجل' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleImport(username, month) {
  try {
    const sheet = getOrCreateUserSheet(username);
    const rowIndex = findRowIndexByMonth(sheet, month);

    if (rowIndex === -1) {
      return jsonOutput({ status: 'empty', message: 'No saved data for this month' });
    }

    const row = sheet.getRange(rowIndex, 1, 1, 6).getValues()[0];
    const daysData = row[5] ? JSON.parse(row[5]) : {};

    return jsonOutput({
      status: 'success',
      data: {
        baseSalary: row[1],
        config: { workDays: row[2], workHours: row[3], bonus: row[4] },
        daysData: daysData,
      },
    });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleSave(data) {
  try {
    const username = data.username;
    if (!username) return jsonOutput({ status: 'error', message: 'Username required' });

    const sheet = getOrCreateUserSheet(username);
    const month = data.month;
    const rowIndex = findRowIndexByMonth(sheet, month);
    const config = data.config || {};

    const rowValues = [
      "'" + month,
      data.baseSalary || 0,
      config.workDays || 26,
      config.workHours || 8,
      config.bonus || 0,
      JSON.stringify(data.daysData || {}),
    ];

    if (rowIndex === -1) {
      sheet.appendRow(rowValues);
    } else {
      sheet.getRange(rowIndex, 1, 1, 6).setValues([rowValues]);
    }

    return jsonOutput({ status: 'success' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleExportExcel(data) {
  try {
    const sheet = getOrCreateUserSheet(data.username);
    sheet.getRange('H1:P100').clearContents();

    let row = 1;
    sheet.getRange(row, 8).setValue('Payroll Report — ' + data.month).setFontWeight('bold').setFontSize(12);
    row += 2;

    const summaryRows = data.summaryRows || [];
    if (summaryRows.length > 0) {
      sheet.getRange(row, 8).setValue('Summary').setFontWeight('bold');
      row += 1;
      for (let i = 0; i < summaryRows.length; i++) {
        sheet.getRange(row, 8, 1, summaryRows[i].length).setValues([summaryRows[i]]);
        row += 1;
      }
      row += 1;
    }

    const dailyRows = data.dailyRows || [];
    if (dailyRows.length > 0) {
      sheet.getRange(row, 8).setValue('Daily Log').setFontWeight('bold');
      row += 1;
      for (let i = 0; i < dailyRows.length; i++) {
        sheet.getRange(row, 8, 1, dailyRows[i].length).setValues([dailyRows[i]]);
        row += 1;
      }
    }

    return jsonOutput({ status: 'success' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function getOrCreateUserSheet(username) {
  const ss = getTargetSpreadsheet();
  const targetSheetName = 'Data-' + username.trim();
  let sheet = ss.getSheetByName(targetSheetName);

  if (!sheet) {
    sheet = ss.insertSheet(targetSheetName);
    sheet.appendRow(['month', 'baseSalary', 'workDays', 'workHours', 'bonus', 'daysDataJSON']);
    sheet.getRange('A1:F1').setFontWeight('bold');
    sheet.getRange('A:A').setNumberFormat('@');
  }
  return sheet;
}

function findRowIndexByMonth(sheet, month) {
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    const cellValue = values[i][0];
    let cellMonthStr = '';

    if (cellValue instanceof Date) {
      const y = cellValue.getFullYear();
      const m = ('0' + (cellValue.getMonth() + 1)).slice(-2);
      cellMonthStr = y + '-' + m;
    } else {
      cellMonthStr = String(cellValue).trim().replace("'", '');
    }

    if (cellMonthStr === String(month).trim()) return i + 1;
  }
  return -1;
}

function jsonOutput(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
