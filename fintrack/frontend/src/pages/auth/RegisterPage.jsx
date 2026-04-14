import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import useAuthStore from '@/store/authStore';
import { authAPI } from '@/services/api';
import styles from './Auth.module.css';

// ══════════════════════════════════════════════════════════
// REGISTER PAGE
// ══════════════════════════════════════════════════════════
export function RegisterPage() {
  const { register: registerUser, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const [showPass, setShowPass] = useState(false);

  const onSubmit = async (data) => {
    const result = await registerUser({ name: data.name, email: data.email, password: data.password });
    if (result.success) {
      toast.success('Account created! Welcome to FinTrack 🎉');
      navigate('/dashboard');
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authCard}>
        <div className={styles.authLogo}>Fin<span>Track</span></div>
        <h2 className={styles.authTitle}>Create account</h2>
        <p className={styles.authSub}>Start tracking your finances today</p>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label>Full name</label>
            <input placeholder="John Doe" {...register('name', { required: 'Name required', minLength: { value: 2, message: 'Min 2 chars' } })} />
            {errors.name && <p className="error-msg">{errors.name.message}</p>}
          </div>
          <div className="form-group">
            <label>Email address</label>
            <input type="email" placeholder="you@example.com" {...register('email', { required: 'Email required', pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' } })} />
            {errors.email && <p className="error-msg">{errors.email.message}</p>}
          </div>
          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showPass ? 'text' : 'password'} placeholder="Min 8 chars, uppercase + number" style={{ paddingRight: 44 }}
                {...register('password', { required: 'Password required', minLength: { value: 8, message: 'Min 8 chars' }, pattern: { value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, message: 'Need uppercase, lowercase and a number' } })} />
              <button type="button" onClick={() => setShowPass(!showPass)} className={styles.eyeBtn}>{showPass ? '🙈' : '👁'}</button>
            </div>
            {errors.password && <p className="error-msg">{errors.password.message}</p>}
          </div>
          <div className="form-group">
            <label>Confirm password</label>
            <input type="password" placeholder="Repeat password" {...register('confirm', { required: 'Confirm your password', validate: (v) => v === watch('password') || 'Passwords do not match' })} />
            {errors.confirm && <p className="error-msg">{errors.confirm.message}</p>}
          </div>
          <button type="submit" className="btn btn-primary w-full btn-lg" disabled={isLoading}>
            {isLoading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className={styles.authSwitch}>
          Already have an account? <Link to="/login" className={styles.authLink}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// FORGOT PASSWORD PAGE
// ══════════════════════════════════════════════════════════
export function ForgotPasswordPage() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async ({ email }) => {
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authCard}>
        <div className={styles.authLogo}>Fin<span>Track</span></div>
        {sent ? (
          <>
            <div style={{ fontSize: 44, marginBottom: 16, textAlign: 'center' }}>📧</div>
            <h2 className={styles.authTitle}>Check your email</h2>
            <p style={{ color: 'var(--text2)', marginBottom: 24, fontSize: 14 }}>We've sent a reset link if that email is registered.</p>
            <Link to="/login" className="btn btn-secondary w-full" style={{ textDecoration: 'none', display: 'flex', justifyContent: 'center' }}>
              Back to login
            </Link>
          </>
        ) : (
          <>
            <h2 className={styles.authTitle}>Forgot password</h2>
            <p className={styles.authSub}>Enter your email and we'll send a reset link</p>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="form-group">
                <label>Email address</label>
                <input type="email" placeholder="you@example.com" {...register('email', { required: 'Email required', pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' } })} />
                {errors.email && <p className="error-msg">{errors.email.message}</p>}
              </div>
              <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                {loading ? 'Sending...' : 'Send reset link'}
              </button>
            </form>
            <p className={styles.authSwitch}><Link to="/login" className={styles.authLink}>← Back to login</Link></p>
          </>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// RESET PASSWORD PAGE
// ══════════════════════════════════════════════════════════
export function ResetPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const token = new URLSearchParams(window.location.search).get('token');

  const onSubmit = async ({ password }) => {
    if (!token) { toast.error('Invalid reset link'); return; }
    setLoading(true);
    try {
      await authAPI.resetPassword({ token, password });
      setDone(true);
      toast.success('Password reset successfully!');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed. Link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authCard}>
        <div className={styles.authLogo}>Fin<span>Track</span></div>
        {done ? (
          <>
            <div style={{ fontSize: 44, marginBottom: 16, textAlign: 'center' }}>✅</div>
            <h2 className={styles.authTitle}>Password reset!</h2>
            <p style={{ color: 'var(--text2)', fontSize: 14 }}>Redirecting to login...</p>
          </>
        ) : (
          <>
            <h2 className={styles.authTitle}>Reset password</h2>
            <p className={styles.authSub}>Enter your new password below</p>
            {!token && (
              <div style={{ background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 8, padding: '10px 14px', color: 'var(--red)', fontSize: 13, marginBottom: 16 }}>
                ⚠ Invalid or missing reset token. Please request a new link.
              </div>
            )}
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="form-group">
                <label>New password</label>
                <input type="password" placeholder="Min 8 chars, uppercase + number"
                  {...register('password', { required: 'Password required', minLength: { value: 8, message: 'Min 8 chars' }, pattern: { value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, message: 'Need uppercase, lowercase and a number' } })} />
                {errors.password && <p className="error-msg">{errors.password.message}</p>}
              </div>
              <div className="form-group">
                <label>Confirm new password</label>
                <input type="password" placeholder="Repeat new password"
                  {...register('confirm', { required: 'Confirm your password', validate: (v) => v === watch('password') || 'Passwords do not match' })} />
                {errors.confirm && <p className="error-msg">{errors.confirm.message}</p>}
              </div>
              <button type="submit" className="btn btn-primary w-full" disabled={loading || !token}>
                {loading ? 'Resetting...' : 'Reset password'}
              </button>
            </form>
            <p className={styles.authSwitch}><Link to="/forgot-password" className={styles.authLink}>Request a new link</Link></p>
          </>
        )}
      </div>
    </div>
  );
}

export default RegisterPage;
