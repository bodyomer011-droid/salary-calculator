import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { DaysData, SalaryConfig, SalarySummary } from '../types/payroll';
import {
  AR_DAYS,
  formatDateKey,
  formatMoneyExact,
  getCycleDateRange,
  getCycleDays,
  getEntryDisplayText,
  getShiftLabel,
  normalizeEntries,
  parseEntry,
} from './payroll';

export function buildSheetsExportRows(
  month: string,
  daysData: DaysData,
  summary: SalarySummary
): { summaryRows: string[][]; dailyRows: string[][] } {
  const dailyRows: string[][] = [['Date', 'Day', 'Entry', 'Shift']];
  const cycleDays = getCycleDays(month);

  cycleDays.forEach((loop) => {
    const key = formatDateKey(loop);
    const entries = normalizeEntries(daysData[key]);
    if (entries.length === 0) {
      dailyRows.push([key, AR_DAYS[loop.getDay()], '-', '-']);
    } else {
      entries.forEach((e) => {
        const { type, shift } = parseEntry(e);
        dailyRows.push([key, AR_DAYS[loop.getDay()], getEntryDisplayText(type), getShiftLabel(shift)]);
      });
    }
  });

  const summaryRows: string[][] = [
    ['Item', 'Value'],
    ['Base Salary', formatMoneyExact(summary.base)],
    ['OT x2', formatMoneyExact(summary.ot2Value)],
    ['OT x1.5', formatMoneyExact(summary.otNightValue)],
    ['Bonus', formatMoneyExact(summary.bonus)],
    ['Allowances / Comp', formatMoneyExact(summary.allowances)],
    ['Deductions', formatMoneyExact(summary.netDeductions)],
    ['Net Salary', formatMoneyExact(summary.grandTotal)],
    ['Extra Days', summary.extraDaysLabel],
    ['Net Days', summary.netDaysLabel],
  ];

  return { summaryRows, dailyRows };
}

export async function generateSalaryPDF(
  username: string,
  month: string,
  config: SalaryConfig,
  daysData: DaysData,
  summary: SalarySummary
): Promise<void> {
  const { start, end } = getCycleDateRange(month);
  const cycleDays = getCycleDays(month);

  const rowsHtml: string[] = [];
  cycleDays.forEach((loop) => {
    const key = formatDateKey(loop);
    const entries = normalizeEntries(daysData[key]);
    if (entries.length > 0) {
      const desc = entries
        .map((e) => {
          const { type, shift } = parseEntry(e);
          return `${getEntryDisplayText(type)} (${getShiftLabel(shift)})`;
        })
        .join(' · ');
      rowsHtml.push(
        `<tr><td style="padding:7px 10px;border:1px solid #e2e8f0;font-family:monospace;">${key}</td><td style="padding:7px 10px;border:1px solid #e2e8f0;">${desc}</td></tr>`
      );
    }
  });

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '820px';
  container.style.background = '#ffffff';
  container.style.color = '#0f172a';
  container.style.padding = '28px';
  container.style.fontFamily = "'Cairo', sans-serif";
  container.dir = 'rtl';

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:14px;margin-bottom:18px;">
      <div>
        <div style="font-size:20px;font-weight:800;color:#0f172a;">Aln Nmer Payroll — كشف مرتب</div>
        <div style="font-size:13px;color:#475569;margin-top:2px;">الموظف: <strong>${username}</strong> · الشهر: <strong>${month}</strong></div>
      </div>
      <div style="text-align:left;font-size:12px;color:#64748b;font-family:monospace;">
        ${formatDateKey(start)} → ${formatDateKey(end)}
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:13px;">
      <tr>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;background:#f8fafc;">Base Salary · الأساسي</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-family:monospace;">${formatMoneyExact(config.base)}</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;background:#f8fafc;">Hourly Rate · الساعة</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-family:monospace;">${summary.hourlyRate.toFixed(2)}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;background:#f8fafc;">OT ×2</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-family:monospace;">${formatMoneyExact(summary.ot2Value)}</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;background:#f8fafc;">OT ×1.5</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-family:monospace;">${formatMoneyExact(summary.otNightValue)}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;background:#f8fafc;">Allowances · البدلات</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-family:monospace;color:#047857;">${formatMoneyExact(summary.allowances)}</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;background:#f8fafc;">Deductions · الخصم</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-family:monospace;color:#be123c;">${formatMoneyExact(summary.netDeductions)}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;background:#f8fafc;">Bonus · المكافأة</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-family:monospace;">${formatMoneyExact(config.bonus)}</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:800;background:#ecfdf5;color:#047857;">Net Salary · الصافي</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:800;font-family:monospace;font-size:15px;background:#ecfdf5;color:#047857;">${formatMoneyExact(summary.grandTotal)} EGP</td>
      </tr>
    </table>
    <div style="font-size:14px;font-weight:700;margin-bottom:8px;">Daily Log · سجل الأيام</div>
    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <tr>
        <th style="padding:7px 10px;border:1px solid #e2e8f0;background:#f1f5f9;text-align:right;width:140px;">Date</th>
        <th style="padding:7px 10px;border:1px solid #e2e8f0;background:#f1f5f9;text-align:right;">Details</th>
      </tr>
      ${rowsHtml.join('') || '<tr><td colspan="2" style="padding:10px;border:1px solid #e2e8f0;text-align:center;color:#64748b;">لا توجد إدخالات</td></tr>'}
    </table>
  `;

  document.body.appendChild(container);
  try {
    const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff' });
    const pdf = new jsPDF('p', 'pt', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;
    const imgData = canvas.toDataURL('image/png');

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }
    pdf.save(`Payroll_${username}_${month}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

export function downloadJsonBackup(
  username: string,
  currentMonth: string,
  isDemoMode: boolean,
  daysData: DaysData,
  config: SalaryConfig
): void {
  const backup: Record<string, unknown> = {};
  if (isDemoMode) {
    backup[`sal_${currentMonth}`] = { days: daysData, conf: config };
  } else {
    const prefix = `sal_${username}_`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        const val = localStorage.getItem(key);
        if (val) backup[key.replace(prefix, 'sal_')] = JSON.parse(val);
      }
    }
  }
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup_${username}_${currentMonth}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
