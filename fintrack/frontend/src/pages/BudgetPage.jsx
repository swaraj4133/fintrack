import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { budgetsAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { Modal, PageHeader, StatCard, ProgressBar, LoadingPage, EmptyState, ConfirmDialog, fmt, CAT_ICONS } from '@/components/shared/UI';
import { usePageTitle } from '@/hooks';

const EXPENSE_CATS = [
  'Food & dining','Transport','Shopping','Entertainment',
  'Health','Utilities','Education','Travel','Rent','Other',
];

export default function BudgetPage() {
  usePageTitle('Budget');
  const { user } = useAuthStore();
  const c = user?.currency || '₹';
  const qc = useQueryClient();

  const now = new Date();
  const [month] = useState(now.getMonth() + 1);
  const [year]  = useState(now.getFullYear());
  const [showModal, setShowModal] = useState(false);
  const [editBudget, setEditBudget] = useState(null);
  const [deleteId, setDeleteId]     = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['budgets', month, year],
    queryFn: () => budgetsAPI.getAll({ month, year }).then(r => r.data.data),
  });

  const budgets      = data?.budgets || [];
  const totalBudget  = budgets.reduce((a, b) => a + parseFloat(b.monthly_limit || 0), 0);
  const totalSpent   = budgets.reduce((a, b) => a + parseFloat(b.spent || 0), 0);
  const overBudget   = budgets.filter(b => parseFloat(b.spent) >= parseFloat(b.monthly_limit)).length;

  const openEdit = (b) => { setEditBudget(b); setShowModal(true); };
  const openAdd  = () => { setEditBudget(null); setShowModal(true); };

  const handleDelete = async () => {
    try {
      await budgetsAPI.delete(deleteId);
      toast.success('Budget removed');
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    } catch { toast.error('Failed to delete budget'); }
    finally { setDeleteId(null); }
  };

  if (isLoading) return <LoadingPage />;

  return (
    <div className="page-content">
      <PageHeader
        title="Budget"
        subtitle="Set monthly spending limits per category"
        action={<button className="btn btn-primary" onClick={openAdd}>+ Set budget</button>}
      />

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <StatCard label="Total budgeted"  value={fmt(totalBudget, c)} color="var(--blue)" />
        <StatCard label="Total spent"     value={fmt(totalSpent, c)}  color="var(--red)" />
        <StatCard label="Remaining"       value={fmt(Math.max(0, totalBudget - totalSpent), c)}
          color={totalBudget - totalSpent >= 0 ? 'var(--green)' : 'var(--red)'}
        />
        <StatCard label="Over budget"     value={overBudget}
          color={overBudget > 0 ? 'var(--red)' : 'var(--green)'}
          change={overBudget > 0 ? 'Categories over limit' : 'All under control ✓'}
          changeType={overBudget > 0 ? 'negative' : 'positive'}
        />
      </div>

      {!budgets.length ? (
        <div className="card">
          <EmptyState
            icon="🎯"
            title="No budgets set"
            message="Set monthly limits per spending category to control your expenses"
            action={<button className="btn btn-primary" onClick={openAdd}>Set first budget</button>}
          />
        </div>
      ) : (
        <div className="card">
          {budgets.map((b, idx) => {
            const spent  = parseFloat(b.spent || 0);
            const limit  = parseFloat(b.monthly_limit);
            const pct    = Math.min(100, Math.round(spent / limit * 100));
            const rem    = limit - spent;
            const isOver = spent >= limit;
            const isWarn = !isOver && pct >= (b.alert_at_percent || 80);

            return (
              <div key={b.id} style={{
                padding: '18px 0',
                borderBottom: idx < budgets.length - 1 ? '1px solid var(--border)' : 'none',
              }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10, gap:12 }}>
                  {/* Left: icon + name */}
                  <div style={{ display:'flex', alignItems:'center', gap:12, flex:1, minWidth:0 }}>
                    <div style={{
                      width:40, height:40, borderRadius:10, background:'var(--bg3)',
                      display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0,
                    }}>
                      {CAT_ICONS[b.category_name] || '📌'}
                    </div>
                    <div style={{ minWidth:0 }}>
                      <div style={{ fontWeight:500, fontSize:14 }}>{b.category_name}</div>
                      <div style={{ fontSize:11.5, color:'var(--text3)', marginTop:2 }}>
                        Alert at {b.alert_at_percent || 80}% · Monthly limit
                      </div>
                    </div>
                  </div>

                  {/* Right: badges + amount + buttons */}
                  <div style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
                    {isOver && <span className="badge badge-red">Overspent!</span>}
                    {isWarn && <span className="badge badge-orange">Near limit</span>}
                    <span style={{ fontSize:13, color:'var(--text2)', fontFamily:'DM Mono' }}>
                      {fmt(spent, c)} / {fmt(limit, c)}
                    </span>
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(b)}
                      style={{ padding:'5px 10px' }} title="Edit budget">✏</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(b.id)}
                      style={{ padding:'5px 10px' }} title="Remove budget">×</button>
                  </div>
                </div>

                <ProgressBar value={spent} max={limit} />

                <div style={{ display:'flex', justifyContent:'space-between', fontSize:11.5, color:'var(--text3)', marginTop:6 }}>
                  <span>{pct}% used</span>
                  <span style={{ color: rem < 0 ? 'var(--red)' : 'var(--text3)' }}>
                    {rem >= 0 ? `${fmt(rem, c)} remaining` : `${fmt(Math.abs(rem), c)} over budget`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <BudgetModal
          onClose={() => { setShowModal(false); setEditBudget(null); }}
          editBudget={editBudget}
          qc={qc}
          existingCats={budgets.map(b => b.category_name)}
        />
      )}
      {deleteId && (
        <ConfirmDialog
          title="Remove budget"
          message="This will remove the spending limit for this category."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}

function BudgetModal({ onClose, editBudget, qc, existingCats }) {
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: editBudget
      ? { category_name: editBudget.category_name, monthly_limit: editBudget.monthly_limit, alert_at_percent: editBudget.alert_at_percent || 80 }
      : { alert_at_percent: 80 },
  });

  // Filter out already-budgeted cats when adding new (allow all when editing)
  const availableCats = editBudget
    ? EXPENSE_CATS
    : EXPENSE_CATS.filter(c => !existingCats.includes(c));

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = {
        ...data,
        monthly_limit:    parseFloat(data.monthly_limit),
        alert_at_percent: parseInt(data.alert_at_percent),
      };
      if (editBudget) {
        await budgetsAPI.update(editBudget.id, payload);
        toast.success('Budget updated');
      } else {
        await budgetsAPI.create(payload);
        toast.success('Budget set!');
      }
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save budget');
    } finally {
      setLoading(false); }
  };

  return (
    <Modal title={editBudget ? 'Edit budget' : 'Set budget'} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-group">
          <label>Category *</label>
          <select {...register('category_name', { required: 'Category required' })}
            disabled={!!editBudget}>
            {availableCats.length
              ? availableCats.map(c => <option key={c} value={c}>{c}</option>)
              : <option value="">All categories already budgeted</option>
            }
          </select>
          {!availableCats.length && !editBudget && (
            <p className="error-msg">All expense categories already have a budget set.</p>
          )}
        </div>

        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Monthly limit *</label>
            <input type="number" step="100" min="1" placeholder="5000"
              {...register('monthly_limit', { required:'Limit required', min:{ value:1, message:'Must be > 0' } })} />
            {errors.monthly_limit && <p className="error-msg">{errors.monthly_limit.message}</p>}
          </div>
          <div>
            <label>Alert at (%) *</label>
            <input type="number" min="1" max="100"
              {...register('alert_at_percent', { required:true, min:1, max:100 })} />
            <p style={{ fontSize:11, color:'var(--text3)', marginTop:4 }}>
              Get alerted when this % is used
            </p>
          </div>
        </div>

        <div style={{ display:'flex', gap:10 }}>
          <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" style={{ flex:2 }}
            disabled={loading || (!editBudget && !availableCats.length)}>
            {loading ? 'Saving...' : editBudget ? 'Update budget' : 'Set budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
