# GOWTHAM DIGITAL STUDIOS

Official website, service ordering portal, automated UPI/QR payment & Company Slip generator, visitor analytics, and Admin Dashboard for **GOWTHAM DIGITAL STUDIOS**.

## Deploy to GitHub & Vercel

### 1. Push to GitHub
- Click **Save to GitHub** (or **Download ZIP** and push to a new GitHub repository):
  ```bash
  git init
  git add .
  git commit -m "Deploy GOWTHAM DIGITAL STUDIOS"
  git branch -M main
  git remote add origin https://github.com/<your-username>/<your-repo>.git
  git push -u origin main
  ```

### 2. Deploy on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Vercel automatically detects `vercel.json`:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Serverless API Routes**: `/api/health` and `/api/payments/verify` are automatically deployed as Vercel Functions.
3. *(Optional)* Under **Settings → Environment Variables**, add `GEMINI_API_KEY` if you want AI receipt screenshot inspection during checkout (UTR verification and Company Slip generation still work automatically without it).
4. Click **Deploy**.

### 3. Enable Admin Login & Gmail Broadcast on Your Vercel Domain
Once Vercel gives you a live domain (e.g. `your-studio.vercel.app`):
1. Open **Firebase Console** → project `gen-lang-client-0572622182` → **Authentication → Settings → Authorized domains**.
2. Click **Add domain** and add your Vercel hostname (e.g. `your-studio.vercel.app` and any custom domain).
3. Sign in at `https://your-studio.vercel.app/admin` using `gauthamkumar2424@gmail.com`.
