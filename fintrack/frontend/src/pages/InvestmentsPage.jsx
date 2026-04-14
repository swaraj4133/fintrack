import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { investmentsAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { Modal, PageHeader, StatCard, LoadingPage, EmptyState, ConfirmDialog, fmt } from '@/components/shared/UI';
import { usePageTitle } from '@/hooks';

const INV_TYPES = ['Stocks','Mutual Fund','Crypto','Gold','Real Estate','FD/RD','Other'];

const TYPE_COLORS = {
  'Stocks':       'var(--blue)',
  'Mutual Fund':  'var(--purple)',
  'Crypto':       'var(--orange)',
  'Gold':         '#fbbf24',
  'Real Estate':  'var(--green)',
  'FD/RD':        'var(--accent)',
  'Other':        'var(--text2)',
};

export default function InvestmentsPage() {
  usePageTitle('Investments');
  const { user } = useAuthStore();
  const c = user?.currency || '₹';
  const qc = useQueryClient();

  const [showModal, setShowModal] = useState(false);
  const [editInv, setEditInv]     = useState(null);
  const [deleteId, setDeleteId]   = useState(null);
  const [updateId, setUpdateId]   = useState(null); // quick current-value update

  const { data, isLoading } = useQuery({
    queryKey: ['investments'],
    queryFn: () => investmentsAPI.getAll().then(r => r.data.data),
  });

  const investments = data?.investments || [];
  const { invested = 0, current = 0, returns = 0, returnsPct = 0 } = data?.summary || {};

  // Group by type for allocation chart
  const byType = investments.reduce((acc, inv) => {
    const val = parseFloat(inv.current_value || inv.amount_invested);
    acc[inv.investment_type] = (acc[inv.investment_type] || 0) + val;
    return acc;
  }, {});
  const typeEntries = Object.entries(byType).sort((a, b) => b[1] - a[1]);
  const totalPortfolio = parseFloat(current) || 1;

  const openEdit = (inv) => { setEditInv(inv); setShowModal(true); };
  const openAdd  = () => { setEditInv(null); setShowModal(true); };

  const handleDelete = async () => {
    try {
      await investmentsAPI.delete(deleteId);
      toast.success('Investment removed');
      qc.invalidateQueries({ queryKey: ['investments'] });
      qc.invalidateQueries({ queryKey: ['net-worth'] });
    } catch { toast.error('Failed to delete'); }
    finally { setDeleteId(null); }
  };

  if (isLoading) return <LoadingPage />;

  return (
    <div className="page-content">
      <PageHeader
        title="Investments"
        subtitle="Track your portfolio across all asset classes"
        action={<button className="btn btn-primary" onClick={openAdd}>+ Add investment</button>}
      />

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <StatCard label="Portfolio value"  value={fmt(current, c)}   color="var(--green)" />
        <StatCard label="Total invested"   value={fmt(invested, c)} />
        <StatCard
          label="Total returns"
          value={(parseFloat(returns) >= 0 ? '+' : '') + fmt(returns, c)}
          color={parseFloat(returns) >= 0 ? 'var(--green)' : 'var(--red)'}
        />
        <StatCard
          label="Return %"
          value={`${parseFloat(returns) >= 0 ? '+' : ''}${parseFloat(returnsPct).toFixed(1)}%`}
          color={parseFloat(returnsPct) >= 0 ? 'var(--green)' : 'var(--red)'}
          change={parseFloat(returnsPct) >= 12 ? '✓ Beating inflation' : 'Below 12% target'}
          changeType={parseFloat(returnsPct) >= 12 ? 'positive' : 'neutral'}
        />
      </div>

      {/* Allocation bar */}
      {typeEntries.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 14 }}>Portfolio allocation</h3>
          <div style={{ display:'flex', height:12, borderRadius:6, overflow:'hidden', gap:2, marginBottom:12 }}>
            {typeEntries.map(([type, val]) => (
              <div
                key={type}
                style={{ flex: val / totalPortfolio, background: TYPE_COLORS[type] || 'var(--text2)', minWidth:4 }}
                title={`${type}: ${fmt(val, c)} (${Math.round(val/totalPortfolio*100)}%)`}
              />
            ))}
          </div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'10px 20px', fontSize:12.5 }}>
            {typeEntries.map(([type, val]) => (
              <span key={type} style={{ color: TYPE_COLORS[type] || 'var(--text2)', display:'flex', alignItems:'center', gap:5 }}>
                ● {type}: {fmt(val, c)} ({Math.round(val / totalPortfolio * 100)}%)
              </span>
            ))}
          </div>
        </div>
      )}

      {!investments.length ? (
        <div className="card">
          <EmptyState
            icon="📈"
            title="No investments tracked"
            message="Add your stocks, mutual funds, crypto, gold and other assets to track your wealth"
            action={<button className="btn btn-primary" onClick={openAdd}>Add first investment</button>}
          />
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Investment</th>
                  <th>Type</th>
                  <th style={{ textAlign:'right' }}>Invested</th>
                  <th style={{ textAlign:'right' }}>Current value</th>
                  <th style={{ textAlign:'right' }}>Returns</th>
                  <th style={{ textAlign:'center', width:110 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {investments.map(inv => {
                  const cur   = parseFloat(inv.current_value || inv.amount_invested);
                  const invAmt= parseFloat(inv.amount_invested);
                  const ret   = cur - invAmt;
                  const retPct= invAmt > 0 ? (ret / invAmt * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={inv.id}>
                      <td>
                        <div style={{ fontWeight:500, fontSize:13.5 }}>{inv.name}</div>
                        {inv.ticker && (
                          <div style={{ fontSize:11, color:'var(--accent)', fontFamily:'DM Mono', marginTop:2 }}>
                            {inv.ticker}
                          </div>
                        )}
                        {inv.platform && (
                          <div style={{ fontSize:11, color:'var(--text3)', marginTop:1 }}>{inv.platform}</div>
                        )}
                      </td>
                      <td>
                        <span style={{
                          background: `${TYPE_COLORS[inv.investment_type] || 'var(--text2)'}22`,
                          color: TYPE_COLORS[inv.investment_type] || 'var(--text2)',
                          padding:'2px 8px', borderRadius:20, fontSize:11.5, fontWeight:500,
                        }}>
                          {inv.investment_type}
                        </span>
                      </td>
                      <td style={{ textAlign:'right', fontFamily:'DM Mono', color:'var(--text2)', fontSize:13 }}>
                        {fmt(invAmt, c)}
                      </td>
                      <td style={{ textAlign:'right', fontFamily:'DM Mono', fontWeight:600, fontSize:13.5 }}>
                        {fmt(cur, c)}
                      </td>
                      <td style={{ textAlign:'right', fontFamily:'DM Mono', fontSize:13, color: ret >= 0 ? 'var(--green)' : 'var(--red)' }}>
                        {ret >= 0 ? '+' : ''}{fmt(ret, c)}<br/>
                        <span style={{ fontSize:11 }}>({ret >= 0 ? '+' : ''}{retPct}%)</span>
                      </td>
                      <td>
                        <div style={{ display:'flex', gap:4, justifyContent:'center' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding:'4px 8px', fontSize:12 }}
                            onClick={() => setUpdateId(inv)}
                            title="Update current value"
                          >💹</button>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding:'4px 8px', fontSize:12 }}
                            onClick={() => openEdit(inv)}
                            title="Edit"
                          >✏</button>
                          <button
                            className="btn btn-danger btn-sm"
                            style={{ padding:'4px 8px', fontSize:12 }}
                            onClick={() => setDeleteId(inv.id)}
                            title="Delete"
                          >×</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <InvestmentModal
          onClose={() => { setShowModal(false); setEditInv(null); }}
          editInv={editInv}
          qc={qc}
        />
      )}
      {updateId && (
        <QuickUpdateModal
          inv={updateId}
          currency={c}
          onClose={() => setUpdateId(null)}
          qc={qc}
        />
      )}
      {deleteId && (
        <ConfirmDialog
          title="Remove investment"
          message="This will permanently remove this investment from your portfolio."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}

function QuickUpdateModal({ inv, currency, onClose, qc }) {
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit } = useForm({
    defaultValues: { current_value: inv.current_value || inv.amount_invested },
  });
  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await investmentsAPI.update(inv.id, {
        name: inv.name, current_value: parseFloat(data.current_value),
        units: inv.units, notes: inv.notes,
      });
      toast.success('Value updated');
      qc.invalidateQueries({ queryKey: ['investments'] });
      qc.invalidateQueries({ queryKey: ['net-worth'] });
      onClose();
    } catch { toast.error('Update failed'); }
    finally { setLoading(false); }
  };
  return (
    <Modal title={`Update value — ${inv.name}`} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-group">
          <label>Current market value ({currency})</label>
          <input type="number" step="0.01" min="0"
            {...register('current_value', { required:true, min:0 })} />
          <p style={{ fontSize:11.5, color:'var(--text3)', marginTop:4 }}>
            Originally invested: {fmt(inv.amount_invested, currency)}
          </p>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={loading}>
            {loading ? 'Updating...' : 'Update value'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function InvestmentModal({ onClose, editInv, qc }) {
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: editInv
      ? { name:editInv.name, investment_type:editInv.investment_type, ticker:editInv.ticker||'', amount_invested:editInv.amount_invested, current_value:editInv.current_value||'', purchase_date:editInv.purchase_date?.split('T')[0]||'', platform:editInv.platform||'', notes:editInv.notes||'' }
      : { investment_type:'Mutual Fund' },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = {
        ...data,
        amount_invested: parseFloat(data.amount_invested),
        current_value:   data.current_value ? parseFloat(data.current_value) : parseFloat(data.amount_invested),
      };
      if (editInv) {
        await investmentsAPI.update(editInv.id, payload);
        toast.success('Investment updated');
      } else {
        await investmentsAPI.create(payload);
        toast.success('Investment added');
      }
      qc.invalidateQueries({ queryKey: ['investments'] });
      qc.invalidateQueries({ queryKey: ['net-worth'] });
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <Modal title={editInv ? 'Edit investment' : 'Add investment'} onClose={onClose} size="lg">
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-group">
          <label>Investment name *</label>
          <input placeholder="Nifty 50 Index Fund, HDFC Bank shares, Bitcoin..."
            {...register('name', { required:'Name required' })} />
          {errors.name && <p className="error-msg">{errors.name.message}</p>}
        </div>
        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Asset type *</label>
            <select {...register('investment_type', { required:true })}>
              {INV_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label>Ticker / Symbol</label>
            <input placeholder="NIFTY, HDFC, BTC, SGB..." {...register('ticker')} />
          </div>
        </div>
        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Amount invested *</label>
            <input type="number" step="100" min="0.01" placeholder="10000"
              {...register('amount_invested', { required:'Amount required', min:{ value:0.01, message:'Must be > 0' } })} />
            {errors.amount_invested && <p className="error-msg">{errors.amount_invested.message}</p>}
          </div>
          <div>
            <label>Current value</label>
            <input type="number" step="100" min="0" placeholder="Leave blank = same as invested"
              {...register('current_value', { min:0 })} />
            <p style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>Leave blank if same as invested</p>
          </div>
        </div>
        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Purchase date</label>
            <input type="date" {...register('purchase_date')} />
          </div>
          <div>
            <label>Platform / broker</label>
            <input placeholder="Zerodha, Groww, CoinDCX..." {...register('platform')} />
          </div>
        </div>
        <div className="form-group">
          <label>Notes</label>
          <input placeholder="Any notes..." {...register('notes')} />
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={loading}>
            {loading ? 'Saving...' : editInv ? 'Update investment' : 'Add investment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
