# FinTrack — Complete Deployment Guide

## Part 1: Free deployment (30 minutes, zero cost)

This guide deploys FinTrack using:
- **Frontend** → Vercel (free forever)
- **Backend** → Railway (free $5 credit/month, enough for small apps)
- **Database** → Railway PostgreSQL (free 500MB)
- **Domain** → Your own domain or free .vercel.app subdomain

---

## Step 1: Prepare your code on GitHub

```bash
# 1. Create a GitHub account at github.com if you don't have one

# 2. Create a new repository called "fintrack" (make it Public or Private)

# 3. In your fintrack folder, run:
cd fintrack
git init
git add .
git commit -m "Initial commit — FinTrack finance app"

# 4. Connect to GitHub (replace YOUR_USERNAME):
git remote add origin https://github.com/YOUR_USERNAME/fintrack.git
git branch -M main
git push -u origin main
```

Your code is now on GitHub. ✓

---

## Step 2: Deploy the backend on Railway

### 2a. Create Railway account
1. Go to **railway.app**
2. Click "Login" → "Login with GitHub"
3. Authorize Railway

### 2b. Create new project
1. Click **"New Project"**
2. Select **"Deploy from GitHub repo"**
3. Select your **fintrack** repository
4. When asked for the root directory, type: `backend`
5. Railway will detect it's a Node.js app automatically

### 2c. Add PostgreSQL database
1. In your Railway project, click **"+ New"**
2. Select **"Database"** → **"Add PostgreSQL"**
3. Wait 30 seconds for it to provision
4. Click on the PostgreSQL service → **"Connect"** tab
5. Copy the **"DATABASE_URL"** value — you'll need it

### 2d. Set environment variables
1. Click on your **backend service** (not the database)
2. Go to the **"Variables"** tab
3. Add each variable by clicking **"+ New Variable"**:

```
NODE_ENV = production
PORT = 5000
DATABASE_URL = (paste the PostgreSQL URL you copied)
JWT_SECRET = (generate one: go to random.org → passwords → 48 chars, copy it)
JWT_REFRESH_SECRET = (generate another different one the same way)
JWT_EXPIRES_IN = 7d
JWT_REFRESH_EXPIRES_IN = 30d
FRONTEND_URL = https://fintrack-yourname.vercel.app
SMTP_HOST = smtp.gmail.com
SMTP_PORT = 587
SMTP_USER = your.gmail@gmail.com
SMTP_PASS = (your Gmail app password — see Step 2e)
FROM_EMAIL = your.gmail@gmail.com
FROM_NAME = FinTrack
```

### 2e. Set up Gmail for sending emails (optional but recommended)
1. Go to your Google Account → Security → 2-Step Verification (turn it ON)
2. Go back to Security → "App passwords"
3. Select app: "Mail", device: "Other" → type "FinTrack" → Generate
4. Copy the 16-character password → paste as `SMTP_PASS` in Railway

### 2f. Run database migrations
1. In Railway, click on your backend service
2. Go to the **"Settings"** tab → scroll down to **"Deploy"**
3. Set **"Start Command"** to: `node src/config/migrate.js && node src/server.js`
4. This runs migrations automatically on every deploy

   OR run once manually:
   - Click the **"Shell"** tab in Railway
   - Type: `node src/config/migrate.js`
   - Then `node src/config/seed.js` (for demo data)

### 2g. Get your backend URL
1. Click **"Settings"** tab on your backend service
2. Under **"Networking"**, click **"Generate Domain"**
3. You'll get something like: `fintrack-backend-production.up.railway.app`
4. **Save this URL** — you need it for the frontend

Your backend is live at: `https://fintrack-backend-production.up.railway.app` ✓

---

## Step 3: Deploy the frontend on Vercel

### 3a. Create Vercel account
1. Go to **vercel.com**
2. Click "Sign Up" → "Continue with GitHub"
3. Authorize Vercel

### 3b. Import your project
1. Click **"Add New"** → **"Project"**
2. Find your **fintrack** repo → click **"Import"**
3. On the configuration page:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build` (auto-detected)
   - **Output Directory**: `dist` (auto-detected)

### 3c. Set environment variables
1. Expand the **"Environment Variables"** section
2. Add:

```
VITE_API_URL = https://fintrack-backend-production.up.railway.app/api
VITE_APP_NAME = FinTrack
```

*(Replace the Railway URL with your actual backend URL from Step 2g)*

### 3d. Deploy
1. Click **"Deploy"**
2. Wait 2–3 minutes
3. You'll get a URL like: `https://fintrack-yourname.vercel.app`

### 3e. Update FRONTEND_URL in Railway
1. Go back to Railway → your backend service → Variables
2. Update `FRONTEND_URL` to your actual Vercel URL
3. Railway auto-redeploys

Your app is live! ✓

---

## Step 4: Connect a custom domain (optional)

### Add your domain to Vercel (frontend)
1. In Vercel → your project → **"Settings"** → **"Domains"**
2. Type your domain: `fintrack.yourdomain.com`
3. Vercel shows you DNS records to add
4. Go to your domain registrar (GoDaddy/Namecheap/Hostinger)
5. Add a **CNAME record**: `fintrack` → `cname.vercel-dns.com`
6. Wait 5–60 minutes for DNS to propagate

### Add domain to Railway (backend API — optional)
1. In Railway → Settings → Networking → Custom Domain
2. Add: `api.fintrack.yourdomain.com`
3. Add a CNAME in your DNS: `api.fintrack` → your Railway domain
4. Update `VITE_API_URL` in Vercel to `https://api.fintrack.yourdomain.com/api`

---

## Step 5: Verify everything works

Open your live URL and check each step:

```
✓ Landing page loads
✓ Register a new account
✓ Login works
✓ Add a transaction → appears on dashboard
✓ Dashboard charts load
✓ FinBot AI assistant opens (bottom right button)
✓ Budget page — set a budget
✓ Monthly report → Export PDF works
✓ Settings → change currency
✓ Logout → Login again
```

---

## Part 2: Scaling up (when you get users)

### Move to a paid plan when:
- Railway free tier runs out (~$5 of compute)
- You have 100+ users

### Railway paid ($20/month)
Handles up to ~5,000 users easily. No changes needed — just upgrade the plan.

### Separate database (when you have 10,000+ users)
1. Create a **Supabase** account (free 500MB PostgreSQL, then $25/month)
2. Create a new project
3. Copy the connection string
4. Update `DATABASE_URL` in Railway
5. Run `node src/config/migrate.js` on the new DB

### Add Redis for performance
1. In Railway → + New → Database → Redis
2. Copy the Redis URL
3. Add `REDIS_URL` to your Railway environment variables
4. The backend already has Redis support built in

---

## Part 3: Pre-launch checklist

Before you share the app publicly, verify these:

**Security**
- [ ] `JWT_SECRET` is 48+ random characters (not "mysecret" or "password")
- [ ] `JWT_REFRESH_SECRET` is different from `JWT_SECRET`
- [ ] `NODE_ENV=production` is set in Railway
- [ ] CORS is locked to your Vercel domain only

**SEO & discoverability**
- [ ] Update `frontend/index.html` title and description
- [ ] Update `frontend/public/robots.txt` with your real domain
- [ ] Add your app to Google Search Console
- [ ] Submit sitemap at `yourdomain.com/sitemap.xml`

**Analytics (free)**
- [ ] Add Google Analytics or Plausible to track visitors
  - In `frontend/index.html`, add GA4 script before `</head>`

**Monetisation readiness**
- [ ] Apply for Google AdSense (needs ~20 pages of content + traffic)
- [ ] Sign up for Groww affiliate: partners.groww.in
- [ ] Sign up for Zerodha referral: referral.zerodha.com
- [ ] Add Razorpay test key → test the upgrade flow

---

## Part 4: Getting your first users

### Week 1 — Friends & family
```
Message your contacts:
"Hey! I built a free personal finance tracker — it shows your 
net worth, tracks spending, and has an AI assistant. 
Takes 2 minutes to set up. Try it? → [your URL]"
```

### Week 2 — Reddit & communities
- Post in r/personalfinanceindia
- Post in r/IndiaInvestments  
- Post in r/startups
- Post on LinkedIn (tag it #fintech #personalfinance)
- Share in WhatsApp groups about investing/finance

### Week 3 — Product Hunt
- Submit to producthunt.com (free)
- Can drive 500–2,000 visitors in a day
- Post at 12:01 AM PST on a Tuesday

### Week 4 — Content marketing
- Write a blog post: "How I tracked my expenses for 30 days"
- Share the results + screenshots
- Post on Medium, LinkedIn, Twitter/X

---

## Quick reference: your live URLs

After completing this guide, save these:

| Service | URL |
|---------|-----|
| Frontend (Vercel) | `https://fintrack-yourname.vercel.app` |
| Backend API (Railway) | `https://fintrack-backend.up.railway.app` |
| Railway dashboard | `railway.app/dashboard` |
| Vercel dashboard | `vercel.com/dashboard` |
| Demo login | `demo@fintrack.app` / `Demo@1234` |

---

## Troubleshooting common issues

**"Failed to fetch" error on login**
→ `VITE_API_URL` in Vercel is wrong. Check it matches your Railway backend URL exactly (no trailing slash).

**"CORS error" in browser console**
→ `FRONTEND_URL` in Railway doesn't match your Vercel URL. Update it and redeploy.

**Emails not sending**
→ Check Gmail App Password is set correctly. Try with Mailtrap.io for testing (free).

**Database connection error on Railway**
→ Railway sometimes restarts the DB. Wait 30 seconds and refresh. If persistent, check `DATABASE_URL` variable is set.

**White screen on Vercel**
→ Build failed. Check Vercel → Deployments → click the failed deploy → read the error logs.

**"JWT secret" error**
→ `JWT_SECRET` is missing or less than 32 characters. Regenerate it.
