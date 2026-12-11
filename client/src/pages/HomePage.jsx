import { Link } from 'react-router-dom';
import {
  ArrowRight,
  KeyRound,
  CheckCircle2,
  FolderCheck,
  FileUp,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useFaculty } from '../context/FacultyContext';

const STEPS = [
  {
    icon: CheckCircle2,
    title: '1. Enter Faculty Details',
    desc: 'Provide your name, faculty ID, designation, and department — no account or password needed.',
  },
  {
    icon: FolderCheck,
    title: '2. Pick Relevant Categories',
    desc: 'Choose only the achievement categories applicable to you from the 16 institutional categories.',
  },
  {
    icon: FileUp,
    title: '3. Fill & Submit Independently',
    desc: 'Add multiple entries, upload supporting certificates, and submit each category separately.',
  },
  {
    icon: Clock,
    title: '4. View & Edit Anytime',
    desc: 'Look up your Faculty ID anytime to view all submitted details, edit drafts, or add more entries.',
  },
];

export default function HomePage() {
  const { config, sessionToken, dashboardData } = useFaculty();

  const activeYearsLabel =
    config.academicYears?.map((y) => y.yearLabel).join(', ') || '2026–2027';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Hero Section */}
      <div className="rounded-3xl bg-gradient-to-br from-navy-800 via-navy-700 to-teal-800 text-white p-8 sm:p-12 shadow-sm border border-navy-900/10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-teal-200 text-xs font-medium mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            No Login or Registration Required • Active Years: {activeYearsLabel}
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
            FACULTY ACHIEVEMENT COLLECTION PORTAL
          </h1>
          <p className="mt-3 text-base sm:text-xl font-medium text-teal-200">
            Academic Year Wise Data Collection | Odd &amp; Even Semester
          </p>
          <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
            Submit your semester-wise academic, research, innovation, and institutional achievements
            through a streamlined, category-by-category portal. Select only the categories relevant
            to you, upload supporting documents, and save drafts anytime.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              to="/collect/details"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-900 font-semibold text-sm transition shadow-sm"
            >
              Start New Collection
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/my-submissions"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-medium text-sm transition"
            >
              <KeyRound className="w-4 h-4 text-teal-200" />
              View / Edit Submitted Details
            </Link>

            {sessionToken && (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-navy-900 hover:bg-slate-100 font-semibold text-sm transition"
              >
                Continue Active Session ({dashboardData?.session?.referenceId || 'Dashboard'})
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-navy-900">
              How the Portal Works
            </h2>
            <p className="text-sm text-slate-500">
              Four simple steps to record and submit your semester achievements
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:border-teal-300 transition"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-navy-900">{step.title}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Open Semesters Snapshot */}
      {config.semesters?.length > 0 && (
        <div className="mt-10 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h3 className="text-sm font-semibold text-navy-900 mb-3">
            Currently Configured Collection Semesters
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {config.semesters.map((sem) => (
              <div
                key={sem._id}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 border border-slate-200"
              >
                <div>
                  <div className="text-sm font-medium text-navy-900">{sem.semesterLabel}</div>
                  {sem.closingDate && (
                    <div className="text-xs text-slate-500">
                      Closes: {new Date(sem.closingDate).toLocaleDateString()}
                    </div>
                  )}
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    sem.isOpen
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {sem.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

