import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  ArrowLeft,
  Calendar,
  Edit3,
  Eye,
  ExternalLink,
  FileText,
  Loader2,
  ClipboardList,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { publicApi } from '../services/api';
import { useFaculty } from '../context/FacultyContext';
import StatusBadge from '../components/StatusBadge';

export default function ResumeCollectionPage() {
  const { activateSession, refreshDashboard } = useFaculty();
  const navigate = useNavigate();

  const [facultyId, setFacultyId] = useState('');
  const [loading, setLoading] = useState(false);
  const [openingId, setOpeningId] = useState('');
  const [result, setResult] = useState(null);

  const handleLookup = async (e) => {
    e.preventDefault();
    const trimmed = facultyId.trim().toUpperCase();
    if (!trimmed) {
      toast.error('Please enter your Faculty ID.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await publicApi.get('/faculty-submissions', {
        params: { facultyId: trimmed },
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      toast.error(err.response?.data?.message || 'No submitted details found.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSession = async (sessionId) => {
    setOpeningId(sessionId);
    try {
      const { data } = await publicApi.post('/sessions/open', { sessionId });
      activateSession(data.sessionToken);
      await refreshDashboard();
      toast.success('Opened semester collection.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to open semester session.');
    } finally {
      setOpeningId('');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-navy-900">View / Edit Submitted Details</h1>
              <p className="mt-1 text-sm text-slate-500">
                Enter your Faculty ID to directly view all your entered achievements, drafts, and submissions across semesters.
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 self-start"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>

        <form onSubmit={handleLookup} className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              required
              value={facultyId}
              onChange={(e) => setFacultyId(e.target.value)}
              placeholder="Enter Faculty ID (e.g., FAC-CSE-001)"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm uppercase focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading...
              </>
            ) : (
              'Show Submitted Details'
            )}
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-navy-900 text-white p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-lg font-bold">{result.faculty.facultyName}</div>
              <div className="text-xs text-slate-300">
                <span className="font-mono text-teal-300">{result.faculty.facultyId}</span> •{' '}
                {result.faculty.designation} • {result.faculty.department}
              </div>
            </div>
            <div className="text-xs bg-white/10 px-3 py-1.5 rounded-lg text-teal-200 font-semibold">
              {result.sessions.length} Semester Collection(s)
            </div>
          </div>

          {result.sessions.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No achievement submissions found yet for this Faculty ID.
            </div>
          ) : (
            result.sessions.map((sess) => {
              const canOpen = sess.sessionStatus !== 'closed';
              return (
                <div
                  key={sess._id}
                  className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden"
                >
                  <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-navy-900">
                            {sess.semester?.semesterLabel}
                          </h2>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              sess.semesterOpen
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {sess.semesterOpen ? 'Open' : 'Closed'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Academic Year: {sess.academicYear?.yearLabel} • {sess.categories.length} Category(ies)
                        </div>
                      </div>
                    </div>

                    {canOpen && (
                      <button
                        type="button"
                        disabled={openingId === sess._id}
                        onClick={() => handleOpenSession(sess._id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-60 self-start sm:self-auto"
                      >
                        {sess.semesterOpen ? (
                          <>
                            <Edit3 className="w-4 h-4" />
                            Edit / Add More
                          </>
                        ) : (
                          <>
                            <Eye className="w-4 h-4" />
                            Open Summary
                          </>
                        )}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="p-5 space-y-4">
                    {sess.categories.map((cat) => (
                      <div
                        key={cat._id}
                        className="rounded-xl border border-slate-200 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-navy-900">
                            {cat.category?.categoryName}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({cat.entryCount} {cat.entryCount === 1 ? 'entry' : 'entries'})
                            </span>
                          </h3>
                          <StatusBadge status={cat.submissionStatus} />
                        </div>

                        {cat.rejectionRemarks && (
                          <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                            <strong>Admin Remarks:</strong> {cat.rejectionRemarks}
                          </div>
                        )}

                        {cat.entries?.length > 0 ? (
                          <div className="space-y-2">
                            {cat.entries.map((entry, idx) => (
                              <div
                                key={entry.entryId || idx}
                                className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs"
                              >
                                <div className="font-semibold text-navy-900">
                                  #{idx + 1}: {entry._summary?.title}
                                  {entry._summary?.date && (
                                    <span className="font-normal text-slate-500">
                                      {' '}
                                      • {entry._summary.date}
                                    </span>
                                  )}
                                </div>
                                {entry._summary?.details && (
                                  <div className="text-slate-600 mt-1">{entry._summary.details}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">No entries added yet.</p>
                        )}

                        {cat.documents?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600">
                            <FileText className="w-3.5 h-3.5 text-teal-600" />
                            <span>
                              Attachments: {cat.documents.map((d) => d.originalFileName).join(', ')}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
