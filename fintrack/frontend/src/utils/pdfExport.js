import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ACCENT  = [108, 99, 255];
const DARK    = [15, 17, 23];
const GRAY    = [139, 146, 169];
const WHITE   = [255, 255, 255];
const RED     = [248, 113, 113];
const BLUE    = [96, 165, 250];
const GREEN   = [74, 222, 128];

function fmt(n, currency = '₹') {
  const v = Math.abs(Number(n) || 0);
  if (v >= 10000000) return `${currency}${(v/10000000).toFixed(1)}Cr`;
  if (v >= 100000)   return `${currency}${(v/100000).toFixed(1)}L`;
  return `${currency}${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/**
 * generateMonthlyPDF
 * Generates a styled monthly finance report as a downloadable PDF.
 *
 * @param {object} opts
 * @param {string} opts.userName
 * @param {string} opts.currency
 * @param {string} opts.month     - e.g. "April 2025"
 * @param {object} opts.summary   - { income, expense, count }
 * @param {Array}  opts.transactions
 * @param {Array}  opts.categories - category breakdown array
 * @param {Array}  opts.budgets    - budget overview array
 */
export function generateMonthlyPDF({
  userName = 'User',
  currency = '₹',
  month = '',
  summary = {},
  transactions = [],
  categories = [],
  budgets = [],
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  let y = 0;

  // ── Header band ────────────────────────────────────────
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, W, 40, 'F');

  doc.setTextColor(...WHITE);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('FinTrack', 14, 16);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Monthly Report — ${month}`, 14, 26);
  doc.text(`Prepared for ${userName}`, 14, 33);

  doc.setFontSize(9);
  doc.text(`Generated ${new Date().toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}`, W - 14, 33, { align: 'right' });

  y = 50;

  // ── Summary boxes ──────────────────────────────────────
  const income  = parseFloat(summary.income  || 0);
  const expense = parseFloat(summary.expense || 0);
  const savings = income - expense;
  const rate    = income > 0 ? Math.round(savings / income * 100) : 0;

  const boxes = [
    { label: 'Income',       value: fmt(income, currency),  color: BLUE  },
    { label: 'Expenses',     value: fmt(expense, currency), color: RED   },
    { label: 'Net savings',  value: fmt(savings, currency), color: GREEN },
    { label: 'Savings rate', value: `${rate}%`,             color: ACCENT},
  ];

  const boxW = (W - 28 - 9) / 4;
  boxes.forEach((b, i) => {
    const x = 14 + i * (boxW + 3);
    doc.setFillColor(30, 37, 53);
    doc.roundedRect(x, y, boxW, 20, 2, 2, 'F');
    doc.setTextColor(...b.color);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(b.value, x + boxW / 2, y + 11, { align: 'center' });
    doc.setTextColor(...GRAY);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(b.label.toUpperCase(), x + boxW / 2, y + 17, { align: 'center' });
  });

  y += 28;

  // ── Category breakdown ─────────────────────────────────
  if (categories.length) {
    doc.setTextColor(30, 37, 53);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Spending by category', 14, y);
    y += 5;

    const expCats = categories.filter(c => c.type === 'expense').slice(0, 8);
    const totalExp = expCats.reduce((a, c) => a + parseFloat(c.total), 0) || 1;

    expCats.forEach(cat => {
      const pct = Math.round(parseFloat(cat.total) / totalExp * 100);
      const barMaxW = W - 100;

      doc.setTextColor(...GRAY);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(cat.category_name, 14, y + 3.5);
      doc.text(fmt(cat.total, currency), W - 14, y + 3.5, { align: 'right' });
      doc.text(`${pct}%`, W - 40, y + 3.5, { align: 'right' });

      // Bar background
      doc.setFillColor(30, 37, 53);
      doc.roundedRect(60, y, barMaxW, 4, 1, 1, 'F');
      // Bar fill
      doc.setFillColor(...ACCENT);
      doc.roundedRect(60, y, barMaxW * pct / 100, 4, 1, 1, 'F');

      y += 8;
    });
    y += 4;
  }

  // ── Budget overview ────────────────────────────────────
  if (budgets.length) {
    // Check if we need a new page
    if (y > 220) { doc.addPage(); y = 20; }

    doc.setTextColor(30, 37, 53);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Budget overview', 14, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['Category', 'Budget', 'Spent', 'Remaining', '%']],
      body: budgets.map(b => {
        const spent = parseFloat(b.spent || 0);
        const limit = parseFloat(b.monthly_limit);
        const rem   = limit - spent;
        const pct   = Math.min(100, Math.round(spent / limit * 100));
        return [
          b.category_name,
          fmt(limit, currency),
          fmt(spent, currency),
          rem >= 0 ? fmt(rem, currency) : `−${fmt(Math.abs(rem), currency)}`,
          `${pct}%`,
        ];
      }),
      styles: { fontSize: 8, cellPadding: 3, textColor: [50, 50, 50] },
      headStyles: { fillColor: ACCENT, textColor: WHITE, fontSize: 8, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 245, 250] },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right', cellWidth: 16 },
      },
      margin: { left: 14, right: 14 },
    });

    y = doc.lastAutoTable.finalY + 8;
  }

  // ── Transaction list ───────────────────────────────────
  if (transactions.length) {
    if (y > 200) { doc.addPage(); y = 20; }

    doc.setTextColor(30, 37, 53);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Transactions', 14, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
      body: transactions.slice(0, 60).map(tx => [
        tx.date,
        (tx.note || tx.category_name || '').substring(0, 35),
        tx.category_name,
        tx.type.charAt(0).toUpperCase() + tx.type.slice(1),
        (tx.type === 'income' ? '+' : '−') + fmt(tx.amount, currency),
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 37, 53], textColor: WHITE, fontSize: 8, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 245, 250] },
      columnStyles: {
        0: { cellWidth: 22 },
        1: { cellWidth: 60 },
        2: { cellWidth: 35 },
        3: { cellWidth: 18 },
        4: { halign: 'right', cellWidth: 28 },
      },
      didParseCell: (data) => {
        if (data.column.index === 4 && data.section === 'body') {
          const isIncome = data.row.raw[3] === 'Income';
          data.cell.styles.textColor = isIncome ? [74, 222, 128] : [248, 113, 113];
          data.cell.styles.fontStyle = 'bold';
        }
      },
      margin: { left: 14, right: 14 },
    });
  }

  // ── Footer on every page ───────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(...GRAY);
    doc.text(
      `FinTrack · ${month} Report · Page ${i} of ${pageCount}`,
      W / 2, doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  doc.save(`FinTrack-${month.replace(' ', '-')}-Report.pdf`);
}
