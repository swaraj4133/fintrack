import { Link } from 'react-router-dom';

const FEATURES = [
  { icon: '💸', title: 'Expense tracking',     desc: 'Log every transaction with categories, notes, and receipts.' },
  { icon: '🎯', title: 'Smart budgeting',       desc: 'Set monthly limits and get alerts before you overspend.' },
  { icon: '💳', title: 'Debt tracker',          desc: 'Track EMIs, interest rates, and payoff timelines.' },
  { icon: '📈', title: 'Investment portfolio',  desc: 'Stocks, mutual funds, crypto, gold — all in one place.' },
  { icon: '🏢', title: 'Business mode',         desc: 'P&L, GST tagging, vendor expenses for business owners.' },
  { icon: '📊', title: 'Rich analytics',        desc: 'Charts, monthly reports, net worth — exported as PDF.' },
];

const PLANS = [
  { name: 'Free', price: '₹0', period: '/mo', features: ['50 transactions/mo', '3 budget categories', 'Basic charts', 'Ad-supported'], cta: 'Get started free', primary: false },
  { name: 'Pro', price: '₹399', period: '/mo', features: ['Unlimited transactions', 'All budget categories', 'Advanced analytics', 'PDF export', 'Bank sync', 'No ads', 'Priority support'], cta: 'Start Pro free trial', primary: true },
];

export default function LandingPage() {
  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', color: 'var(--text)' }}>
      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 5%', height: 64, borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--bg)', zIndex: 100 }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>Fin<span style={{ color: 'var(--accent)' }}>Track</span></div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Link to="/login"    className="btn btn-ghost btn-sm">Sign in</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get started free</Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ textAlign: 'center', padding: '100px 5% 80px', maxWidth: 800, margin: '0 auto' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(108,99,255,0.15)', border: '1px solid rgba(108,99,255,0.3)', borderRadius: 20, padding: '5px 14px', fontSize: 12.5, color: 'var(--accent)', marginBottom: 24 }}>
          ✨ Personal &amp; Business Finance Tracker
        </div>
        <h1 style={{ fontSize: 52, fontWeight: 700, lineHeight: 1.15, letterSpacing: -1.5, marginBottom: 22 }}>
          Your money,<br />
          <span style={{ color: 'var(--accent)' }}>fully in control</span>
        </h1>
        <p style={{ fontSize: 18, color: 'var(--text2)', lineHeight: 1.7, marginBottom: 36, maxWidth: 560, margin: '0 auto 36px' }}>
          Track expenses, set budgets, manage debt, and grow your investments — all in one clean dashboard.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-lg" style={{ fontSize: 15 }}>Start for free →</Link>
          <Link to="/login"    className="btn btn-secondary btn-lg" style={{ fontSize: 15 }}>Sign in</Link>
        </div>
        <p style={{ color: 'var(--text3)', fontSize: 12.5, marginTop: 16 }}>No credit card required · Free plan forever available</p>
      </section>

      {/* Features */}
      <section style={{ padding: '80px 5%', maxWidth: 1100, margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: -0.5, marginBottom: 12 }}>Everything you need</h2>
        <p style={{ textAlign: 'center', color: 'var(--text2)', marginBottom: 52, fontSize: 16 }}>Built for both personal finance and small business owners</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          {FEATURES.map(f => (
            <div key={f.title} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 16, padding: '24px' }}>
              <div style={{ fontSize: 30, marginBottom: 14 }}>{f.icon}</div>
              <h3 style={{ marginBottom: 8, fontSize: 16 }}>{f.title}</h3>
              <p style={{ color: 'var(--text2)', fontSize: 13.5, lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section style={{ padding: '80px 5%', maxWidth: 800, margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: -0.5, marginBottom: 12 }}>Simple pricing</h2>
        <p style={{ textAlign: 'center', color: 'var(--text2)', marginBottom: 52, fontSize: 16 }}>Start free, upgrade when you need more</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {PLANS.map(p => (
            <div key={p.name} style={{ background: 'var(--card)', border: p.primary ? '2px solid var(--accent)' : '1px solid var(--border)', borderRadius: 18, padding: 28, position: 'relative' }}>
              {p.primary && <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: 'var(--accent)', color: '#fff', borderRadius: 20, padding: '3px 14px', fontSize: 11.5, fontWeight: 600, whiteSpace: 'nowrap' }}>Most popular</div>}
              <h3 style={{ marginBottom: 8 }}>{p.name}</h3>
              <div style={{ fontSize: 36, fontWeight: 700, marginBottom: 20 }}>{p.price}<span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text2)' }}>{p.period}</span></div>
              {p.features.map(f => (
                <div key={f} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, fontSize: 13.5 }}>
                  <span style={{ color: 'var(--green)' }}>✓</span>
                  <span style={{ color: 'var(--text2)' }}>{f}</span>
                </div>
              ))}
              <Link to="/register" className={`btn ${p.primary ? 'btn-primary' : 'btn-secondary'} w-full`} style={{ marginTop: 20, display: 'flex', textDecoration: 'none', justifyContent: 'center' }}>
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '32px 5%', textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>
        <div style={{ marginBottom: 8, fontSize: 16, fontWeight: 600, color: 'var(--text2)' }}>Fin<span style={{ color: 'var(--accent)' }}>Track</span></div>
        &copy; {new Date().getFullYear()} FinTrack. Personal &amp; business finance made simple.
      </footer>
    </div>
  );
}
