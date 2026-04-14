import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { transactionsAPI, usersAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';

const STEPS = ['Welcome', 'First income', 'First expense', 'Set a budget', 'Done!'];

const EXPENSE_CATS = ['Food & dining','Transport','Rent','Shopping','Utilities','Health'];
const CURRENCIES   = [
  { value:'₹', label:'₹ Indian Rupee' },
  { value:'$', label:'$ US Dollar' },
  { value:'€', label:'€ Euro' },
  { value:'£', label:'£ British Pound' },
];

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

export default function OnboardingFlow({ onComplete }) {
  const { user, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [currency, setCurrency] = useState(user?.currency || '₹');

  const incomeForm  = useForm({ defaultValues: { amount: '', note: 'Monthly salary' } });
  const expenseForm = useForm({ defaultValues: { amount: '', category_name: 'Food & dining', note: '' } });
  const budgetNote  = useForm({ defaultValues: { category_name: 'Food & dining', monthly_limit: '' } });

  const next = () => setStep(s => s + 1);
  const skip = () => setStep(s => s + 1);

  const saveCurrency = async (c) => {
    setCurrency(c);
    try {
      await usersAPI.updateProfile({ ...user, currency: c });
      updateUser({ currency: c });
    } catch {}
  };

  const saveIncome = async (data) => {
    if (!data.amount) { next(); return; }
    setSaving(true);
    try {
      await transactionsAPI.create({
        type: 'income', amount: parseFloat(data.amount),
        category_name: 'Salary', date: todayStr(), note: data.note || 'Monthly salary',
      });
      toast.success('Income added!');
      next();
    } catch { toast.error('Failed to save, skipping'); next(); }
    finally { setSaving(false); }
  };

  const saveExpense = async (data) => {
    if (!data.amount) { next(); return; }
    setSaving(true);
    try {
      await transactionsAPI.create({
        type: 'expense', amount: parseFloat(data.amount),
        category_name: data.category_name, date: todayStr(), note: data.note || '',
      });
      toast.success('Expense added!');
      next();
    } catch { toast.error('Failed to save, skipping'); next(); }
    finally { setSaving(false); }
  };

  const finish = () => {
    localStorage.setItem('fintrack_onboarded', 'true');
    onComplete();
    navigate('/dashboard');
    toast.success(`Welcome to FinTrack, ${user?.name?.split(' ')[0]}! 🎉`);
  };

  const pct = Math.round((step / (STEPS.length - 1)) * 100);

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 2000, padding: 20,
    }}>
      <div style={{
        background: 'var(--card)', border: '1px solid var(--border2)',
        borderRadius: 20, width: '100%', maxWidth: 480,
        overflow: 'hidden',
      }}>
        {/* Progress bar */}
        <div style={{ height: 4, background: 'var(--bg3)' }}>
          <div style={{ height: '100%', background: 'var(--accent)', width: `${pct}%`, transition: 'width .4s ease' }} />
        </div>

        {/* Step indicator */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '16px 24px 0' }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{
              width: i === step ? 24 : 8, height: 8, borderRadius: 4,
              background: i <= step ? 'var(--accent)' : 'var(--bg3)',
              transition: 'all .3s',
            }} />
          ))}
        </div>

        <div style={{ padding: '24px 32px 32px' }}>

          {/* Step 0 — Welcome + currency */}
          {step === 0 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 56, marginBottom: 16 }}>👋</div>
              <h2 style={{ marginBottom: 8 }}>Welcome, {user?.name?.split(' ')[0] || 'there'}!</h2>
              <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 24, lineHeight: 1.7 }}>
                Let's set up your account in 2 minutes. We'll add your first transaction so your dashboard shows real data right away.
              </p>
              <div style={{ textAlign: 'left', marginBottom: 20 }}>
                <label style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>
                  Your currency
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {CURRENCIES.map(c => (
                    <button key={c.value} type="button"
                      onClick={() => saveCurrency(c.value)}
                      style={{
                        padding: '8px 14px', borderRadius: 8,
                        border: currency === c.value ? '2px solid var(--accent)' : '1px solid var(--border)',
                        background: currency === c.value ? 'rgba(108,99,255,0.12)' : 'var(--bg3)',
                        color: currency === c.value ? 'var(--accent)' : 'var(--text2)',
                        cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5,
                        transition: 'all .15s',
                      }}
                    >{c.label}</button>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary w-full btn-lg" onClick={next}>
                Let's get started →
              </button>
            </div>
          )}

          {/* Step 1 — First income */}
          {step === 1 && (
            <div>
              <div style={{ fontSize: 48, marginBottom: 12, textAlign: 'center' }}>💼</div>
              <h2 style={{ textAlign: 'center', marginBottom: 6 }}>Add your income</h2>
              <p style={{ color: 'var(--text2)', fontSize: 13.5, textAlign: 'center', marginBottom: 24 }}>
                What's your monthly take-home pay or main income source?
              </p>
              <form onSubmit={incomeForm.handleSubmit(saveIncome)}>
                <div className="form-group">
                  <label>Monthly income ({currency})</label>
                  <input
                    type="number" step="100" min="0" placeholder="e.g. 50000"
                    autoFocus
                    {...incomeForm.register('amount')}
                    style={{ fontSize: 20, height: 52, fontFamily: 'DM Mono, monospace' }}
                  />
                </div>
                <div className="form-group">
                  <label>Label</label>
                  <input placeholder="Monthly salary, Freelance, Business..." {...incomeForm.register('note')} />
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={skip}>
                    Skip for now
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                    {saving ? 'Saving...' : 'Add income →'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Step 2 — First expense */}
          {step === 2 && (
            <div>
              <div style={{ fontSize: 48, marginBottom: 12, textAlign: 'center' }}>🛒</div>
              <h2 style={{ textAlign: 'center', marginBottom: 6 }}>Add an expense</h2>
              <p style={{ color: 'var(--text2)', fontSize: 13.5, textAlign: 'center', marginBottom: 24 }}>
                What did you spend money on recently?
              </p>
              <form onSubmit={expenseForm.handleSubmit(saveExpense)}>
                <div className="form-row cols-2" style={{ marginBottom: 14 }}>
                  <div>
                    <label>Amount ({currency})</label>
                    <input
                      type="number" step="10" min="0" placeholder="e.g. 500"
                      autoFocus
                      {...expenseForm.register('amount')}
                      style={{ fontFamily: 'DM Mono, monospace' }}
                    />
                  </div>
                  <div>
                    <label>Category</label>
                    <select {...expenseForm.register('category_name')}>
                      {EXPENSE_CATS.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>What was it? <span style={{ color: 'var(--text3)' }}>(optional)</span></label>
                  <input placeholder="Groceries, Zomato, Netflix..." {...expenseForm.register('note')} />
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={skip}>Skip</button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                    {saving ? 'Saving...' : 'Add expense →'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Step 3 — Set a budget */}
          {step === 3 && (
            <div>
              <div style={{ fontSize: 48, marginBottom: 12, textAlign: 'center' }}>🎯</div>
              <h2 style={{ textAlign: 'center', marginBottom: 6 }}>Set your first budget</h2>
              <p style={{ color: 'var(--text2)', fontSize: 13.5, textAlign: 'center', marginBottom: 24 }}>
                A budget limit helps you stop overspending. You'll get an alert before you hit it.
              </p>
              <form onSubmit={budgetNote.handleSubmit(async (data) => {
                if (!data.monthly_limit) { next(); return; }
                setSaving(true);
                try {
                  const { budgetsAPI } = await import('@/services/api');
                  await budgetsAPI.create({
                    category_name: data.category_name,
                    monthly_limit: parseFloat(data.monthly_limit),
                    alert_at_percent: 80,
                  });
                  toast.success('Budget set!');
                  next();
                } catch { next(); }
                finally { setSaving(false); }
              })}>
                <div className="form-row cols-2" style={{ marginBottom: 14 }}>
                  <div>
                    <label>Category</label>
                    <select {...budgetNote.register('category_name')}>
                      {EXPENSE_CATS.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label>Monthly limit ({currency})</label>
                    <input
                      type="number" step="100" min="1" placeholder="e.g. 5000"
                      autoFocus
                      {...budgetNote.register('monthly_limit')}
                      style={{ fontFamily: 'DM Mono, monospace' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={skip}>Skip</button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                    {saving ? 'Saving...' : 'Set budget →'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Step 4 — Done */}
          {step === 4 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
              <h2 style={{ marginBottom: 8 }}>You're all set!</h2>
              <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 28, lineHeight: 1.7 }}>
                Your dashboard is ready. As you add more transactions, FinBot will give you smarter and smarter advice.
              </p>
              <div style={{ background: 'var(--bg3)', borderRadius: 12, padding: '16px 20px', marginBottom: 24, textAlign: 'left' }}>
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 10 }}>What to do next:</div>
                {[
                  '📊 Check your dashboard — your net worth is already there',
                  '💬 Ask FinBot — click the purple button (bottom right)',
                  '📥 Add more transactions to unlock insights',
                  '🎯 Set budgets for all your spending categories',
                ].map(tip => (
                  <div key={tip} style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 8 }}>{tip}</div>
                ))}
              </div>
              <button className="btn btn-primary w-full btn-lg" onClick={finish}>
                Go to my dashboard →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
