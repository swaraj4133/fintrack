import { useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { transactionsAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { PageHeader, LoadingPage, EmptyState, ConfirmDialog, fmt, CAT_ICONS } from '@/components/shared/UI';
import AddTransactionModal from '@/components/expenses/AddTransactionModal';
import { useDebounce, usePageTitle } from '@/hooks';

export default function ExpensesPage() {
  usePageTitle('Expenses');
  const { user } = useAuthStore();
  const c = user?.currency || '₹';
  const qc = useQueryClient();

  const [showAdd, setShowAdd]   = useState(false);
  const [editTx, setEditTx]     = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [selected, setSelected] = useState([]);
  const [page, setPage]         = useState(1);
  const [filters, setFilters]   = useState({
    search: '', type: '', startDate: '', endDate: '',
  });

  // Debounce search so API isn't called on every keystroke
  const debouncedSearch = useDebounce(filters.search, 400);
  const queryFilters = { ...filters, search: debouncedSearch };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['transactions', queryFilters, page],
    queryFn: () =>
      transactionsAPI.getAll({ ...queryFilters, page, limit: 25 }).then(r => r.data.data),
    keepPreviousData: true,
    placeholderData: (prev) => prev,
  });

  const txs       = data?.transactions || [];
  const pagination= data?.pagination || {};
  const income    = parseFloat(data?.summary?.total_income  || 0);
  const expense   = parseFloat(data?.summary?.total_expense || 0);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['transactions'] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
    qc.invalidateQueries({ queryKey: ['net-worth'] });
    qc.invalidateQueries({ queryKey: ['monthly'] });
  };

  const handleDelete = async () => {
    try {
      await transactionsAPI.delete(deleteId);
      toast.success('Transaction deleted');
      invalidate();
    } catch { toast.error('Failed to delete'); }
    finally { setDeleteId(null); }
  };

  const handleBulkDelete = async () => {
    if (!selected.length) return;
    try {
      await transactionsAPI.bulkDelete(selected);
      toast.success(`${selected.length} transaction${selected.length > 1 ? 's' : ''} deleted`);
      setSelected([]);
      invalidate();
    } catch { toast.error('Bulk delete failed'); }
  };

  const toggleSelect = (id) =>
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const toggleSelectAll = (e) =>
    setSelected(e.target.checked ? txs.map(t => t.id) : []);

  const setFilter = (key, value) => {
    setFilters(f => ({ ...f, [key]: value }));
    setPage(1);
    setSelected([]);
  };

  if (isLoading) return <LoadingPage />;

  return (
    <div className="page-content">
      <PageHeader
        title="Expenses"
        subtitle="All your transactions in one place"
        action={<button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add transaction</button>}
      />

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div className="card-sm">
          <div className="stat-label">Income (filtered)</div>
          <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--blue)', fontFamily: 'DM Mono' }}>{fmt(income, c)}</div>
        </div>
        <div className="card-sm">
          <div className="stat-label">Expenses (filtered)</div>
          <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--red)', fontFamily: 'DM Mono' }}>{fmt(expense, c)}</div>
        </div>
        <div className="card-sm">
          <div className="stat-label">Net</div>
          <div style={{ fontSize: 22, fontWeight: 600, fontFamily: 'DM Mono', color: income - expense >= 0 ? 'var(--green)' : 'var(--red)' }}>
            {income - expense >= 0 ? '+' : '−'}{fmt(Math.abs(income - expense), c)}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          placeholder="🔍 Search transactions..."
          style={{ maxWidth: 220 }}
          value={filters.search}
          onChange={e => setFilter('search', e.target.value)}
        />
        <select style={{ maxWidth: 150 }} value={filters.type} onChange={e => setFilter('type', e.target.value)}>
          <option value="">All types</option>
          <option value="income">Income only</option>
          <option value="expense">Expense only</option>
        </select>
        <input
          type="date"
          title="From date"
          style={{ maxWidth: 160 }}
          value={filters.startDate}
          onChange={e => setFilter('startDate', e.target.value)}
        />
        <input
          type="date"
          title="To date"
          style={{ maxWidth: 160 }}
          value={filters.endDate}
          onChange={e => setFilter('endDate', e.target.value)}
        />
        {(filters.search || filters.type || filters.startDate || filters.endDate) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setFilters({ search: '', type: '', startDate: '', endDate: '' }); setPage(1); }}>
            ✕ Clear filters
          </button>
        )}
        {selected.length > 0 && (
          <button className="btn btn-danger btn-sm" onClick={handleBulkDelete} style={{ marginLeft: 'auto' }}>
            🗑 Delete {selected.length} selected
          </button>
        )}
        {isFetching && <span style={{ color: 'var(--text3)', fontSize: 12 }}>Updating...</span>}
      </div>

      {/* Table */}
      <div className="card">
        {!txs.length ? (
          <EmptyState
            icon="💸"
            title="No transactions found"
            message={filters.search || filters.type || filters.startDate || filters.endDate
              ? 'Try adjusting your search filters'
              : 'Add your first transaction to get started'}
            action={
              !(filters.search || filters.type) &&
              <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add transaction</button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 40 }}>
                      <input
                        type="checkbox"
                        onChange={toggleSelectAll}
                        checked={selected.length === txs.length && txs.length > 0}
                        ref={el => { if (el) el.indeterminate = selected.length > 0 && selected.length < txs.length; }}
                      />
                    </th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Account</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th style={{ width: 90, textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map(tx => (
                    <tr key={tx.id} style={{ opacity: selected.includes(tx.id) ? 0.7 : 1 }}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.includes(tx.id)}
                          onChange={() => toggleSelect(tx.id)}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                            background: tx.type === 'income' ? 'rgba(96,165,250,0.1)' : 'rgba(248,113,113,0.1)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                          }}>
                            {CAT_ICONS[tx.category_name] || '💰'}
                          </div>
                          <span style={{ fontWeight: 500, fontSize: 13.5 }}>
                            {tx.note || tx.category_name}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-gray" style={{ fontSize: 11 }}>{tx.category_name}</span>
                      </td>
                      <td style={{ color: 'var(--text2)', fontSize: 13 }}>{tx.date}</td>
                      <td style={{ color: 'var(--text3)', fontSize: 12, textTransform: 'capitalize' }}>
                        {(tx.account || 'default').replace('_', ' ')}
                      </td>
                      <td style={{
                        textAlign: 'right', fontFamily: 'DM Mono', fontWeight: 600,
                        color: tx.type === 'income' ? 'var(--blue)' : 'var(--red)',
                      }}>
                        {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount, c)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 8px', fontSize: 13 }}
                            onClick={() => setEditTx(tx)}
                            title="Edit"
                          >✏</button>
                          <button
                            className="btn btn-danger btn-sm"
                            style={{ padding: '4px 8px', fontSize: 13 }}
                            onClick={() => setDeleteId(tx.id)}
                            title="Delete"
                          >×</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >← Prev</button>
                <span style={{ fontSize: 13, color: 'var(--text2)' }}>
                  Page {page} of {pagination.pages} · {pagination.total} total
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={page === pagination.pages}
                  onClick={() => setPage(p => p + 1)}
                >Next →</button>
              </div>
            )}
          </>
        )}
      </div>

      {showAdd && (
        <AddTransactionModal
          onClose={() => setShowAdd(false)}
          onSuccess={invalidate}
        />
      )}
      {editTx && (
        <AddTransactionModal
          editTx={editTx}
          onClose={() => setEditTx(null)}
          onSuccess={invalidate}
        />
      )}
      {deleteId && (
        <ConfirmDialog
          title="Delete transaction"
          message="This transaction will be permanently deleted. This cannot be undone."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
