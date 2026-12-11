# Faculty Achievement Collection Portal — Architecture & Design

## 1. System Architecture
- **Client (`client/`)**: React 18 + Vite + Tailwind CSS + React Router DOM + Axios + React Hook Form + Lucide React + Recharts + React Hot Toast.
  - **Public Faculty Portal**: No login/registration. Multi-step guided workflow (`Welcome` -> `Faculty Details` -> `Academic Year & Semester` -> `Category Selection` -> `My Achievement Dashboard` -> `Individual Category Forms` -> `Submission Summary / Acknowledgement` -> `Resume Collection`).
  - **Admin Dashboard**: Protected via JWT (`Authorization: Bearer <token>`). Dashboard analytics, Faculty Records, Achievement Records & Details, Review & Approval workflow with history, Reports & Excel/CSV/ZIP Export, Academic Year & Semester Management, Category & Department Management.
- **Server (`server/`)**: Node.js + Express.js (MVC pattern).
  - **Security**: `helmet`, `cors`, `express-rate-limit`, `bcrypt`, `jsonwebtoken`, `zod` validation, `multer` file validation, SHA-256 hashed resume tokens (`resumeTokenHash`), signed HMAC math captcha on public session creation/resume, private file storage (served only through authenticated admin or session-token-verified faculty endpoints).
  - **Storage**: Configurable `local` (organized under `uploads/<AcademicYear>/<Semester>/<FacultyId>/<CategorySlug>/`) or `cloudinary`.
  - **Exports**: `exceljs` for multi-row `.xlsx` and `.csv` reports; `archiver` for ZIP archives organized by `Department/Faculty/Semester/Category`.
- **Database (`MongoDB + Mongoose`)**: 10 collections (`Admin`, `Faculty`, `AcademicYear`, `Semester`, `AchievementCategory`, `CollectionSession`, `Achievement`, `UploadedDocument`, `ReviewHistory`, `Department`).

## 2. Database Schema Summary
- `Admin`: `name`, `email` (unique), `passwordHash`, `role`, `createdAt`
- `Faculty`: `facultyName`, `facultyId` (unique), `designation`, `department`, `email`, `contactNumber`, `createdAt`, `updatedAt`
- `AcademicYear`: `yearLabel` (unique), `isActive`
- `Semester`: `academicYearId`, `semesterName`, `semesterLabel`, `openingDate`, `closingDate`, `isActive` (unique index on `academicYearId + semesterName`)
- `AchievementCategory`: `categoryName`, `slug`, `categoryDescription`, `categoryIcon`, `isActive`, `displayOrder`
- `CollectionSession`: `facultyId`, `academicYearId`, `semesterId`, `selectedCategories[]`, `referenceId` (unique), `resumeTokenHash`, `facultySnapshot`, `sessionStatus` (unique index on `facultyId + academicYearId + semesterId`)
- `Achievement`: `collectionSessionId`, `facultyId`, `academicYearId`, `semesterId`, `categoryId`, `entries[]`, `submissionStatus`, `submittedAt`, `reviewedAt`, `reviewedBy`, `rejectionRemarks` (unique index on `collectionSessionId + categoryId`)
- `UploadedDocument`: `facultyId`, `collectionSessionId`, `achievementId`, `categoryId`, `entryId`, `originalFileName`, `storedFileName`, `fileType`, `fileSize`, `storageProvider`, `storagePath`, `uploadedAt`
- `ReviewHistory`: `achievementId`, `adminId`, `adminName`, `previousStatus`, `newStatus`, `remarks`, `reviewedAt`
- `Department`: `name` (unique), `code`, `isActive`, `displayOrder`

## 3. API Endpoint Plan
### Public Metadata & Session Initialization (`/api/public`)
- `GET /api/public/config` — Active academic years, semesters (with open/closed status), active categories, departments
- `GET /api/public/captcha` — Signed stateless math challenge
- `POST /api/public/sessions` — Validate faculty details + semester + selectedCategories + captcha, create Faculty (upsert) & CollectionSession, return `referenceId`, one-time `resumeToken`, and scoped `sessionToken`
- `POST /api/public/sessions/resume` — Verify `referenceId` + `resumeToken` (+ captcha), return `sessionToken` and session state

### Scoped Faculty Session (`/api/faculty`, requires `X-Session-Token` JWT)
- `GET /api/faculty/session` — Current session, faculty details, semester, selected categories, achievement statuses, progress %
- `PATCH /api/faculty/session/categories` — Add/update selected categories in current session
- `GET /api/faculty/categories/:categoryId` — Fetch category entries, attachments, status, and review remarks
- `PUT /api/faculty/categories/:categoryId/draft` — Validate & save category entries as `Draft`
- `POST /api/faculty/categories/:categoryId/submit` — Validate & independently submit only that category (`Submitted`)
- `POST /api/faculty/categories/:categoryId/upload` — Upload supporting PDF/JPG/JPEG/PNG files for an entry
- `DELETE /api/faculty/documents/:documentId` — Remove an uploaded file (only if category is editable)
- `GET /api/faculty/documents/:documentId/download` — Stream/preview uploaded file for the owning session
- `GET /api/faculty/summary` — Complete session summary across all selected categories

### Admin Auth & Protected Endpoints (`/api/admin`)
- `POST /api/admin/auth/login` — Admin login (bcrypt + JWT)
- `GET /api/admin/auth/me` — Current authenticated admin profile
- `GET /api/admin/dashboard` — Counts, status breakdown, category & department stats for charts
- `GET /api/admin/faculty` — Search & filter faculty records
- `GET /api/admin/achievements` — Filter achievements by year, semester, department, category, status, faculty
- `GET /api/admin/achievements/:id` — Detailed achievement entries, documents, and `ReviewHistory`
- `PATCH /api/admin/achievements/:id/review` — Approve, Reject (with remarks), Mark Under Review, or Reopen (`Draft`), logging `ReviewHistory`
- `GET /api/admin/documents/:documentId` — Secure preview/download of supporting document
- `GET /api/admin/export/excel` — Filtered `.xlsx` export (one row per achievement entry)
- `GET /api/admin/export/csv` — Filtered `.csv` export
- `GET /api/admin/export/zip` — Filtered `.zip` of supporting documents organized by `Department/Faculty/Semester/Category`
- `GET/POST/PATCH /api/admin/academic-years` & `/api/admin/semesters` — Dynamic Academic Year & Semester management
- `GET/POST/PATCH /api/admin/categories` & `/api/admin/departments` — Dynamic Category & Department management

## 4. UI Page Structure
### Public Faculty Portal
1. `/` — Welcome / Home Page (Portal intro, Start Collection CTA, Resume Collection CTA)
2. `/collect/details` — Faculty Details Form
3. `/collect/semester` — Academic Year & Semester Selection
4. `/collect/categories` — 16 Achievement Categories Multi-Select Grid
5. `/dashboard` — My Faculty Achievement Collection (progress bar, category cards with status badges)
6. `/dashboard/category/:slug` — Dedicated Category-Specific Form (16 unique forms, Add Another Entry, file upload/preview, Save Draft, Submit Category with confirmation modal)
7. `/dashboard/summary` — Submission Summary (printable/downloadable, status overview, reference ID)
8. `/dashboard/acknowledgement` — Submission / Save Later Acknowledgement (Reference ID, one-time Resume Token copy/print/download)
9. `/resume` — Resume Saved Collection (Reference ID + Resume Token + human verification)

### Admin Portal
1. `/admin/login` — Secure Admin Login
2. `/admin` — Admin Dashboard (Summary KPI cards + Recharts visualizations)
3. `/admin/faculty` — Faculty Records
4. `/admin/achievements` — Achievement Records (search & multi-filter)
5. `/admin/achievements/:id` — Achievement Details, Document Preview, Review & Approval + History
6. `/admin/reports` — Reports & Excel / CSV / ZIP Export
7. `/admin/academic-years` — Academic Year & Semester Management
8. `/admin/categories` — Category & Department Management

