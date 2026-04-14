import { useEffect } from 'react';

// ── Modal ─────────────────────────────────────────────────
export function Modal({ title, onClose, children, size = 'md' }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const maxWidths = { sm: 380, md: 480, lg: 600, xl: 720 };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal" style={{ maxWidth: maxWidths[size] || 480 }}>
        <div className="modal-header">
          <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: 24, lineHeight: 1, padding: '0 4px', display: 'flex', alignItems: 'center' }}
          >
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ── StatCard ──────────────────────────────────────────────
export function StatCard({ label, value, change, changeType = 'neutral', icon, color }) {
  const changeColors = {
    positive: 'var(--green)',
    negative: 'var(--red)',
    neutral:  'var(--text3)',
  };
  return (
    <div className="card-sm">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div className="stat-label">{label}</div>
        {icon && <div style={{ color: color || 'var(--text3)', fontSize: 18 }}>{icon}</div>}
      </div>
      <div className="stat-value" style={{ color: color || 'var(--text)', fontSize: 24 }}>
        {value}
      </div>
      {change && (
        <div className="stat-change" style={{ color: changeColors[changeType] || 'var(--text3)' }}>
          {change}
        </div>
      )}
    </div>
  );
}

// ── PageHeader ────────────────────────────────────────────
export function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
      <div>
        <h1 style={{ marginBottom: subtitle ? 4 : 0 }}>{title}</h1>
        {subtitle && <p style={{ color: 'var(--text2)', fontSize: 13.5, margin: 0 }}>{subtitle}</p>}
      </div>
      {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </div>
  );
}

// ── ProgressBar ───────────────────────────────────────────
export function ProgressBar({ value, max, color }) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));
  const barColor = color || (pct >= 90 ? 'var(--red)' : pct >= 70 ? 'var(--orange)' : 'var(--green)');
  return (
    <div className="progress-bar">
      <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
    </div>
  );
}

// ── EmptyState ────────────────────────────────────────────
export function EmptyState({ icon, title, message, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '44px 24px' }}>
      {icon && <div style={{ fontSize: 40, marginBottom: 14 }}>{icon}</div>}
      <h3 style={{ marginBottom: 8, color: 'var(--text)', fontSize: 15 }}>{title}</h3>
      {message && <p style={{ color: 'var(--text2)', fontSize: 13.5, marginBottom: action ? 20 : 0, lineHeight: 1.6 }}>{message}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

// ── LoadingSpinner ────────────────────────────────────────
export function Spinner({ size = 20 }) {
  return (
    <div
      className="spinner"
      style={{ width: size, height: size, borderWidth: size > 24 ? 3 : 2 }}
    />
  );
}

export function LoadingPage() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 320 }}>
      <Spinner size={36} />
    </div>
  );
}

// ── ConfirmDialog ─────────────────────────────────────────
export function ConfirmDialog({ title, message, onConfirm, onCancel, danger = true, confirmLabel = 'Confirm' }) {
  return (
    <Modal title={title} onClose={onCancel} size="sm">
      <p style={{ color: 'var(--text2)', marginBottom: 22, lineHeight: 1.6 }}>{message}</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

// ── Currency formatter ────────────────────────────────────
export function fmt(amount, currency = '₹') {
  const num = Number(amount);
  if (isNaN(num)) return `${currency}0`;
  const n = Math.abs(num);
  if (n >= 10000000) return `${currency}${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000)   return `${currency}${(n / 100000).toFixed(1)}L`;
  if (n >= 1000)     return `${currency}${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  return `${currency}${n.toFixed(n % 1 === 0 ? 0 : 2)}`;
}

// ── Category icons ────────────────────────────────────────
export const CAT_ICONS = {
  'Food & dining':'🍽', 'Transport':'🚗', 'Shopping':'🛍', 'Entertainment':'🎮',
  'Health':'💊', 'Utilities':'⚡', 'Education':'📚', 'Travel':'✈', 'Rent':'🏠', 'Other':'📌',
  'Salary':'💼', 'Freelance':'💻', 'Business':'📊', 'Investment':'📈', 'Gift':'🎁', 'Other income':'💰',
};

// ── Chart colours ─────────────────────────────────────────
export const CAT_COLORS = [
  '#6c63ff','#4ade80','#f59e0b','#f472b6','#38bdf8',
  '#fb923c','#a78bfa','#60a5fa','#34d399','#f87171',
];
