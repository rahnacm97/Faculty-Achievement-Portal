import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookmarkCheck,
  FileCheck2,
  Edit3,
  Eye,
  PlusCircle,
  AlertTriangle,
  Loader2,
  SlidersHorizontal,
  History,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useFaculty } from '../context/FacultyContext';
import { getCategoryIcon } from '../utils/categoryConfig';
import StatusBadge from '../components/StatusBadge';

export default function FacultyDashboardPage() {
  const { dashboardData, sessionLoading, refreshDashboard } = useFaculty();
  const navigate = useNavigate();

  useEffect(() => {
    refreshDashboard().catch(() => {});
  }, [refreshDashboard]);

  if (sessionLoading && !dashboardData) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!dashboardData) {
    return null;
  }

  const { session, stats, categories } = dashboardData;
  const faculty = session.faculty || {};

  const handleSaveProgress = async () => {
    await refreshDashboard();
    toast.success('All saved drafts and submissions are synced securely.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header & Faculty Info Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
              {faculty.facultyId} • {session.semester?.semesterLabel}
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-navy-900">
              My Faculty Achievement Collection
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/dashboard/history"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="w-4 h-4 text-teal-600" />
              Previous Semesters
            </Link>
            <Link
              to="/collect/categories?mode=manage"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="w-4 h-4 text-teal-600" />
              Add / Manage Categories
            </Link>
            <button
              type="button"
              onClick={handleSaveProgress}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <BookmarkCheck className="w-4 h-4 text-teal-600" />
              Save Progress
            </button>
            <Link
              to="/dashboard/summary"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-700 hover:bg-navy-800 text-white text-xs sm:text-sm font-semibold"
            >
              <FileCheck2 className="w-4 h-4" />
              View Summary
            </Link>
          </div>
        </div>

        {/* Faculty Details Grid */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-5 border-t border-slate-100 text-sm">
          <div>
            <div className="text-xs text-slate-400">Faculty Name</div>
            <div className="font-semibold text-navy-900 truncate">{faculty.facultyName}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Faculty ID</div>
            <div className="font-semibold text-navy-900 font-mono">{faculty.facultyId}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Department</div>
            <div className="font-semibold text-navy-900 truncate">{faculty.department}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Academic Year</div>
            <div className="font-semibold text-navy-900">{session.academicYear?.yearLabel}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Semester</div>
            <div className="font-semibold text-navy-900">{session.semester?.semesterLabel}</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
            <span className="font-medium text-slate-700">
              Category Submission Progress ({stats.submitted + stats.underReview + stats.approved} of{' '}
              {stats.totalSelected} submitted)
            </span>
            <span className="font-bold text-teal-700">{stats.completionPercentage}%</span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-500 to-navy-600 transition-all duration-300"
              style={{ width: `${stats.completionPercentage}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
              Not Started: <strong>{stats.notStarted}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-700">
              Draft: <strong>{stats.draft}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-teal-50 text-teal-700">
              Submitted: <strong>{stats.submitted}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-sky-50 text-sky-700">
              Under Review: <strong>{stats.underReview}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700">
              Approved: <strong>{stats.approved}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-700">
              Rejected: <strong>{stats.rejected}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Selected Achievement Category Cards */}
      <div>
        <h2 className="text-base font-bold text-navy-900 mb-3">
          Selected Achievement Categories ({categories.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((item) => {
            const { category, entryCount, submissionStatus, rejectionRemarks, documentCount } = item;
            const Icon = getCategoryIcon(category.categoryIcon);
            const isEditable = ['Not Started', 'Draft', 'Rejected'].includes(submissionStatus);

            return (
              <div
                key={category._id}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-teal-300 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-navy-50 text-navy-700 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-teal-700" />
                    </div>
                    <StatusBadge status={submissionStatus} />
                  </div>

                  <h3 className="mt-4 text-base font-semibold text-navy-900">
                    {category.categoryName}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {category.categoryDescription}
                  </p>

                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-600">
                    <span>
                      Entries: <strong className="text-navy-900">{entryCount}</strong>
                    </span>
                    <span>
                      Documents: <strong className="text-navy-900">{documentCount}</strong>
                    </span>
                  </div>

                  {submissionStatus === 'Rejected' && rejectionRemarks && (
                    <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <div>
                        <span className="font-semibold">Admin Remarks:</span> {rejectionRemarks}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => navigate(`/dashboard/category/${category._id}`)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isEditable
                        ? 'bg-teal-600 hover:bg-teal-700 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-navy-800'
                    }`}
                  >
                    {submissionStatus === 'Not Started' ? (
                      <>
                        <PlusCircle className="w-4 h-4" />
                        Fill Details
                      </>
                    ) : isEditable ? (
                      <>
                        <Edit3 className="w-4 h-4" />
                        {submissionStatus === 'Rejected' ? 'Fix & Resubmit' : 'Edit Draft'}
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        View Submission
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Portal Home
        </button>
      </div>
    </div>
  );
}

