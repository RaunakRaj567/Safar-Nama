# SAFARNAMA – Manali Winter Trip Booking Platform

Mobile-first travel registration, PhonePe UPI payment collection, dynamic Early Bird pricing (first 50 verified slots at ₹3,999 → automatically switches to ₹4,200), and Admin Payment Verification + E-Ticket portal.

## Local Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`:
- Public Website: `/`
- Track Registration & Print E-Ticket: `/track`
- Admin Verification Portal: `/admin` (default dev login in `.env.local`: `admin` / `Safarnama@2026` — **change before deploying**)

## Production Deployment

### Option A: Vercel + Managed PostgreSQL (Neon / Supabase / Render Postgres)
1. Push the `safarnama` folder to GitHub and import into Vercel.
2. Add environment variables from `.env.example`:
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD` (use a strong password)
   - `JWT_SECRET` (random 64-char secret)
   - `DATABASE_URL` (PostgreSQL connection string — tables auto-initialize on first request)
   - `UPI_ID` (`rajan123444@ibl`) & `UPI_PAYEE_NAME` (`RAJNISH KUMAR`)
3. Optional Google Sheets & Google Drive sync:
   - Create a Google Cloud Service Account with **Google Sheets API** and **Google Drive API** enabled.
   - Share your target Google Sheet and Google Drive folder with the service account email (`Editor` role).
   - Set `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEETS_ID`, `GOOGLE_DRIVE_FOLDER_ID`.

### Option B: VPS / Render / Railway (Node 22+)
- If `DATABASE_URL` is omitted, the app automatically uses built-in `node:sqlite` stored at `data/safarnama.db` (mount a persistent disk at `/app/data`).
- Build & run:
  ```bash
  npm run build
  npm start
  ```
