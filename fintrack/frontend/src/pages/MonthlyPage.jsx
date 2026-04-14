import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';
import { analyticsAPI, transactionsAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { StatCard, LoadingPage, EmptyState, fmt, CAT_ICONS, CAT_COLORS } from '@/components/shared/UI';
import { usePageTitle } from '@/hooks';
import { generateMonthlyPDF } from '@/utils/pdfExport';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const ChartTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'var(--card2)', border:'1px solid var(--border2)', borderRadius:10, padding:'10px 14px', fontSize:12.5 }}>
      <div style={{ color:'var(--text2)', marginBottom:5 }}>Day {label}</div>
      {payload.map(p => p.value > 0 && (
        <div key={p.name} style={{ color:p.color, marginBottom:2 }}>
          {p.name}: {fmt(p.value, currency)}
        </div>
      ))}
    </div>
  );
};

export default function MonthlyPage() {
  usePageTitle('Monthly report');
  const { user } = useAuthStore();
  const c = user?.currency || '₹';
  const now = new Date();
  const [month, setMonth]       = useState(now.getMonth() + 1);
  const [year, setYear]         = useState(now.getFullYear());
  const [exporting, setExporting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['monthly', month, year],
    queryFn: () => analyticsAPI.monthly({ month, year }).then(r => r.data.data),
  });

  const changeMonth = (d) => {
    let m = month + d, y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1)  { m = 12; y--; }
    setMonth(m); setYear(y);
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const startDate = `${year}-${String(month).padStart(2,'0')}-01`;
      const endDate   = new Date(year, month, 0).toISOString().split('T')[0];
      const txRes = await transactionsAPI.getAll({ startDate, endDate, limit: 100 });
      const txs   = txRes.data.data.transactions || [];
      generateMonthlyPDF({
        userName:     user?.name || 'User',
        currency:     c,
        month:        `${MONTHS[month - 1]} ${year}`,
        summary:      data?.summary || {},
        transactions: txs,
        categories:   data?.categoryBreakdown || [],
        budgets:      data?.budgets || [],
      });
      toast.success('PDF downloaded!');
    } catch (err) {
      toast.error('PDF export failed');
      console.error(err);
    } finally {
      setExporting(false);
    }
  };

  if (isLoading) return <LoadingPage />;

  const { summary = {}, dailyBreakdown = [], categoryBreakdown = [], topExpenses = [] } = data || {};
  const income  = parseFloat(summary.income  || 0);
  const expense = parseFloat(summary.expense || 0);
  const savings = income - expense;
  const savingsRate = income > 0 ? Math.round(savings / income * 100) : 0;

  const expenseCats  = categoryBreakdown.filter(cat => cat.type === 'expense');
  const incomeCats   = categoryBreakdown.filter(cat => cat.type === 'income');
  const totalExpense = expenseCats.reduce((a, cat) => a + parseFloat(cat.total), 0) || 1;

  return (
    <div className="page-content">
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24, flexWrap:'wrap', gap:12 }}>
        <div>
          <h1>Monthly report</h1>
          <p style={{ color:'var(--text2)', fontSize:13.5, marginTop:4 }}>
            Detailed breakdown for {MONTHS[month - 1]} {year}
          </p>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <button className="btn btn-ghost btn-sm" style={{ width:32, height:32, padding:0 }} onClick={() => changeMonth(-1)}>‹</button>
          <span style={{ fontSize:13, color:'var(--text2)', minWidth:110, textAlign:'center' }}>
            {MONTHS_SHORT[month - 1]} {year}
          </span>
          <button className="btn btn-ghost btn-sm" style={{ width:32, height:32, padding:0 }} onClick={() => changeMonth(1)}>›</button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleExportPDF}
            disabled={exporting || !data}
            style={{ marginLeft:4 }}
          >
            {exporting ? 'Exporting...' : '↓ PDF'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom:20 }}>
        <StatCard label="Income"       value={fmt(income, c)}   color="var(--blue)" />
        <StatCard label="Expenses"     value={fmt(expense, c)}  color="var(--red)" />
        <StatCard
          label="Savings"
          value={fmt(savings, c)}
          color={savings >= 0 ? 'var(--green)' : 'var(--red)'}
          change={`${savingsRate}% savings rate`}
          changeType={savingsRate >= 20 ? 'positive' : savings < 0 ? 'negative' : 'neutral'}
        />
        <StatCard label="Transactions" value={parseInt(summary.count) || 0} />
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom:20 }}>
        {/* Daily spending area chart */}
        <div className="card">
          <h3 style={{ marginBottom:16 }}>Daily spending — {MONTHS_SHORT[month-1]}</h3>
          {dailyBreakdown.length ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={dailyBreakdown} margin={{ top:5, right:10, left:0, bottom:0 }}>
                  <defs>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#f87171" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#60a5fa" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" tick={{ fontSize:10, fill:'var(--text3)' }} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={{ fontSize:10, fill:'var(--text3)' }} tickLine={false} axisLine={false}
                    tickFormatter={v => v >= 1000 ? `${Math.round(v/1000)}k` : v}
                    width={36}
                  />
                  <Tooltip content={<ChartTooltip currency={c} />} />
                  <Area type="monotone" dataKey="expense" name="Expense" stroke="var(--red)"  fill="url(#expGrad)" strokeWidth={2} dot={false} />
                  <Area type="monotone" dataKey="income"  name="Income"  stroke="var(--blue)" fill="url(#incGrad)" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
              <div style={{ display:'flex', gap:16, marginTop:8, fontSize:12 }}>
                <span style={{ color:'var(--red)' }}>● Expenses</span>
                <span style={{ color:'var(--blue)' }}>● Income</span>
              </div>
            </>
          ) : (
            <EmptyState title="No transactions" message="No data for this month" />
          )}
        </div>

        {/* Category breakdown */}
        <div className="card">
          <h3 style={{ marginBottom:16 }}>Expense breakdown</h3>
          {expenseCats.length ? (
            <div style={{ overflowY:'auto', maxHeight:260 }}>
              {expenseCats.map((cat, i) => {
                const amt = parseFloat(cat.total);
                const pct = Math.round(amt / totalExpense * 100);
                return (
                  <div key={cat.category_name} style={{ marginBottom:14 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:5, fontSize:13 }}>
                      <span>{CAT_ICONS[cat.category_name] || '📌'} {cat.category_name}</span>
                      <span style={{ fontFamily:'DM Mono', color:'var(--text2)', fontSize:12.5 }}>
                        {fmt(amt, c)} ({pct}%)
                      </span>
                    </div>
                    <div style={{ height:6, background:'var(--bg3)', borderRadius:3, overflow:'hidden' }}>
                      <div style={{ height:'100%', borderRadius:3, background:CAT_COLORS[i % CAT_COLORS.length], width:`${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState title="No expenses" message="No expense transactions this month" />
          )}
        </div>
      </div>

      {/* Income sources */}
      {incomeCats.length > 0 && (
        <div className="card" style={{ marginBottom:20 }}>
          <h3 style={{ marginBottom:16 }}>Income sources</h3>
          <div style={{ display:'flex', flexWrap:'wrap', gap:12 }}>
            {incomeCats.map(cat => (
              <div key={cat.category_name} style={{
                background:'rgba(96,165,250,0.08)', border:'1px solid rgba(96,165,250,0.2)',
                borderRadius:10, padding:'12px 18px', display:'flex', alignItems:'center', gap:10,
              }}>
                <span style={{ fontSize:20 }}>{CAT_ICONS[cat.category_name] || '💰'}</span>
                <div>
                  <div style={{ fontSize:12.5, color:'var(--text2)' }}>{cat.category_name}</div>
                  <div style={{ fontFamily:'DM Mono', fontWeight:600, color:'var(--blue)', fontSize:15 }}>
                    {fmt(cat.total, c)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top expenses table */}
      {topExpenses.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom:16 }}>Biggest expenses this month</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th style={{ textAlign:'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {topExpenses.map((tx, i) => (
                  <tr key={tx.id || i}>
                    <td style={{ color:'var(--text3)', fontFamily:'DM Mono', fontSize:12 }}>#{i + 1}</td>
                    <td style={{ fontWeight:500 }}>{tx.note || tx.category_name}</td>
                    <td><span className="badge badge-gray" style={{ fontSize:11 }}>{tx.category_name}</span></td>
                    <td style={{ color:'var(--text2)', fontSize:13 }}>{tx.date}</td>
                    <td style={{ textAlign:'right', fontFamily:'DM Mono', color:'var(--red)', fontWeight:600 }}>
                      {fmt(tx.amount, c)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty state for whole month */}
      {!dailyBreakdown.length && !categoryBreakdown.length && (
        <div className="card">
          <EmptyState
            icon="📅"
            title={`No transactions in ${MONTHS[month - 1]}`}
            message="Switch to a different month or add transactions for this period"
          />
        </div>
      )}
    </div>
  );
}
