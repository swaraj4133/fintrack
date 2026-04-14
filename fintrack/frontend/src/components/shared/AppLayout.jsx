import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';
import styles from './AppLayout.module.css';
import { OfflineBanner } from './OfflineBanner';
import FinBot from './FinBot';
import OnboardingFlow from '@/pages/OnboardingFlow';

function useOnboarding() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  useEffect(() => {
    const done = localStorage.getItem('fintrack_onboarded');
    if (!done) setShowOnboarding(true);
  }, []);
  return [showOnboarding, () => setShowOnboarding(false)];
}

const NAV = [
  { to: '/dashboard',   label: 'Dashboard',    icon: GridIcon },
  { to: '/monthly',     label: 'Monthly',      icon: CalendarIcon },
  { label: 'TRACKING', divider: true },
  { to: '/expenses',    label: 'Expenses',      icon: DollarIcon },
  { to: '/budget',      label: 'Budget',        icon: WalletIcon },
  { to: '/debt',        label: 'Debt tracker',  icon: LinkIcon },
  { to: '/investments', label: 'Investments',   icon: TrendingIcon },
  { to: '/goals',       label: 'Goals',         icon: TargetIcon },
  { label: 'ACCOUNT', divider: true },
  { to: '/settings',    label: 'Settings',      icon: SettingsIcon },
];

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showOnboarding, completeOnboarding] = useOnboarding();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <div className={styles.shell}>
      {/* Mobile overlay */}
      {sidebarOpen && <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
        <div className={styles.logo}>
          <span className={styles.logoDot}>Fin</span>Track
        </div>

        <nav className={styles.nav}>
          {NAV.map((item, i) =>
            item.divider ? (
              <div key={i} className={styles.navSection}>{item.label}</div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon size={17} />
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        <div className={styles.userBox}>
          <div className={styles.avatar}>{user?.name?.[0]?.toUpperCase() || 'U'}</div>
          <div className={styles.userInfo}>
            <div className={styles.userName}>{user?.name || 'User'}</div>
            <div className={styles.userPlan}>{user?.plan === 'pro' ? '⭐ Pro' : 'Free plan'}</div>
          </div>
          <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">
            <LogoutIcon size={16} />
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <button className={styles.menuBtn} onClick={() => setSidebarOpen(!sidebarOpen)}>
            <MenuIcon size={20} />
          </button>
          <div className={styles.topRight}>
            <span className={styles.greeting}>Hello, {user?.name?.split(' ')[0] || 'there'} 👋</span>
          </div>
        </header>
        <OfflineBanner />
        <main className={styles.content}>
          <Outlet />
        </main>
        <FinBot />
        {showOnboarding && <OnboardingFlow onComplete={completeOnboarding} />}
      </div>
    </div>
  );
}

// ── Inline SVG icons ──────────────────────────────────────
const icon = (paths) => ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {paths}
  </svg>
);

const GridIcon     = icon(<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>);
const CalendarIcon = icon(<><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></>);
const DollarIcon   = icon(<><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></>);
const WalletIcon   = icon(<><path d="M21 12V7H5a2 2 0 010-4h14v4"/><path d="M3 5v14a2 2 0 002 2h16v-5"/><path d="M18 12a2 2 0 000 4h4v-4h-4z"/></>);
const LinkIcon     = icon(<><path d="M18 8h1a4 4 0 010 8h-1"/><path d="M6 8H5a4 4 0 000 8h1"/><path d="M6 12h12"/></>);
const TrendingIcon = icon(<><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></>);
const TargetIcon   = icon(<><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></>);
const SettingsIcon = icon(<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></>);
const LogoutIcon   = icon(<><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>);
const MenuIcon     = icon(<><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></>);
