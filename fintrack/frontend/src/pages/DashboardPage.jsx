import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import { analyticsAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { StatCard, ProgressBar, LoadingPage, EmptyState, fmt, CAT_ICONS, CAT_COLORS } from '@/components/shared/UI';
import AddTransactionModal from '@/components/expenses/AddTransactionModal';
import { usePageTitle } from '@/hooks';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const ChartTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--card2)', border: '1px solid var(--border2)', borderRadius: 10, padding: '10px 14px', fontSize: 12.5 }}>
      <div style={{ color: 'var(--text2)', marginBottom: 6, fontWeight: 500 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, marginBottom: 2 }}>
          {p.name}: {fmt(p.value, currency)}
        </div>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  usePageTitle('Dashboard');
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear]   = useState(now.getFullYear());
  const [showAdd, setShowAdd] = useState(false);

  const c = user?.currency || '₹';

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dashboard', month, year],
    queryFn: () => analyticsAPI.dashboard({ month, year }).then(r => r.data.data),
  });

  const { data: nwData } = useQuery({
    queryKey: ['net-worth'],
    queryFn: () => analyticsAPI.netWorth().then(r => r.data.data),
  });

  const changeMonth = (d) => {
    let m = month + d, y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1)  { m = 12; y--; }
    setMonth(m); setYear(y);
  };

  if (isLoading) return <LoadingPage />;

  const {
    stats = {},
    categoryBreakdown = [],
    monthlyTrend = [],
    budgets = [],
    recentTransactions = [],
  } = data || {};

  const income  = parseFloat(stats.income || 0);
  const expense = parseFloat(stats.expense || 0);
  const balance = parseFloat(nwData?.cashBalance || 0);
  const savingsRate = stats.savingsRate || 0;

  // Build net-worth bar segments
  const nwCash  = parseFloat(nwData?.cashBalance || 0);
  const nwInvest= parseFloat(nwData?.portfolio || 0);
  const nwDebt  = parseFloat(nwData?.totalDebt || 0);
  const nwTotal = Math.max(nwCash + nwInvest + nwDebt, 1);

  return (
    <div className="page-content">
      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>Dashboard</h1>
          <p style={{ color: 'var(--text2)', fontSize: 13.5, marginTop: 4 }}>
            {MONTHS[month - 1]} {year} overview
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="btn btn-ghost btn-sm" style={{ width: 32, height: 32, padding: 0 }} onClick={() => changeMonth(-1)}>‹</button>
            <span style={{ fontSize: 13, color: 'var(--text2)', minWidth: 94, textAlign: 'center' }}>
              {MONTHS[month - 1]} {year}
            </span>
            <button className="btn btn-ghost btn-sm" style={{ width: 32, height: 32, padding: 0 }} onClick={() => changeMonth(1)}>›</button>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add transaction</button>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <StatCard
          label="Current balance"
          value={fmt(balance, c)}
          color={balance >= 0 ? 'var(--green)' : 'var(--red)'}
          change="All time"
        />
        <StatCard
          label="Monthly income"
          value={fmt(income, c)}
          color="var(--blue)"
          change={`${stats.txCount || 0} transactions`}
        />
        <StatCard
          label="Monthly expenses"
          value={fmt(expense, c)}
          color="var(--red)"
          change={`Net: ${income - expense >= 0 ? '+' : ''}${fmt(income - expense, c)}`}
          changeType={income - expense >= 0 ? 'positive' : 'negative'}
        />
        <StatCard
          label="Savings rate"
          value={`${savingsRate}%`}
          color={savingsRate >= 20 ? 'var(--green)' : 'var(--orange)'}
          change={savingsRate >= 20 ? '✓ On track' : 'Below 20% goal'}
          changeType={savingsRate >= 20 ? 'positive' : 'negative'}
        />
      </div>

      {/* ── Net worth strip ── */}
      {nwData && (
        <div className="card" style={{ padding: '16px 20px', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 13.5, color: 'var(--text2)', fontWeight: 500 }}>Net worth</span>
            <span style={{
              fontSize: 22, fontWeight: 700, fontFamily: 'DM Mono',
              color: (nwData.netWorth || 0) >= 0 ? 'var(--green)' : 'var(--red)',
            }}>
              {fmt(nwData.netWorth || 0, c)}
            </span>
          </div>
          <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 }}>
            {nwCash > 0  && <div style={{ flex: nwCash / nwTotal,  background: 'var(--blue)',  minWidth: 4 }} title={`Cash: ${fmt(nwCash, c)}`} />}
            {nwInvest > 0 && <div style={{ flex: nwInvest / nwTotal, background: 'var(--green)', minWidth: 4 }} title={`Investments: ${fmt(nwInvest, c)}`} />}
            {nwDebt > 0  && <div style={{ flex: nwDebt / nwTotal,  background: 'var(--red)',   minWidth: 4 }} title={`Debt: -${fmt(nwDebt, c)}`} />}
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 8, fontSize: 11.5, flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--blue)' }}>● Cash {fmt(nwCash, c)}</span>
            <span style={{ color: 'var(--green)' }}>● Investments {fmt(nwInvest, c)}</span>
            <span style={{ color: 'var(--red)' }}>● Debt −{fmt(nwDebt, c)}</span>
          </div>
        </div>
      )}

      {/* ── Charts row ── */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* Cashflow bar chart */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3>Cashflow — 6 months</h3>
            <div style={{ display: 'flex', gap: 12, fontSize: 11.5 }}>
              <span style={{ color: 'var(--blue)' }}>● Income</span>
              <span style={{ color: 'var(--red)' }}>● Expenses</span>
            </div>
          </div>
          {monthlyTrend.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyTrend} barGap={2} barCategoryGap="30%">
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10, fill: 'var(--text3)' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(m) => MONTHS[parseInt(m.split('-')[1]) - 1]}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'var(--text3)' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => {
                    if (v >= 100000) return `${(v/100000).toFixed(0)}L`;
                    if (v >= 1000)   return `${(v/1000).toFixed(0)}k`;
                    return v;
                  }}
                  width={40}
                />
                <Tooltip content={<ChartTooltip currency={c} />} />
                <Bar dataKey="income"  name="Income"   fill="var(--blue)" radius={[4,4,0,0]} opacity={0.9} />
                <Bar dataKey="expense" name="Expenses" fill="var(--red)"  radius={[4,4,0,0]} opacity={0.9} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No data yet" message="Add transactions to see your cashflow chart" />
          )}
        </div>

        {/* Category pie chart */}
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Spending by category</h3>
          {categoryBreakdown.length ? (
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ flexShrink: 0 }}>
                <ResponsiveContainer width={130} height={130}>
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="total"
                      cx="50%" cy="50%"
                      innerRadius={36} outerRadius={60}
                      paddingAngle={2}
                    >
                      {categoryBreakdown.map((_, i) => (
                        <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => fmt(v, c)}
                      contentStyle={{ background: 'var(--card2)', border: '1px solid var(--border2)', borderRadius: 8, fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                {categoryBreakdown.slice(0, 7).map((cat, i) => (
                  <div key={cat.category_name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7, fontSize: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: CAT_COLORS[i % CAT_COLORS.length], flexShrink: 0, display: 'inline-block' }} />
                      <span style={{ color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {cat.category_name}
                      </span>
                    </div>
                    <span className="mono" style={{ fontSize: 11.5, flexShrink: 0, marginLeft: 6 }}>
                      {fmt(cat.total, c)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState title="No expenses" message="Add expense transactions to see breakdown" />
          )}
        </div>
      </div>

      {/* ── Bottom row ── */}
      <div className="grid-2">
        {/* Recent transactions */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3>Recent transactions</h3>
            <Link to="/expenses" className="btn btn-ghost btn-sm">View all</Link>
          </div>
          {recentTransactions.length ? (
            recentTransactions.map((tx) => (
              <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  background: tx.type === 'income' ? 'rgba(96,165,250,0.12)' : 'rgba(248,113,113,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
                }}>
                  {CAT_ICONS[tx.category_name] || '💰'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {tx.note || tx.category_name}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text3)', marginTop: 1 }}>
                    {tx.category_name} · {tx.date}
                  </div>
                </div>
                <div className="mono" style={{ fontSize: 14, fontWeight: 600, flexShrink: 0, color: tx.type === 'income' ? 'var(--blue)' : 'var(--red)' }}>
                  {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount, c)}
                </div>
              </div>
            ))
          ) : (
            <EmptyState icon="💸" title="No transactions" message="Add your first transaction to get started"
              action={<button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Add transaction</button>}
            />
          )}
        </div>

        {/* Budget overview */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3>Budget overview</h3>
            <Link to="/budget" className="btn btn-ghost btn-sm">Manage</Link>
          </div>
          {budgets.length ? (
            budgets.slice(0, 5).map((b) => {
              const pct = Math.min(100, parseFloat(b.pct_used) || 0);
              return (
                <div key={b.id} style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 13 }}>
                      {CAT_ICONS[b.category_name] || '📌'} {b.category_name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {pct >= 100 && <span className="badge badge-red" style={{ fontSize: 10 }}>Over!</span>}
                      {pct >= 80 && pct < 100 && <span className="badge badge-orange" style={{ fontSize: 10 }}>Near limit</span>}
                      <span style={{ fontSize: 12, color: 'var(--text2)', fontFamily: 'DM Mono' }}>
                        {fmt(b.spent, c)} / {fmt(b.monthly_limit, c)}
                      </span>
                    </div>
                  </div>
                  <ProgressBar value={parseFloat(b.spent)} max={parseFloat(b.monthly_limit)} />
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>
                    {pct.toFixed(0)}% used · {fmt(Math.max(0, b.remaining), c)} left
                  </div>
                </div>
              );
            })
          ) : (
            <EmptyState icon="🎯" title="No budgets set" message="Set spending limits for your categories"
              action={<Link to="/budget" className="btn btn-primary btn-sm">Set budgets</Link>}
            />
          )}
        </div>
      </div>

      {showAdd && (
        <AddTransactionModal
          onClose={() => setShowAdd(false)}
          onSuccess={() => {
            refetch();
            qc.invalidateQueries({ queryKey: ['net-worth'] });
          }}
        />
      )}
    </div>
  );
}
