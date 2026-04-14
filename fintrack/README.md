# FinTrack — Personal & Business Finance Tracker

A production-ready, full-stack finance tracking application with React 18 frontend, Node.js/Express backend, PostgreSQL database, JWT authentication, real-time analytics, PDF export, and built-in monetization infrastructure.

---

## Quick start (3 commands)

```bash
# 1. Copy environment files and edit with your credentials
make setup
# Edit backend/.env — set DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET

# 2. Install all dependencies + run migrations + seed demo data
make install && make migrate && make seed

# 3. Start both servers
make dev
```

Open **http://localhost:3000** — log in with `demo@fintrack.app` / `Demo@1234`

---

## Full project structure

```
fintrack/
├── Makefile                          ← All commands (make help)
├── docker-compose.yml                ← One-command Docker stack
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js           ← PostgreSQL connection pool
│   │   │   ├── migrate.js            ← Create all 9 tables
│   │   │   └── seed.js               ← Demo data (user + 3mo transactions)
│   │   │
│   │   ├── controllers/
│   │   │   ├── authController.js     ← Register/Login/Refresh/Forgot/Reset
│   │   │   ├── transactionController.js  ← CRUD + pagination + CSV export
│   │   │   ├── analyticsController.js    ← Dashboard/Monthly/NetWorth/Cashflow
│   │   │   ├── resourceControllers.js   ← Budget/Debt/Investment/Goals
│   │   │   └── userController.js     ← Profile/Password/Delete
│   │   │
│   │   ├── middleware/
│   │   │   ├── auth.js               ← JWT protect + requirePro guards
│   │   │   ├── errorHandler.js       ← Global error + 404 handler
│   │   │   └── validate.js           ← express-validator rule sets
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.js               ← /api/auth/*
│   │   │   ├── transactions.js       ← /api/transactions/*
│   │   │   ├── budgets.js            ← /api/budgets/*
│   │   │   ├── debts.js              ← /api/debts/* + /:id/pay-emi
│   │   │   ├── investments.js        ← /api/investments/*
│   │   │   ├── goals.js              ← /api/goals/*
│   │   │   ├── analytics.js          ← /api/analytics/*
│   │   │   ├── users.js              ← /api/users/*
│   │   │   └── subscriptions.js      ← /api/subscriptions/*
│   │   │
│   │   ├── services/
│   │   │   └── emailService.js       ← Nodemailer HTML templates
│   │   │
│   │   └── utils/
│   │       └── logger.js             ← Winston (file + console)
│   │
│   ├── server.js                     ← Express app entry point
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
│
└── frontend/
    ├── public/
    │   ├── favicon.svg
    │   ├── manifest.json             ← PWA manifest
    │   └── robots.txt
    │
    ├── src/
    │   ├── components/
    │   │   ├── shared/
    │   │   │   ├── AppLayout.jsx     ← Sidebar + topbar shell
    │   │   │   ├── AppLayout.module.css
    │   │   │   ├── UI.jsx            ← Modal, StatCard, EmptyState, ProgressBar…
    │   │   │   ├── Skeletons.jsx     ← Skeleton loading components
    │   │   │   └── OfflineBanner.jsx ← "You're offline" notice
    │   │   └── expenses/
    │   │       └── AddTransactionModal.jsx
    │   │
    │   ├── hooks/
    │   │   └── index.js              ← useDebounce, usePageTitle, useLocalStorage…
    │   │
    │   ├── pages/
    │   │   ├── auth/
    │   │   │   ├── LoginPage.jsx
    │   │   │   ├── RegisterPage.jsx  ← Also exports Forgot + Reset page
    │   │   │   ├── ForgotPasswordPage.jsx
    │   │   │   └── ResetPasswordPage.jsx
    │   │   │
    │   │   ├── DashboardPage.jsx     ← Net worth, cashflow chart, budgets
    │   │   ├── ExpensesPage.jsx      ← Full transaction table + debounced search
    │   │   ├── BudgetPage.jsx        ← Category limits + overspend alerts
    │   │   ├── DebtPage.jsx          ← Loans, EMI tracker, payoff countdown
    │   │   ├── InvestmentsPage.jsx   ← Portfolio with quick-update modal
    │   │   ├── GoalsPage.jsx         ← Savings goals with progress modal
    │   │   ├── MonthlyPage.jsx       ← Deep-dive report + PDF export
    │   │   ├── SettingsPage.jsx      ← Profile, security, plan, referral
    │   │   ├── LandingPage.jsx       ← Marketing page
    │   │   └── NotFoundPage.jsx      ← 404
    │   │
    │   ├── services/
    │   │   └── api.js                ← Axios client + auto token refresh
    │   │
    │   ├── store/
    │   │   └── authStore.js          ← Zustand (login/logout/updateUser)
    │   │
    │   ├── utils/
    │   │   └── pdfExport.js          ← jsPDF monthly report generator
    │   │
    │   ├── styles/
    │   │   └── globals.css           ← Design system + utility classes
    │   │
    │   ├── App.jsx                   ← Router + lazy loading + Suspense
    │   └── main.jsx
    │
    ├── .env.example
    ├── Dockerfile
    ├── nginx-frontend.conf
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Local development setup

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| PostgreSQL | 14+ |
| Redis | 7+ (optional) |

### Step-by-step

```bash
# Clone the repo
git clone https://github.com/yourname/fintrack.git
cd fintrack

# 1. Set up environment files
make setup
# Now edit backend/.env — fill these values:
#   DATABASE_URL=postgresql://postgres:password@localhost:5432/fintrack
#   JWT_SECRET=<random 32+ char string>
#   JWT_REFRESH_SECRET=<different random 32+ char string>
#   SMTP_HOST, SMTP_USER, SMTP_PASS  (for emails — can leave blank to skip)
#   FRONTEND_URL=http://localhost:3000

# 2. Create the database
createdb fintrack

# 3. Install dependencies
make install

# 4. Run migrations (creates all tables)
make migrate

# 5. Seed with demo data
make seed
# Creates: demo@fintrack.app / Demo@1234

# 6. Start development servers (runs both in parallel)
make dev
# Backend → http://localhost:5000
# Frontend → http://localhost:3000
```

---

## Docker deployment (production)

```bash
# 1. Edit backend/.env with production credentials

# 2. Start full stack
make docker-up
# Starts: PostgreSQL + Redis + API (port 5000) + Nginx (port 80)

# 3. Run migrations once
make docker-migrate

# 4. Optionally seed demo data
make docker-seed

# View logs
make docker-logs

# Stop everything
make docker-down
```

---

## Deploy to cloud (free tier)

### Option A — Vercel + Railway (recommended)

**Backend → Railway**
1. Create account at railway.app
2. New project → Deploy from GitHub → select `backend/` folder
3. Add PostgreSQL plugin (free 500MB) and Redis plugin
4. Set environment variables from `backend/.env.example`
5. In the Railway terminal: `node src/config/migrate.js`

**Frontend → Vercel**
1. Push to GitHub
2. Import at vercel.com → Root Directory: `frontend`
3. Set env var: `VITE_API_URL=https://your-railway-backend.up.railway.app/api`
4. Deploy

### Option B — Single VPS

```bash
# On your server (Ubuntu 22.04)
git clone https://github.com/yourname/fintrack.git
cd fintrack
cp backend/.env.example backend/.env
# Edit backend/.env

docker compose up -d --build
docker exec fintrack_api node src/config/migrate.js
```

App runs on port 80. Point your domain's A record to the server IP.

---

## API reference

All protected routes require: `Authorization: Bearer <access_token>`

### Authentication

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | `{name, email, password}` | Create account |
| POST | `/api/auth/login` | `{email, password}` | Login → tokens |
| POST | `/api/auth/refresh` | `{refreshToken}` | Rotate tokens |
| POST | `/api/auth/logout` | `{refreshToken}` | Invalidate refresh token |
| POST | `/api/auth/forgot-password` | `{email}` | Send reset email |
| POST | `/api/auth/reset-password` | `{token, password}` | Set new password |
| GET  | `/api/auth/verify-email/:token` | — | Verify email |
| GET  | `/api/auth/me` | — | Current user |

### Transactions

| Method | Endpoint | Query params | Description |
|--------|----------|--------------|-------------|
| GET | `/api/transactions` | `page, limit, type, category, startDate, endDate, search` | List with pagination |
| POST | `/api/transactions` | — | Create |
| PUT | `/api/transactions/:id` | — | Update |
| DELETE | `/api/transactions/:id` | — | Delete |
| POST | `/api/transactions/bulk-delete` | — | Delete many `{ids:[]}` |
| GET | `/api/transactions/export` | `format=csv\|json` | Export (Pro only) |
| GET | `/api/transactions/categories` | — | User's categories |

### Analytics

| Method | Endpoint | Query params | Description |
|--------|----------|--------------|-------------|
| GET | `/api/analytics/dashboard` | `month, year` | Full dashboard payload |
| GET | `/api/analytics/monthly` | `month, year` | Monthly deep-dive |
| GET | `/api/analytics/net-worth` | — | Cash + investments − debt |
| GET | `/api/analytics/cashflow` | `months` | N-month trend data |

### Other resources (all standard CRUD)

- `/api/budgets` — monthly limits per category
- `/api/debts` + `/api/debts/:id/pay-emi` — loan tracking
- `/api/investments` — portfolio tracking
- `/api/goals` — savings goals
- `/api/users/profile` — profile update
- `/api/users/change-password` — password change
- `/api/users/account` (DELETE) — account deletion

---

## Security features

| Feature | Implementation |
|---------|---------------|
| Password hashing | bcrypt cost factor 12 |
| JWT access tokens | 7-day expiry, HS256 |
| Refresh token rotation | Stored in DB, single-use |
| Rate limiting | 100 req/15min global; 10 req/15min on auth |
| Input validation | express-validator on every endpoint |
| SQL injection | Parameterised queries only (no raw string interpolation) |
| XSS / CSRF | Helmet.js security headers |
| Parameter pollution | HPP middleware |
| CORS | Locked to `FRONTEND_URL` env variable |
| Audit logging | Key actions written to `audit_logs` table |
| Account deactivation | Soft-delete with email obfuscation |
| Password reset | SHA-256 hashed token, 1-hour expiry |

---

## Monetisation setup

### 1. Freemium (built-in)

The `plan` field on the `users` table drives gating. Free users see upgrade prompts when they hit limits. Pro users (`plan = 'pro'`) get no ads, unlimited data, and PDF export.

### 2. Razorpay subscriptions (India)

```javascript
// In SettingsPage.jsx → "Upgrade to Pro" onClick:
const rzp = new window.Razorpay({
  key: import.meta.env.VITE_RAZORPAY_KEY,
  amount: 39900,              // paise
  currency: 'INR',
  name: 'FinTrack',
  description: 'Pro — Monthly',
  handler: async (res) => {
    await api.post('/subscriptions/verify', res);
    updateUser({ plan: 'pro' });
    toast.success('Welcome to Pro! 🎉');
  },
});
rzp.open();
```

Add `<script src="https://checkout.razorpay.com/v1/checkout.js">` to `index.html`.

### 3. Google AdSense

1. Apply at adsense.google.com (needs ~1000 monthly visitors)
2. Add the AdSense script to `index.html`
3. In `AppLayout.jsx`, render an ad unit only when `user?.plan !== 'pro'`

### 4. Affiliate links (highest RPM)

Place contextual cards in the dashboard sidebar based on user data:

| User signal | Affiliate card |
|-------------|---------------|
| Zero investments | "Start investing with Groww → ₹500 bonus" |
| High-interest debt | "Check Bajaj Finserv — lower EMI rates" |
| High savings balance | "Open SBI/HDFC FD — earn 7.5% p.a." |
| Many transactions | "Get HDFC Millennia credit card — 5% cashback" |

Top affiliate programs: Groww Partner, Zerodha Referral, ET Money, INDmoney, HDFC/ICICI credit cards via FinZoom.

---

## Tech stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React 18 + Vite | Fast HMR, code splitting |
| Routing | React Router v6 | Nested layouts |
| Server state | TanStack Query v5 | Caching, background refetch |
| Client state | Zustand | Tiny auth store |
| Charts | Recharts | Composable SVG charts |
| Forms | React Hook Form | Zero re-renders |
| PDF | jsPDF + autotable | Client-side PDF generation |
| Backend | Node.js + Express | Lightweight, fast |
| Database | PostgreSQL | ACID, JSON support |
| ORM | pg (raw) | Full SQL control |
| Auth | JWT + bcrypt | Stateless, secure |
| Cache | Redis | Optional session cache |
| Email | Nodemailer | SMTP-agnostic |
| Validation | express-validator | Declarative rules |
| Security | Helmet + HPP + CORS | Industry standard |
| Logging | Winston | Structured JSON logs |
| Deploy | Docker + Nginx | Any VPS or PaaS |

---

## Environment variables

### Backend (`backend/.env`)

```bash
NODE_ENV=development
PORT=5000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/fintrack

# JWT — generate with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=<32+ random chars>
JWT_REFRESH_SECRET=<different 32+ random chars>
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Email (leave blank to skip email sending during dev)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password

FRONTEND_URL=http://localhost:3000

# Optional
REDIS_URL=redis://localhost:6379
RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_SECRET=xxx
```

### Frontend (`frontend/.env`)

```bash
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=FinTrack
```

---

## Available make commands

```
make help          Show all commands
make setup         Copy .env files
make install       Install all dependencies
make migrate       Run DB migrations
make seed          Seed demo data
make dev           Start both servers (parallel)
make dev-backend   Start backend only
make dev-frontend  Start frontend only
make build         Build frontend for production
make docker-up     Start full Docker stack
make docker-down   Stop Docker stack
make docker-logs   Tail Docker logs
make clean         Remove node_modules + build
make reset         Destroy DB + re-migrate + re-seed (DESTRUCTIVE)
make lint          Run ESLint on frontend
```

---

## Demo credentials

After running `make seed`:

| Field | Value |
|-------|-------|
| Email | `demo@fintrack.app` |
| Password | `Demo@1234` |
| Plan | Free |

The seed creates 3 months of realistic transactions, 6 budget categories, 3 loans, 5 investments, and 4 savings goals.

---

## License

MIT — use it, modify it, sell it. Attribution appreciated but not required.
