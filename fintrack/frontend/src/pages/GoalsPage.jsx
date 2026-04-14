import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { goalsAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { Modal, PageHeader, LoadingPage, EmptyState, ConfirmDialog, fmt } from '@/components/shared/UI';
import { usePageTitle } from '@/hooks';

const GOAL_ICONS = ['🏠','🚗','✈','💍','📱','🎓','💰','🏖','🛡','🎯','👶','💻','🏋','📷','🎸'];

export default function GoalsPage() {
  usePageTitle('Goals');
  const { user } = useAuthStore();
  const c = user?.currency || '₹';
  const qc = useQueryClient();

  const [showModal, setShowModal]     = useState(false);
  const [editGoal, setEditGoal]       = useState(null);
  const [deleteId, setDeleteId]       = useState(null);
  const [progressGoal, setProgressGoal] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => goalsAPI.getAll().then(r => r.data.data),
  });

  const goals    = data?.goals || [];
  const active   = goals.filter(g => !g.is_completed).length;
  const completed= goals.filter(g => g.is_completed).length;
  const totalTarget  = goals.reduce((a, g) => a + parseFloat(g.target_amount), 0);
  const totalSaved   = goals.reduce((a, g) => a + parseFloat(g.current_amount), 0);

  const openEdit = (g) => { setEditGoal(g); setShowModal(true); };
  const openAdd  = () => { setEditGoal(null); setShowModal(true); };

  const handleDelete = async () => {
    try {
      await goalsAPI.delete(deleteId);
      toast.success('Goal deleted');
      qc.invalidateQueries({ queryKey: ['goals'] });
    } catch { toast.error('Failed to delete'); }
    finally { setDeleteId(null); }
  };

  if (isLoading) return <LoadingPage />;

  return (
    <div className="page-content">
      <PageHeader
        title="Goals"
        subtitle="Save towards what matters most"
        action={<button className="btn btn-primary" onClick={openAdd}>+ Add goal</button>}
      />

      {/* Summary strip */}
      {goals.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:20 }}>
          <div className="card-sm"><div className="stat-label">Active goals</div><div style={{ fontSize:22, fontWeight:600 }}>{active}</div></div>
          <div className="card-sm"><div className="stat-label">Completed</div><div style={{ fontSize:22, fontWeight:600, color:'var(--green)' }}>{completed}</div></div>
          <div className="card-sm"><div className="stat-label">Total target</div><div style={{ fontSize:22, fontWeight:600, fontFamily:'DM Mono' }}>{fmt(totalTarget, c)}</div></div>
          <div className="card-sm"><div className="stat-label">Total saved</div><div style={{ fontSize:22, fontWeight:600, color:'var(--blue)', fontFamily:'DM Mono' }}>{fmt(totalSaved, c)}</div></div>
        </div>
      )}

      {!goals.length ? (
        <div className="card">
          <EmptyState
            icon="🎯"
            title="No goals yet"
            message="Create a savings goal — a holiday, a car, an emergency fund — and track your progress"
            action={<button className="btn btn-primary" onClick={openAdd}>Create first goal</button>}
          />
        </div>
      ) : (
        <div className="grid-2">
          {goals.map(g => {
            const current = parseFloat(g.current_amount || 0);
            const target  = parseFloat(g.target_amount);
            const pct     = Math.min(100, Math.round(current / target * 100));
            const remaining = Math.max(0, target - current);
            const daysLeft  = g.target_date
              ? Math.ceil((new Date(g.target_date) - new Date()) / 86400000)
              : null;
            const monthsLeft = daysLeft ? Math.ceil(daysLeft / 30) : null;
            const monthlySave = monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : 0;

            return (
              <div key={g.id} className="card" style={{
                borderLeft: `3px solid ${g.color || 'var(--accent)'}`,
                borderRadius: 14,
              }}>
                {/* Header */}
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:14 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{
                      width:46, height:46, borderRadius:12, fontSize:24,
                      background: `${g.color || 'var(--accent)'}18`,
                      display:'flex', alignItems:'center', justifyContent:'center',
                    }}>
                      {g.icon || '🎯'}
                    </div>
                    <div>
                      <div style={{ fontWeight:600, fontSize:15 }}>{g.name}</div>
                      {g.target_date && (
                        <div style={{
                          fontSize:12, marginTop:3,
                          color: daysLeft !== null && daysLeft < 30 ? 'var(--orange)' : daysLeft !== null && daysLeft < 0 ? 'var(--red)' : 'var(--text3)',
                        }}>
                          {daysLeft === null ? '' : daysLeft <= 0 ? 'Overdue!' : `${daysLeft} days left`}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                    {g.is_completed && <span className="badge badge-green" style={{ fontSize:11 }}>Done! 🎉</span>}
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(g)} style={{ padding:'4px 8px' }} title="Edit">✏</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(g.id)} style={{ padding:'4px 8px' }} title="Delete">×</button>
                  </div>
                </div>

                {/* Amounts */}
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:13.5, marginBottom:8 }}>
                  <span style={{ fontFamily:'DM Mono', fontWeight:700, color: g.color || 'var(--accent)', fontSize:18 }}>
                    {fmt(current, c)}
                  </span>
                  <span style={{ color:'var(--text2)', alignSelf:'flex-end', fontSize:13 }}>
                    of {fmt(target, c)}
                  </span>
                </div>

                {/* Progress bar */}
                <div style={{ height:10, background:'var(--bg3)', borderRadius:5, overflow:'hidden', marginBottom:8 }}>
                  <div style={{
                    height:'100%', borderRadius:5, transition:'width .4s ease',
                    width:`${pct}%`, background: g.color || 'var(--accent)',
                  }} />
                </div>

                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--text3)', marginBottom:14 }}>
                  <span>{pct}% saved</span>
                  <span>{fmt(remaining, c)} to go</span>
                </div>

                {/* Monthly savings suggestion */}
                {!g.is_completed && monthlySave > 0 && (
                  <div style={{ background:'rgba(108,99,255,0.08)', borderRadius:8, padding:'8px 12px', fontSize:12.5, color:'var(--text2)', marginBottom:14 }}>
                    💡 Save {fmt(monthlySave, c)}/month to hit your goal on time
                  </div>
                )}

                {/* Add progress button */}
                {!g.is_completed && (
                  <button
                    className="btn btn-ghost btn-sm w-full"
                    onClick={() => setProgressGoal(g)}
                    style={{ fontSize:13 }}
                  >
                    + Add progress
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <GoalModal
          onClose={() => { setShowModal(false); setEditGoal(null); }}
          editGoal={editGoal}
          qc={qc}
        />
      )}
      {progressGoal && (
        <AddProgressModal
          goal={progressGoal}
          currency={c}
          onClose={() => setProgressGoal(null)}
          qc={qc}
        />
      )}
      {deleteId && (
        <ConfirmDialog
          title="Delete goal"
          message="This will permanently delete this savings goal and all its progress."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}

// ── Add Progress Modal ────────────────────────────────────
function AddProgressModal({ goal, currency, onClose, qc }) {
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();
  const current = parseFloat(goal.current_amount || 0);
  const target  = parseFloat(goal.target_amount);

  const onSubmit = async ({ amount }) => {
    const add    = parseFloat(amount);
    const newAmt = Math.min(current + add, target);
    const isDone = newAmt >= target;

    setLoading(true);
    try {
      await goalsAPI.update(goal.id, {
        name: goal.name, target_amount: goal.target_amount,
        current_amount: newAmt, target_date: goal.target_date,
        is_completed: isDone,
      });
      toast.success(isDone ? `🎉 Goal "${goal.name}" completed!` : `Progress updated! +${fmt(add, currency)}`);
      qc.invalidateQueries({ queryKey: ['goals'] });
      onClose();
    } catch { toast.error('Update failed'); }
    finally { setLoading(false); }
  };

  return (
    <Modal title={`Add progress — ${goal.name}`} onClose={onClose} size="sm">
      <div style={{ marginBottom:16, padding:'12px', background:'var(--bg3)', borderRadius:8 }}>
        <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:8 }}>
          <span style={{ color:'var(--text2)' }}>Current progress</span>
          <span style={{ fontFamily:'DM Mono', fontWeight:600 }}>{fmt(current, currency)} / {fmt(target, currency)}</span>
        </div>
        <div style={{ height:6, background:'var(--border)', borderRadius:3, overflow:'hidden' }}>
          <div style={{ height:'100%', borderRadius:3, background: goal.color || 'var(--accent)', width:`${Math.min(100, Math.round(current/target*100))}%` }} />
        </div>
        <div style={{ fontSize:11.5, color:'var(--text3)', marginTop:4 }}>
          {fmt(Math.max(0, target - current), currency)} remaining
        </div>
      </div>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-group">
          <label>Amount to add ({currency})</label>
          <input
            type="number"
            step="100"
            min="1"
            placeholder="5000"
            autoFocus
            {...register('amount', {
              required:'Amount required',
              min:{ value:1, message:'Must be at least 1' },
            })}
          />
          {errors.amount && <p className="error-msg">{errors.amount.message}</p>}
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={loading}>
            {loading ? 'Saving...' : 'Add progress'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Goal Modal ────────────────────────────────────────────
function GoalModal({ onClose, editGoal, qc }) {
  const [loading, setLoading] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState(editGoal?.icon || '🎯');
  const [selectedColor, setSelectedColor] = useState(editGoal?.color || '#6c63ff');

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: editGoal
      ? { name:editGoal.name, target_amount:editGoal.target_amount, current_amount:editGoal.current_amount||0, target_date:editGoal.target_date?.split('T')[0]||'' }
      : { current_amount:0 },
  });

  const COLORS = ['#6c63ff','#4ade80','#f59e0b','#f472b6','#38bdf8','#fb923c','#a78bfa','#60a5fa','#f87171','#34d399'];

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = {
        name:           data.name,
        target_amount:  parseFloat(data.target_amount),
        current_amount: parseFloat(data.current_amount) || 0,
        target_date:    data.target_date || null,
        icon:           selectedIcon,
        color:          selectedColor,
        is_completed:   parseFloat(data.current_amount) >= parseFloat(data.target_amount),
      };
      if (editGoal) {
        await goalsAPI.update(editGoal.id, payload);
        toast.success('Goal updated');
      } else {
        await goalsAPI.create(payload);
        toast.success('Goal created!');
      }
      qc.invalidateQueries({ queryKey: ['goals'] });
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save goal'); }
    finally { setLoading(false); }
  };

  return (
    <Modal title={editGoal ? 'Edit goal' : 'Create savings goal'} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-group">
          <label>Goal name *</label>
          <input placeholder="Buy a car, Emergency fund, Dream holiday..."
            {...register('name', { required:'Name required' })} />
          {errors.name && <p className="error-msg">{errors.name.message}</p>}
        </div>

        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Target amount *</label>
            <input type="number" step="1000" min="1" placeholder="100000"
              {...register('target_amount', { required:'Target required', min:{ value:1, message:'Must be > 0' } })} />
            {errors.target_amount && <p className="error-msg">{errors.target_amount.message}</p>}
          </div>
          <div>
            <label>Already saved</label>
            <input type="number" step="100" min="0" placeholder="0"
              {...register('current_amount', { min:0 })} />
          </div>
        </div>

        <div className="form-group">
          <label>Target date</label>
          <input type="date" {...register('target_date')} />
        </div>

        <div className="form-group">
          <label>Icon</label>
          <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
            {GOAL_ICONS.map(icon => (
              <button key={icon} type="button"
                onClick={() => setSelectedIcon(icon)}
                style={{
                  width:38, height:38, borderRadius:8, border: selectedIcon===icon ? '2px solid var(--accent)' : '1px solid var(--border)',
                  background: selectedIcon===icon ? 'rgba(108,99,255,0.15)' : 'var(--bg3)',
                  fontSize:18, cursor:'pointer', transition:'all .15s',
                }}>
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>Color</label>
          <div style={{ display:'flex', gap:8 }}>
            {COLORS.map(color => (
              <button key={color} type="button"
                onClick={() => setSelectedColor(color)}
                style={{
                  width:28, height:28, borderRadius:'50%', background:color, cursor:'pointer', border:'none',
                  outline: selectedColor===color ? `3px solid ${color}` : 'none',
                  outlineOffset:2, transition:'all .15s',
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ display:'flex', gap:10, marginTop:4 }}>
          <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={loading}>
            {loading ? 'Saving...' : editGoal ? 'Update goal' : 'Create goal'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
