# Faculty Achievement Collection Portal

A complete, production-ready MERN stack web application designed for engineering colleges to collect semester-wise faculty achievements without requiring faculty accounts, passwords, or registration.

## Overview

The portal provides two separate interfaces:

1. **Public Faculty Achievement Collection Portal (No Login Required)**
   - Guided workflow: Faculty Details → Academic Year & Semester → Multi-Category Selection (16 categories) → **My Achievement Dashboard**
   - Independent category filling, draft saving (`Save as Draft`), multi-entry support (`Add Another Entry`), and independent category submission (`Submit Category`)
   - Supporting document upload (`PDF`, `JPG`, `JPEG`, `PNG`) with secure preview & removal before submission
   - Secure **Resume Later** workflow using a unique Submission Reference ID (`FAP-YYYY-NNNNN`) and hashed secret Resume Token
   - Printable & downloadable Submission Summary and Acknowledgement

2. **Protected Admin Dashboard (JWT Authenticated)**
   - Summary KPI cards & interactive Recharts visualizations
   - Search & filter Faculty Records and Achievement Records
   - Inspect entries, preview/download supporting documents, Approve, Reject (with mandatory remarks), Mark Under Review, or Reopen submissions with complete `ReviewHistory`
   - Filtered **Excel (`.xlsx`)**, **CSV**, and **ZIP** supporting document exports (organized by `Department / Faculty / Semester / Category`)
   - Dynamic Academic Year, Semester (opening/closing dates & active toggle), Category, and Department management

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, React Hook Form, Lucide React, Recharts, React Hot Toast
- **Backend**: Node.js, Express.js (MVC), JWT (Admin & scoped Faculty Session tokens), bcrypt, Multer, Zod, ExcelJS, Archiver, Nodemailer, Helmet, Express Rate Limit
- **Database**: MongoDB with Mongoose ODM

## Project Structure

```text
faculty-achievement-portal/
├── client/                  # React + Vite + Tailwind frontend
│   └── src/
│       ├── admin/           # Protected Admin Console pages
│       ├── components/      # Reusable UI components & modals
│       ├── context/         # FacultyContext & AdminContext
│       ├── faculty/         # Public Faculty Portal & 16 category forms
│       ├── layouts/         # PublicLayout & AdminLayout
│       ├── pages/           # HomePage
│       ├── services/        # Axios API clients
│       └── utils/           # 16 category field definitions & icon mapping
├── server/                  # Node.js + Express backend (MVC)
│   ├── config/              # env, MongoDB connection, and idempotent seed
│   ├── controllers/         # public, facultySession, adminAuth, adminRecords, adminManagement
│   ├── middleware/          # auth, rateLimiters, upload, errorHandler
│   ├── models/              # 10 Mongoose schemas + Counter
│   ├── routes/              # Express routers
│   ├── services/            # storageService (local/Cloudinary), exportService, emailService
│   ├── tests/               # End-to-end scenario verification suite
│   ├── uploads/             # Private local document storage (never exposed statically)
│   ├── app.js
│   └── server.js
└── docs/
    └── ARCHITECTURE.md
```

## Prerequisites

- **Node.js** v18+ (tested with v22.17.1)
- **MongoDB** v6+ / v8+ running locally or a MongoDB Atlas connection URI

## Installation & Setup

### 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` with your MongoDB URI, strong JWT secrets, and initial admin credentials:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/faculty_achievement_portal
CLIENT_ORIGIN=http://localhost:5173

JWT_ADMIN_SECRET=replace_with_strong_secret_1
JWT_FACULTY_SECRET=replace_with_strong_secret_2
CAPTCHA_SECRET=replace_with_strong_secret_3

ADMIN_NAME=Portal Administrator
ADMIN_EMAIL=admin@college.edu
ADMIN_PASSWORD=YourStrongPassword123!

STORAGE_PROVIDER=local
MAX_FILE_SIZE_MB=10
```

> **Note on Initial Seed & Default Admin:** On first startup (or by running `npm run seed`), the server automatically seeds the `2026–2027` academic year, `2026–27 Odd Semester` and `2026–27 Even Semester`, all **16 Achievement Categories**, the default **Departments**, and creates the initial Admin account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` (hashed with `bcrypt`) if no admin exists yet.

Start the backend:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
```

Ensure `client/.env` points to your backend API:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.
- Public Faculty Portal: `http://localhost:5173/`
- Admin Console: `http://localhost:5173/admin/login`

## Running Automated Verification

With MongoDB running, run the 10-scenario end-to-end verification suite:

```bash
cd server
node tests/verifyScenarios.js
```

## Production Deployment Notes

1. Set `NODE_ENV=production` and configure strong random secrets for `JWT_ADMIN_SECRET`, `JWT_FACULTY_SECRET`, and `CAPTCHA_SECRET`.
2. Set `CLIENT_ORIGIN` to your production frontend origin (e.g. `https://achievements.college.edu`).
3. For cloud file storage, set `STORAGE_PROVIDER=cloudinary` along with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
4. Optional email acknowledgements can be enabled by configuring `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`.
5. Build the frontend (`cd client && npm run build`) and serve `client/dist` via Nginx, Vercel, or Node behind HTTPS.

