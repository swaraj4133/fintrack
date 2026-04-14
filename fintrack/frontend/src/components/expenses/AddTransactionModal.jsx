import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { transactionsAPI } from '@/services/api';
import { Modal } from '@/components/shared/UI';

const EXPENSE_CATS = [
  'Food & dining','Transport','Shopping','Entertainment',
  'Health','Utilities','Education','Travel','Rent','Other',
];
const INCOME_CATS = [
  'Salary','Freelance','Business','Investment','Gift','Other income',
];

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

export default function AddTransactionModal({ onClose, onSuccess, editTx }) {
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: editTx
      ? { type: editTx.type, amount: editTx.amount, category_name: editTx.category_name, date: editTx.date, note: editTx.note || '', account: editTx.account || 'default' }
      : { type: 'expense', date: todayStr(), account: 'default', category_name: EXPENSE_CATS[0] },
  });

  const type = watch('type');
  const cats = type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  // Reset category when type switches (only for new transactions)
  useEffect(() => {
    if (!editTx) {
      setValue('category_name', type === 'income' ? INCOME_CATS[0] : EXPENSE_CATS[0]);
    }
  }, [type, editTx, setValue]);

  const invalidateAll = () => {
    ['transactions','dashboard','net-worth','monthly','budgets'].forEach(key =>
      qc.invalidateQueries({ queryKey: [key] })
    );
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = { ...data, amount: parseFloat(data.amount) };
      if (editTx) {
        await transactionsAPI.update(editTx.id, payload);
        toast.success('Transaction updated');
      } else {
        await transactionsAPI.create(payload);
        toast.success('Transaction added');
      }
      invalidateAll();
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={editTx ? 'Edit transaction' : 'Add transaction'} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>

        {/* Type toggle */}
        <div style={{ display:'flex', background:'var(--bg3)', borderRadius:10, padding:4, marginBottom:20, gap:4 }}>
          {[
            { val:'expense', label:'↓ Expense', activeColor:'var(--red)' },
            { val:'income',  label:'↑ Income',  activeColor:'var(--blue)' },
          ].map(t => (
            <button key={t.val} type="button"
              onClick={() => setValue('type', t.val)}
              style={{
                flex:1, padding:'8px 0', borderRadius:8, border:'none', cursor:'pointer',
                fontFamily:'inherit', fontSize:13.5, fontWeight: type===t.val ? 600 : 400,
                transition:'all .15s',
                background: type===t.val ? `${t.activeColor}22` : 'transparent',
                color: type===t.val ? t.activeColor : 'var(--text2)',
              }}>
              {t.label}
            </button>
          ))}
        </div>
        <input type="hidden" {...register('type')} />

        <div className="form-row cols-2" style={{ marginBottom:14 }}>
          <div>
            <label>Amount *</label>
            <input type="number" step="0.01" min="0.01" placeholder="0.00"
              {...register('amount', { required:'Amount required', min:{ value:0.01, message:'Must be > 0' } })} />
            {errors.amount && <p className="error-msg">{errors.amount.message}</p>}
          </div>
          <div>
            <label>Date *</label>
            <input type="date" {...register('date', { required:'Date required' })} />
            {errors.date && <p className="error-msg">{errors.date.message}</p>}
          </div>
        </div>

        <div className="form-group">
          <label>Category *</label>
          <select {...register('category_name', { required:'Category required' })}>
            {cats.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label>Note <span style={{ color:'var(--text3)', fontWeight:400 }}>(optional)</span></label>
          <input placeholder="What was this for?" {...register('note')} />
        </div>

        <div className="form-group">
          <label>Account</label>
          <select {...register('account')}>
            <option value="default">Default account</option>
            <option value="savings">Savings account</option>
            <option value="credit_card">Credit card</option>
            <option value="cash">Cash</option>
            <option value="wallet">Digital wallet</option>
          </select>
        </div>

        <div style={{ display:'flex', gap:10, marginTop:6 }}>
          <button type="button" className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={loading}>
            {loading ? 'Saving...' : editTx ? 'Save changes' : 'Add transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
