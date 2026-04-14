import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '@/store/authStore';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, flexDirection: 'column', textAlign: 'center',
    }}>
      {/* Decorative number */}
      <div style={{
        fontSize: 120, fontWeight: 800, letterSpacing: -6,
        color: 'transparent',
        WebkitTextStroke: '2px var(--border2)',
        lineHeight: 1, marginBottom: 24,
        fontFamily: 'DM Mono, monospace',
      }}>404</div>

      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 12 }}>Page not found</h1>
      <p style={{ color: 'var(--text2)', fontSize: 15, maxWidth: 380, lineHeight: 1.7, marginBottom: 32 }}>
        The page you're looking for doesn't exist or may have been moved.
      </p>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn btn-ghost" onClick={() => navigate(-1)}>
          ← Go back
        </button>
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          className="btn btn-primary"
        >
          {isAuthenticated ? 'Back to dashboard' : 'Go home'}
        </Link>
      </div>
    </div>
  );
}
