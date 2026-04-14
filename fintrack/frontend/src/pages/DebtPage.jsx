import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { debtsAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { Modal, PageHeader, StatCard, ProgressBar, LoadingPage, EmptyState, ConfirmDialog, fmt } from '@/components/shared/UI';
import { usePageTitle } from '@/hooks';

export default function DebtPage() {
  usePageTitle('Debt tracker');
  const { user } = useAuthStore();
  const c = user?.currency || '₹';
  const qc = useQueryClient();

  const [showModal, setShowModal] = useState(false);
  const [editDebt, setEditDebt]   = useState(null);
  const [deleteId, setDeleteId]   = useState(null);
  const [payingId, setPayingId]   = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['debts'],
    queryFn: () => debtsAPI.getAll().then(r => r.data.data),
  });

  const debts = data?.debts || [];
  const totalDebt  = debts.reduce((a, d) => a + parseFloat(d.remaining_amount || 0), 0);
  const totalEMI   = debts.filter(d => !d.is_paid).reduce((a, d) => a + parseFloat(d.monthly_emi || 0), 0);
  const activeDebts= debts.filter(d => !d.is_paid).length;
  const cleared    = debts.filter(d => d.is_paid).length;

  const openEdit = (d) => { setEditDebt(d); setShowModal(true); };
  const openAdd  = () => { setEditDebt(null); setShowModal(true); };

  const handlePayEMI = async (id) => {
    setPayingId(id);
    try {
      await debtsAPI.payEMI(id);
      toast.success('EMI payment recorded!');
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['net-worth'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setPayingId(null);
    }
  };

  const handleDelete = async () => {
    try {
      await debtsAPI.delete(deleteId);
      toast.success('Debt removed');
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['net-worth'] });
    } catch { toast.error('Failed to delete'); }
    finally { setDeleteId(null); }
  };

  if (isLoading) return <LoadingPage />;

  return (
    <div className="page-content">
      <PageHeader
        title="Debt tracker"
        subtitle="Track your loans, EMIs and path to debt freedom"
        action={<button className="btn btn-primary" onClick={openAdd}>+ Add debt</button>}
      />

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <StatCard label="Total debt remaining" value={fmt(totalDebt, c)} color="var(--red)" />
        <StatCard label="Monthly EMI total"    value={fmt(totalEMI, c) + '/mo'} color="var(--orange)" />
        <StatCard label="Active debts"         value={activeDebts} />
        <StatCard label="Debts cleared"        value={cleared} color="var(--green)"
          change={cleared > 0 ? '🎉 Great job!' : 'Pay off to see here'}
          changeType={cleared > 0 ? 'positive' : 'neutral'}
        />
      </div>

      {!debts.length ? (
        <div className="card">
          <EmptyState
            icon="🎉"
            title="No debts tracked"
            message="Add your loans and EMIs to track your payoff progress and stay motivated"
            action={<button className="btn btn-primary" onClick={openAdd}>Add first debt</button>}
          />
        </div>
      ) : (
        debts.map(d => {
          const rem  = parseFloat(d.remaining_amount || 0);
          const tot  = parseFloat(d.total_amount);
          const emi  = parseFloat(d.monthly_emi || 0);
          const pct  = tot > 0 ? Math.round((1 - rem / tot) * 100) : 100;
          const months = emi > 0 && rem > 0 ? Math.ceil(rem / emi) : 0;
          const totalInterest = emi > 0 && months > 0
            ? Math.round(emi * months - rem)
            : 0;

          return (
            <div key={d.id} className="card" style={{ marginBottom: 14 }}>
              {/* Header */}
              <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:14, gap:12, flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                    <span style={{ fontWeight:600, fontSize:15 }}>{d.name}</span>
                    {d.is_paid && <span className="badge badge-green">Cleared! 🎉</span>}
                    {!d.is_paid && parseFloat(d.interest_rate) > 0 && (
                      <span className="badge badge-orange" style={{ fontSize:10 }}>
                        {d.interest_rate}% p.a.
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize:12.5, color:'var(--text3)', marginTop:4 }}>
                    {d.lender && `${d.lender} · `}
                    {fmt(emi, c)}/mo EMI
                    {months > 0 && ` · ~${months} months to clear`}
                    {totalInterest > 0 && ` · Est. interest: ${fmt(totalInterest, c)}`}
                  </div>
                </div>

                <div style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:22, fontWeight:700, color:'var(--red)', fontFamily:'DM Mono' }}>
                      {fmt(rem, c)}
                    </div>
                    <div style={{ fontSize:11, color:'var(--text3)' }}>
                      of {fmt(tot, c)} total
                    </div>
                  </div>

                  {!d.is_paid && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handlePayEMI(d.id)}
                      disabled={payingId === d.id}
                      style={{ minWidth: 80 }}
                    >
                      {payingId === d.id ? '...' : 'Pay EMI'}
                    </button>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={() => openEdit(d)}
                    style={{ padding:'6px 10px' }} title="Edit">✏</button>
                  <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(d.id)}
                    style={{ padding:'6px 10px' }} title="Delete">×</button>
                </div>
              </div>

              {/* Progress bar */}
              <ProgressBar value={tot - rem} max={tot} color="var(--green)" />
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--text3)', marginTop:6 }}>
                <span>{pct}% paid off ({fmt(tot - rem, c)})</span>
                <span style={{ color: rem > 0 ? 'var(--text3)' : 'var(--green)' }}>
                  {rem > 0 ? `${fmt(rem, c)} remaining` : 'Fully paid! ✓'}
                </span>
              </div>
            </div>
          );
        })
      )}

      {showModal && (
        <DebtModal
          onClose={() => { setShowModal(false); setEditDebt(null); }}
          editDebt={editDebt}
          qc={qc}
        />
      )}
      {deleteId && (
        <ConfirmDialog
          title="Remove debt"
          message="This will permanently remove this debt record. This cannot be undone."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}

function DebtModal({ onClose, editDebt, qc }) {
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: editDebt
      ? {
          name: editDebt.name,
          lender: editDebt.lender || '',
          total_amount: editDebt.total_amount,
          remaining_amount: editDebt.remaining_amount,
          monthly_emi: editDebt.monthly_emi,
          interest_rate: editDebt.interest_rate,
          start_date: editDebt.start_date?.split('T')[0] || '',
          end_date: editDebt.end_date?.split('T')[0] || '',
          debt_type: editDebt.debt_type || 'personal',
          notes: editDebt.notes || '',
        }
      : { interest_rate: 0, monthly_emi: 0, debt_type: 'personal' },
  });

  const totalAmount = parseFloat(watch('total_amount') || 0);
  const monthlyEMI  = parseFloat(watch('monthly_emi') || 0);
  const interestRate= parseFloat(watch('interest_rate') || 0);

  // Show payoff estimate in modal
  const estMonths = monthlyEMI > 0 && totalAmount > 0
    ? Math.ceil(totalAmount / monthlyEMI) : 0;

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = {
        ...data,
        total_amount:     parseFloat(data.total_amount),
        remaining_amount: parseFloat(data.remaining_amount) || parseFloat(data.total_amount),
        monthly_emi:      parseFloat(data.monthly_emi) || 0,
        interest_rate:    parseFloat(data.interest_rate) || 0,
      };
      if (editDebt) {
        await debtsAPI.update(editDebt.id, payload);
        toast.success('Debt updated');
      } else {
        await debtsAPI.create(payload);
        toast.success('Debt added');
      }
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['net-worth'] });
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save debt');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={editDebt ? 'Edit debt / loan' : 'Add debt / loan'} onClose={onClose} size="lg">
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Loan / debt name *</label>
            <input placeholder="Home loan, Car EMI, Personal loan..."
              {...register('name', { required:'Name required' })} />
            {errors.name && <p className="error-msg">{errors.name.message}</p>}
          </div>
          <div>
            <label>Lender / bank</label>
            <input placeholder="HDFC Bank, LIC, SBI..." {...register('lender')} />
          </div>
        </div>

        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Total loan amount *</label>
            <input type="number" step="1000" min="1" placeholder="500000"
              {...register('total_amount', { required:'Total amount required', min:{ value:1, message:'Must be > 0' } })} />
            {errors.total_amount && <p className="error-msg">{errors.total_amount.message}</p>}
          </div>
          <div>
            <label>Remaining amount</label>
            <input type="number" step="100" min="0" placeholder="Leave blank if new loan"
              {...register('remaining_amount', { min:0 })} />
            <p style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>Leave blank = same as total</p>
          </div>
        </div>

        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Monthly EMI</label>
            <input type="number" step="100" min="0" placeholder="10000"
              {...register('monthly_emi', { min:0 })} />
          </div>
          <div>
            <label>Interest rate (% p.a.)</label>
            <input type="number" step="0.1" min="0" max="100" placeholder="8.5"
              {...register('interest_rate', { min:0, max:100 })} />
          </div>
        </div>

        {/* Payoff estimate */}
        {estMonths > 0 && (
          <div style={{ background:'rgba(108,99,255,0.1)', border:'1px solid rgba(108,99,255,0.2)', borderRadius:8, padding:'10px 14px', marginBottom:14, fontSize:13 }}>
            💡 Estimated payoff: <strong>{estMonths} months</strong> ({Math.ceil(estMonths/12)} years) at this EMI
          </div>
        )}

        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Start date</label>
            <input type="date" {...register('start_date')} />
          </div>
          <div>
            <label>End date (target)</label>
            <input type="date" {...register('end_date')} />
          </div>
        </div>

        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Debt type</label>
            <select {...register('debt_type')}>
              <option value="personal">Personal loan</option>
              <option value="home">Home loan</option>
              <option value="car">Car loan</option>
              <option value="education">Education loan</option>
              <option value="credit_card">Credit card</option>
              <option value="business">Business loan</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label>Notes</label>
            <input placeholder="Any notes..." {...register('notes')} />
          </div>
        </div>

        <div style={{ display:'flex', gap:10 }}>
          <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={loading}>
            {loading ? 'Saving...' : editDebt ? 'Update debt' : 'Add debt'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
