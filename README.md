# TRIPSATHI – Manali – Kasol Special Trip Booking Platform

Mobile-first travel registration, PhonePe UPI payment collection, dynamic Early Bird pricing (first 50 verified slots at ₹4,199 → automatically switches to ₹4,499), and Admin Payment Verification + E-Ticket portal.

## Local Quick Start

1. Copy `.env.example` to `.env.local` and set strong values for `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `JWT_SECRET`:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies and start the development server (requires Node.js 22+):
   ```bash
   npm install
   npm run dev
   ```

Open `http://localhost:3000`:
- Public Website: `/`
- Track Registration & Print E-Ticket: `/track`
- Admin Verification Portal: `/admin` (sign in using the `ADMIN_USERNAME` and `ADMIN_PASSWORD` configured in `.env.local`)

## Production Deployment

### Option A: Vercel / Netlify + Managed PostgreSQL (or Netlify Blobs)
1. Upload or push this repository to GitHub and import into Vercel or Netlify (`netlify.toml` is included for Node 22).
2. Add environment variables from `.env.example`:
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD` (use a strong password)
   - `JWT_SECRET` (random 64-char secret)
   - `DATABASE_URL` (PostgreSQL connection string — tables auto-initialize on first request; on Netlify, `@netlify/blobs` is supported as a fallback when `DATABASE_URL` is omitted)
   - `UPI_ID` & `UPI_PAYEE_NAME`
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
