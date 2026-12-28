/**
 * Aln Nmer Payroll — Google Apps Script Backend (Code.gs)
 *
 * Setup:
 * 1. Paste this entire file into Extensions -> Apps Script in your Google Sheet.
 * 2. Deploy -> Manage deployments -> Edit (pencil) -> New version -> Deploy.
 *    (Execute as: Me | Who has access: Anyone)
 * 3. Admin Role:
 *    - Add a 3rd column "role" in sheet "Users" with value "admin" for admin accounts.
 *    - If column C is empty for all rows, the first user (row 2) is automatically treated as Admin.
 */

const SPREADSHEET_ID = '1543xH4r2AhQFIQto4FPRU8nMZ8nbgb2Jg-hUIm3JGbE';
const USERS_SHEET_NAME = 'Users';
const REQUESTS_SHEET_NAME = 'Requests';
const ADMIN_EMAIL = 'bodyomer011@gmail.com';
const ADMIN_USERNAMES = ['عبد الرحمن عمر', 'عبدالرحمن عمر', 'abdelrahman omar'];

function getTargetSpreadsheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

// ========================= GET =========================
function doGet(e) {
  if (e.parameter && e.parameter.action === 'login') {
    return handleLogin(e.parameter.username, e.parameter.password);
  }
  if (e.parameter && e.parameter.action === 'import') {
    return handleImport(e.parameter.username, e.parameter.month);
  }
  return jsonOutput({ status: 'ok', service: 'Aln Nmer Payroll API' });
}

// ========================= POST =========================
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    if (data.action === 'exportExcel') return handleExportExcel(data);
    if (data.action === 'requestAccess') return handleRequestAccess(data);
    if (data.action === 'adminGetData') return handleAdminGetData(data);
    if (data.action === 'adminApproveRequest') return handleAdminApproveRequest(data);
    if (data.action === 'adminRejectRequest') return handleAdminRejectRequest(data);
    if (data.action === 'adminAddUser') return handleAdminAddUser(data);
    if (data.action === 'adminDeleteUser') return handleAdminDeleteUser(data);

    return handleSave(data);
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

// ========================= AUTH & ADMIN TOKEN =========================
function normalizeName(str) {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function isUserAdmin(values, rowIdx) {
  const roleCell = values[rowIdx] && values[rowIdx][2] ? String(values[rowIdx][2]).trim().toLowerCase() : '';
  if (roleCell === 'admin') return true;

  const userNameNorm = normalizeName(values[rowIdx] && values[rowIdx][0]);
  for (let k = 0; k < ADMIN_USERNAMES.length; k++) {
    if (userNameNorm === normalizeName(ADMIN_USERNAMES[k])) return true;
  }

  // Fallback: if no row in Users has explicit "admin" role, treat Row 2 (index 1) as Admin
  let hasExplicitAdmin = false;
  for (let i = 1; i < values.length; i++) {
    if (values[i][2] && String(values[i][2]).trim().toLowerCase() === 'admin') {
      hasExplicitAdmin = true;
      break;
    }
  }
  return !hasExplicitAdmin && rowIdx === 1;
}

function issueAdminToken(username) {
  const token = Utilities.getUuid();
  const key = 'ADMIN_TOKEN_' + String(username).trim().toLowerCase();
  PropertiesService.getScriptProperties().setProperty(key, token);
  return token;
}

function verifyAdminToken(username, token) {
  if (!username || !token) return false;
  const key = 'ADMIN_TOKEN_' + String(username).trim().toLowerCase();
  const stored = PropertiesService.getScriptProperties().getProperty(key);
  return Boolean(stored && stored === String(token));
}

function handleLogin(username, password) {
  try {
    const ss = getTargetSpreadsheet();
    const sheet = ss.getSheetByName(USERS_SHEET_NAME);
    if (!sheet) return jsonOutput({ status: 'error', message: 'شيت المستخدمين Users غير موجود' });

    const values = sheet.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]).trim().toLowerCase() === String(username).trim().toLowerCase()) {
        if (String(values[i][1]).trim() === String(password).trim()) {
          const matchedUser = String(values[i][0]).trim();
          const admin = isUserAdmin(values, i);
          const result = {
            status: 'success',
            username: matchedUser,
            role: admin ? 'admin' : 'user',
          };
          if (admin) {
            result.token = issueAdminToken(matchedUser);
          }
          return jsonOutput(result);
        }
        return jsonOutput({ status: 'error', message: 'كلمة المرور غير صحيحة' });
      }
    }
    return jsonOutput({ status: 'error', message: 'اسم المستخدم غير مسجل' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

// ========================= ACCESS REQUESTS =========================
function getOrCreateRequestsSheet() {
  const ss = getTargetSpreadsheet();
  let sheet = ss.getSheetByName(REQUESTS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(REQUESTS_SHEET_NAME);
    sheet.appendRow(['id', 'date', 'fullName', 'username', 'phone', 'note', 'status']);
    sheet.getRange('A1:G1').setFontWeight('bold');
  }
  return sheet;
}

function handleRequestAccess(data) {
  try {
    const fullName = String(data.fullName || '').trim();
    const username = String(data.username || '').trim();
    const phone = String(data.phone || '').trim();
    const note = String(data.note || '').trim();

    if (!fullName || !username || !phone) {
      return jsonOutput({ status: 'error', message: 'الرجاء إدخال الاسم واسم المستخدم ورقم الهاتف' });
    }

    const sheet = getOrCreateRequestsSheet();
    const reqId = 'REQ-' + new Date().getTime().toString().slice(-6);
    const nowStr = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');

    sheet.appendRow([reqId, nowStr, fullName, username, "'" + phone, note, 'Pending']);

    // Send email alert to Admin (non-blocking)
    try {
      if (ADMIN_EMAIL) {
        MailApp.sendEmail({
          to: ADMIN_EMAIL,
          subject: 'طلب حساب جديد — Aln Nmer Payroll (' + username + ')',
          body:
            'وصل طلب إنشاء حساب جديد على تطبيق Aln Nmer Payroll:\n\n' +
            'رقم الطلب: ' + reqId + '\n' +
            'الاسم: ' + fullName + '\n' +
            'اسم المستخدم المقترح: ' + username + '\n' +
            'الهاتف / واتساب: ' + phone + '\n' +
            (note ? 'ملاحظة: ' + note + '\n' : '') +
            'التاريخ: ' + nowStr + '\n\n' +
            'يمكنك مراجعة الطلب والموافقة عليه مباشرة من لوحة Admin داخل التطبيق.',
        });
      }
    } catch (mailErr) {
      // Request is still saved in Requests sheet even if email quota/permission fails
    }

    return jsonOutput({ status: 'success', id: reqId });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

// ========================= ADMIN DASHBOARD API =========================
function handleAdminGetData(data) {
  if (!verifyAdminToken(data.adminUser, data.token)) {
    return jsonOutput({ status: 'error', message: 'Unauthorized admin session' });
  }

  try {
    const ss = getTargetSpreadsheet();

    // Load Requests
    const reqSheet = getOrCreateRequestsSheet();
    const reqValues = reqSheet.getDataRange().getValues();
    const requests = [];
    for (let i = 1; i < reqValues.length; i++) {
      if (!reqValues[i][0]) continue;
      requests.push({
        id: String(reqValues[i][0]),
        date: String(reqValues[i][1] || ''),
        fullName: String(reqValues[i][2] || ''),
        username: String(reqValues[i][3] || ''),
        phone: String(reqValues[i][4] || '').replace(/^'/, ''),
        note: String(reqValues[i][5] || ''),
        status: String(reqValues[i][6] || 'Pending'),
      });
    }
    requests.reverse();

    // Load Users
    const usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
    const users = [];
    if (usersSheet) {
      const userValues = usersSheet.getDataRange().getValues();
      for (let i = 1; i < userValues.length; i++) {
        if (!userValues[i][0]) continue;
        users.push({
          username: String(userValues[i][0]).trim(),
          role: isUserAdmin(userValues, i) ? 'admin' : 'user',
        });
      }
    }

    return jsonOutput({ status: 'success', requests: requests, users: users });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleAdminApproveRequest(data) {
  if (!verifyAdminToken(data.adminUser, data.token)) {
    return jsonOutput({ status: 'error', message: 'Unauthorized admin session' });
  }

  try {
    const requestId = String(data.requestId || '').trim();
    const username = String(data.username || '').trim();
    const password = String(data.password || '').trim();
    const role = String(data.role || 'user').trim().toLowerCase() === 'admin' ? 'admin' : 'user';

    if (!username || !password) {
      return jsonOutput({ status: 'error', message: 'اسم المستخدم وكلمة المرور مطلوبان' });
    }

    const ss = getTargetSpreadsheet();
    const usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
    if (!usersSheet) return jsonOutput({ status: 'error', message: 'شيت Users غير موجود' });

    const userValues = usersSheet.getDataRange().getValues();
    for (let i = 1; i < userValues.length; i++) {
      if (String(userValues[i][0]).trim().toLowerCase() === username.toLowerCase()) {
        return jsonOutput({ status: 'error', message: 'اسم المستخدم موجود بالفعل في Users' });
      }
    }

    usersSheet.appendRow([username, "'" + password, role]);

    // Update status in Requests sheet
    const reqSheet = getOrCreateRequestsSheet();
    const reqValues = reqSheet.getDataRange().getValues();
    for (let i = 1; i < reqValues.length; i++) {
      if (String(reqValues[i][0]).trim() === requestId) {
        reqSheet.getRange(i + 1, 7).setValue('Approved');
        break;
      }
    }

    return jsonOutput({ status: 'success' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleAdminRejectRequest(data) {
  if (!verifyAdminToken(data.adminUser, data.token)) {
    return jsonOutput({ status: 'error', message: 'Unauthorized admin session' });
  }

  try {
    const requestId = String(data.requestId || '').trim();
    const reqSheet = getOrCreateRequestsSheet();
    const reqValues = reqSheet.getDataRange().getValues();
    for (let i = 1; i < reqValues.length; i++) {
      if (String(reqValues[i][0]).trim() === requestId) {
        reqSheet.getRange(i + 1, 7).setValue('Rejected');
        return jsonOutput({ status: 'success' });
      }
    }
    return jsonOutput({ status: 'error', message: 'الطلب غير موجود' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleAdminAddUser(data) {
  if (!verifyAdminToken(data.adminUser, data.token)) {
    return jsonOutput({ status: 'error', message: 'Unauthorized admin session' });
  }

  try {
    const username = String(data.username || '').trim();
    const password = String(data.password || '').trim();
    const role = String(data.role || 'user').trim().toLowerCase() === 'admin' ? 'admin' : 'user';

    if (!username || !password) {
      return jsonOutput({ status: 'error', message: 'أدخل اسم المستخدم وكلمة المرور' });
    }

    const ss = getTargetSpreadsheet();
    const usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
    if (!usersSheet) return jsonOutput({ status: 'error', message: 'شيت Users غير موجود' });

    const userValues = usersSheet.getDataRange().getValues();
    for (let i = 1; i < userValues.length; i++) {
      if (String(userValues[i][0]).trim().toLowerCase() === username.toLowerCase()) {
        return jsonOutput({ status: 'error', message: 'المستخدم مسجل بالفعل' });
      }
    }

    usersSheet.appendRow([username, "'" + password, role]);
    return jsonOutput({ status: 'success' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

function handleAdminDeleteUser(data) {
  if (!verifyAdminToken(data.adminUser, data.token)) {
    return jsonOutput({ status: 'error', message: 'Unauthorized admin session' });
  }

  try {
    const targetUser = String(data.username || '').trim();
    if (!targetUser) return jsonOutput({ status: 'error', message: 'Username required' });
    if (targetUser.toLowerCase() === String(data.adminUser).trim().toLowerCase()) {
      return jsonOutput({ status: 'error', message: 'لا يمكن حذف حسابك الحالي' });
    }

    const ss = getTargetSpreadsheet();
    const usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
    if (!usersSheet) return jsonOutput({ status: 'error', message: 'شيت Users غير موجود' });

    const userValues = usersSheet.getDataRange().getValues();
    for (let i = 1; i < userValues.length; i++) {
      if (String(userValues[i][0]).trim().toLowerCase() === targetUser.toLowerCase()) {
        usersSheet.deleteRow(i + 1);
        return jsonOutput({ status: 'success' });
      }
    }
    return jsonOutput({ status: 'error', message: 'المستخدم غير موجود' });
  } catch (err) {
    return jsonOutput({ status: 'error', message: err.toString() });
  }
}

// ========================= USER DATA IMPORT / SAVE / EXPORT =========================
function handleImport(username, month) {
  try {
    const sheet = getOrCreateUserSheet(username);
    const rowIndex = findRowIndexByMonth(sheet, month);

    if (rowIndex === -1) {
      return jsonOutput({ status: 'empty', message: 'لا توجد بيانات محفوظة لهذا الشهر' });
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
    if (!username) return jsonOutput({ status: 'error', message: 'اسم المستخدم مفقود' });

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
