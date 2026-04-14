import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { usersAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';
import { Modal, ConfirmDialog } from '@/components/shared/UI';
import { usePageTitle } from '@/hooks';

export default function SettingsPage() {
  usePageTitle('Settings');
  const { user, updateUser, logout } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'profile');
  const [saving, setSaving]       = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  // Sync tab from URL params (so FinBot upgrade button works)
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  const profileForm = useForm({
    defaultValues: {
      name:            user?.name             || '',
      currency:        user?.currency         || '₹',
      timezone:        user?.timezone         || 'Asia/Kolkata',
      opening_balance: user?.opening_balance  || 0,
      mode:            user?.mode             || 'personal',
    },
  });

  const passForm = useForm();

  const saveProfile = async (data) => {
    setSaving(true);
    try {
      const res = await usersAPI.updateProfile(data);
      updateUser(res.data.data.user);
      toast.success('Profile saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (data) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSaving(true);
    try {
      await usersAPI.changePassword({
        currentPassword: data.currentPassword,
        newPassword:     data.newPassword,
      });
      toast.success('Password changed. Please log in again.');
      passForm.reset();
      // Force re-login since refresh tokens are cleared
      setTimeout(async () => { await logout(); navigate('/login'); }, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const TABS = [
    { id:'profile',  label:'Profile & preferences' },
    { id:'security', label:'Security' },
    { id:'plan',     label:'Plan & billing' },
  ];

  const CURRENCIES = [
    { value:'₹', label:'Indian Rupee (₹)' },
    { value:'$', label:'US Dollar ($)' },
    { value:'€', label:'Euro (€)' },
    { value:'£', label:'British Pound (£)' },
    { value:'¥', label:'Japanese Yen (¥)' },
    { value:'S$',label:'Singapore Dollar (S$)' },
    { value:'A$',label:'Australian Dollar (A$)' },
  ];

  return (
    <div className="page-content">
      <div style={{ marginBottom:24 }}>
        <h1>Settings</h1>
        <p style={{ color:'var(--text2)', fontSize:13.5, marginTop:4 }}>
          Manage your account preferences and security
        </p>
      </div>

      {/* Tab bar */}
      <div style={{ display:'flex', background:'var(--bg3)', borderRadius:10, padding:4, marginBottom:28, gap:4, maxWidth:480 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            style={{
              flex:1, padding:'8px 4px', borderRadius:8, border:'none', cursor:'pointer',
              fontFamily:'inherit', fontSize:12.5, fontWeight:500, transition:'all .15s',
              background: activeTab===t.id ? 'var(--card)' : 'transparent',
              color: activeTab===t.id ? 'var(--text)' : 'var(--text2)',
            }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Profile tab ── */}
      {activeTab === 'profile' && (
        <div className="grid-2" style={{ alignItems:'start' }}>
          <div className="card">
            <h3 style={{ marginBottom:20 }}>Profile settings</h3>
            <form onSubmit={profileForm.handleSubmit(saveProfile)}>
              <div className="form-group">
                <label>Full name</label>
                <input {...profileForm.register('name', { required:'Name required' })} />
                {profileForm.formState.errors.name && <p className="error-msg">{profileForm.formState.errors.name.message}</p>}
              </div>
              <div className="form-group">
                <label>Currency</label>
                <select {...profileForm.register('currency')}>
                  {CURRENCIES.map(cur => <option key={cur.value} value={cur.value}>{cur.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Default mode</label>
                <select {...profileForm.register('mode')}>
                  <option value="personal">Personal finance</option>
                  <option value="business">Business</option>
                </select>
              </div>
              <div className="form-group">
                <label>Opening / initial balance</label>
                <input type="number" step="100" {...profileForm.register('opening_balance', { min:0 })} />
                <p style={{ fontSize:11.5, color:'var(--text3)', marginTop:4 }}>
                  Your account balance before you started tracking in FinTrack
                </p>
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save profile'}
              </button>
            </form>
          </div>

          {/* Account info card */}
          <div className="card">
            <h3 style={{ marginBottom:18 }}>Account information</h3>
            {[
              { label:'Email',        value: user?.email },
              { label:'Plan',         value: user?.plan === 'pro' ? '⭐ Pro' : 'Free' },
              { label:'Member since', value: user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' }) : '—' },
              { label:'Email status', value: user?.email_verified ? '✓ Verified' : '⚠ Not verified' },
            ].map(row => (
              <div key={row.label} style={{ display:'flex', justifyContent:'space-between', padding:'12px 0', borderBottom:'1px solid var(--border)', fontSize:13.5 }}>
                <span style={{ color:'var(--text2)' }}>{row.label}</span>
                <span style={{ fontWeight:500 }}>{row.value}</span>
              </div>
            ))}

            <div style={{ marginTop:20 }}>
              <button
                className="btn btn-danger btn-sm"
                style={{ width:'100%' }}
                onClick={() => setShowDelete(true)}
              >
                Delete account
              </button>
              <p style={{ fontSize:11.5, color:'var(--text3)', textAlign:'center', marginTop:8 }}>
                This will permanently delete all your data
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Security tab ── */}
      {activeTab === 'security' && (
        <div style={{ maxWidth:480 }}>
          <div className="card">
            <h3 style={{ marginBottom:20 }}>Change password</h3>
            <form onSubmit={passForm.handleSubmit(changePassword)}>
              <div className="form-group">
                <label>Current password</label>
                <input type="password" placeholder="Your current password"
                  {...passForm.register('currentPassword', { required:'Current password required' })} />
                {passForm.formState.errors.currentPassword && <p className="error-msg">{passForm.formState.errors.currentPassword.message}</p>}
              </div>
              <div className="form-group">
                <label>New password</label>
                <input type="password" placeholder="Min 8 chars, uppercase + number"
                  {...passForm.register('newPassword', {
                    required:'New password required',
                    minLength:{ value:8, message:'Min 8 characters' },
                    pattern:{ value:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, message:'Must have uppercase, lowercase and a number' },
                  })} />
                {passForm.formState.errors.newPassword && <p className="error-msg">{passForm.formState.errors.newPassword.message}</p>}
              </div>
              <div className="form-group">
                <label>Confirm new password</label>
                <input type="password" placeholder="Repeat new password"
                  {...passForm.register('confirmPassword', { required:'Please confirm your new password' })} />
                {passForm.formState.errors.confirmPassword && <p className="error-msg">{passForm.formState.errors.confirmPassword.message}</p>}
              </div>
              <div style={{ background:'rgba(251,146,60,0.1)', border:'1px solid rgba(251,146,60,0.2)', borderRadius:8, padding:'10px 14px', fontSize:12.5, color:'var(--orange)', marginBottom:16 }}>
                ⚠ Changing your password will log you out of all sessions
              </div>
              <button type="submit" className="btn btn-primary w-full" disabled={saving}>
                {saving ? 'Changing password...' : 'Change password'}
              </button>
            </form>
          </div>

          {/* Active sessions info */}
          <div className="card" style={{ marginTop:16 }}>
            <h3 style={{ marginBottom:14 }}>Session security</h3>
            <p style={{ color:'var(--text2)', fontSize:13.5, marginBottom:16 }}>
              Your session is secured with a JWT access token that expires every 7 days. Refresh tokens are rotated on each use.
            </p>
            <button className="btn btn-ghost btn-sm" onClick={async () => {
              await logout();
              toast.success('Logged out of all sessions');
              navigate('/login');
            }}>
              Log out all sessions
            </button>
          </div>
        </div>
      )}

      {/* ── Plan tab ── */}
      {activeTab === 'plan' && (
        <div>
          <div className="grid-2" style={{ maxWidth:740 }}>
            {/* Free plan */}
            <div className="card" style={{ border: user?.plan !== 'pro' ? '2px solid var(--accent)' : '1px solid var(--border)' }}>
              {user?.plan !== 'pro' && (
                <div style={{ fontSize:11, fontWeight:600, color:'var(--accent)', marginBottom:12, textTransform:'uppercase', letterSpacing:1 }}>
                  Current plan
                </div>
              )}
              <h3 style={{ marginBottom:8 }}>Free</h3>
              <div style={{ fontSize:32, fontWeight:700, letterSpacing:-1, marginBottom:18 }}>
                ₹0<span style={{ fontSize:14, fontWeight:400, color:'var(--text2)' }}>/month</span>
              </div>
              {['Up to 50 transactions/month','3 budget categories','Basic charts & analytics','Ad-supported'].map(f => (
                <div key={f} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:10, fontSize:13.5 }}>
                  <span style={{ color:'var(--green)', flexShrink:0 }}>✓</span>
                  <span style={{ color:'var(--text2)' }}>{f}</span>
                </div>
              ))}
            </div>

            {/* Pro plan */}
            <div className="card" style={{ border: user?.plan === 'pro' ? '2px solid var(--accent)' : '1px solid var(--border)', position:'relative' }}>
              {user?.plan === 'pro' && (
                <div style={{ fontSize:11, fontWeight:600, color:'var(--accent)', marginBottom:12, textTransform:'uppercase', letterSpacing:1 }}>
                  Current plan
                </div>
              )}
              {user?.plan !== 'pro' && (
                <div style={{
                  position:'absolute', top:-12, right:20,
                  background:'var(--accent)', color:'#fff', borderRadius:20,
                  padding:'3px 14px', fontSize:11.5, fontWeight:600,
                }}>
                  Most popular
                </div>
              )}
              <h3 style={{ marginBottom:8 }}>⭐ Pro</h3>
              <div style={{ fontSize:32, fontWeight:700, letterSpacing:-1, marginBottom:18 }}>
                ₹399<span style={{ fontSize:14, fontWeight:400, color:'var(--text2)' }}>/month</span>
              </div>
              {[
                'Unlimited transactions',
                'Unlimited budget categories',
                'Advanced analytics & reports',
                'PDF export',
                'Bank statement import',
                'Business mode (P&L, GST)',
                'No ads — ever',
                'Priority support',
              ].map(f => (
                <div key={f} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:10, fontSize:13.5 }}>
                  <span style={{ color:'var(--accent)', flexShrink:0 }}>✓</span>
                  <span>{f}</span>
                </div>
              ))}
              {user?.plan !== 'pro' && (
                <button
                  className="btn btn-primary w-full"
                  style={{ marginTop:16 }}
                  onClick={async () => {
                    const key = import.meta.env.VITE_RAZORPAY_KEY;
                    if (!key) {
                      toast.error('Payment not configured yet. Set VITE_RAZORPAY_KEY in your .env');
                      return;
                    }
                    // Ensure Razorpay script is loaded
                    if (!window.Razorpay) {
                      await new Promise((res, rej) => {
                        const s = document.createElement('script');
                        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
                        s.onload = res; s.onerror = rej;
                        document.head.appendChild(s);
                      });
                    }
                    const rzp = new window.Razorpay({
                      key,
                      amount: 39900, // ₹399 in paise
                      currency: 'INR',
                      name: 'FinTrack',
                      description: 'Pro plan — Monthly',
                      image: '/favicon.svg',
                      prefill: { name: user?.name, email: user?.email },
                      theme: { color: '#6c63ff' },
                      handler: async (response) => {
                        try {
                          // Verify on backend and upgrade plan
                          await import('@/services/api').then(({ default: api }) =>
                            api.post('/subscriptions/verify', response)
                          );
                          updateUser({ plan: 'pro' });
                          toast.success('🎉 Welcome to Pro! All features unlocked.');
                          setActiveTab('profile');
                        } catch {
                          toast.error('Payment received but upgrade failed. Contact support.');
                        }
                      },
                      modal: {
                        ondismiss: () => toast('Payment cancelled', { icon: '💳' }),
                      },
                    });
                    rzp.open();
                  }}
                >
                  Upgrade to Pro — ₹399/mo
                </button>
              )}
            </div>
          </div>

          {/* Affiliate / earn section */}
          <div className="card" style={{ marginTop:20, maxWidth:740 }}>
            <h3 style={{ marginBottom:10 }}>Refer a friend & earn</h3>
            <p style={{ color:'var(--text2)', fontSize:13.5, marginBottom:14 }}>
              Share your referral link and earn ₹100 in credits for every friend who upgrades to Pro.
            </p>
            <div style={{ display:'flex', gap:10 }}>
              <input
                readOnly
                value={`https://fintrack.app/ref/${user?.id?.slice(0,8) || 'yourcode'}`}
                style={{ flex:1, background:'var(--bg3)', cursor:'text' }}
              />
              <button
                className="btn btn-secondary"
                onClick={() => {
                  navigator.clipboard.writeText(`https://fintrack.app/ref/${user?.id?.slice(0,8) || 'yourcode'}`);
                  toast.success('Referral link copied!');
                }}
              >
                Copy link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete account confirmation */}
      {showDelete && (
        <DeleteAccountModal
          onClose={() => setShowDelete(false)}
          onDeleted={async () => {
            await logout();
            navigate('/');
          }}
        />
      )}
    </div>
  );
}

function DeleteAccountModal({ onClose, onDeleted }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [typed, setTyped]       = useState('');

  const handleDelete = async () => {
    if (!password) { toast.error('Enter your password to confirm'); return; }
    setLoading(true);
    try {
      await usersAPI.deleteAccount({ password });
      toast.success('Account deleted. Goodbye!');
      onDeleted();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Incorrect password or failed');
    } finally {
      setLoading(false);
    }
  };

  const CONFIRM_PHRASE = 'DELETE MY ACCOUNT';
  const canDelete = typed === CONFIRM_PHRASE && password.length >= 1;

  return (
    <Modal title="Delete account" onClose={onClose} size="sm">
      <div style={{ background:'rgba(248,113,113,0.1)', border:'1px solid rgba(248,113,113,0.2)', borderRadius:8, padding:'12px 14px', marginBottom:18, fontSize:13.5, color:'var(--red)' }}>
        ⚠ This will permanently delete your account, all transactions, budgets, and data. <strong>This cannot be undone.</strong>
      </div>

      <div className="form-group">
        <label>Type <strong>{CONFIRM_PHRASE}</strong> to confirm</label>
        <input
          value={typed}
          onChange={e => setTyped(e.target.value)}
          placeholder={CONFIRM_PHRASE}
        />
      </div>

      <div className="form-group">
        <label>Enter your password</label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Your current password"
        />
      </div>

      <div style={{ display:'flex', gap:10 }}>
        <button className="btn btn-ghost" style={{ flex:1 }} onClick={onClose}>Cancel</button>
        <button
          className="btn btn-danger"
          style={{ flex:2 }}
          disabled={!canDelete || loading}
          onClick={handleDelete}
        >
          {loading ? 'Deleting...' : 'Delete my account'}
        </button>
      </div>
    </Modal>
  );
}
