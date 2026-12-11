import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  KeyRound,
  Loader2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { facultyApi } from '../services/api';
import { useFaculty } from '../context/FacultyContext';
import StatusBadge from '../components/StatusBadge';

export default function PreviousHistoryPage() {
  const { activateSession, refreshDashboard } = useFaculty();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [requiresResume, setRequiresResume] = useState(false);
  const [history, setHistory] = useState([]);
  const [faculty, setFaculty] = useState(null);
  const [expandedId, setExpandedId] = useState('');
  const [switchingId, setSwitchingId] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setRequiresResume(false);
    try {
      const { data } = await facultyApi.get('/history');
      setFaculty(data.faculty);
      setHistory(data.history || []);
      if (data.history?.length > 0) {
        setExpandedId(data.history[0]._id);
      }
    } catch (err) {
      if (err.response?.data?.code === 'RESUME_REQUIRED') {
        setRequiresResume(true);
      } else {
        toast.error(err.response?.data?.message || 'Unable to load previous semesters.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleOpenSemester = async (sessionId) => {
    setSwitchingId(sessionId);
    try {
      const { data } = await facultyApi.post('/history/switch', { targetSessionId: sessionId });
      activateSession(data.sessionToken);
      await refreshDashboard();
      toast.success(data.message || 'Semester session loaded');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to open semester session');
    } finally {
      setSwitchingId('');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Previous Semesters &amp; History</h1>
          <p className="text-sm text-slate-500">
            View previously entered achievements across semesters and reopen eligible sessions to edit or add more entries
          </p>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Current Dashboard
        </Link>
      </div>

      {requiresResume ? (
        <div className="rounded-2xl bg-white border border-amber-200 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-navy-900">Resume Verification Required</h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            For data protection, cross-semester history is only unlocked when you resume a collection using your Reference ID and secret Resume Token.
          </p>
          <Link
            to="/resume"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
          >
            <KeyRound className="w-4 h-4" />
            Verify with Reference ID &amp; Token
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {faculty && (
            <div className="rounded-2xl bg-navy-900 text-white px-5 py-3.5 text-sm flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{faculty.facultyName}</strong> ({faculty.facultyId}) • {faculty.department}
              </span>
              <span className="text-xs text-teal-300">
                {history.length} semester collection(s) found
              </span>
            </div>
          )}

          {history.map((item) => {
            const isExpanded = expandedId === item._id;
            return (
              <div
                key={item._id}
                className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-navy-900">
                          {item.semester?.semesterLabel || 'Semester'}
                        </h2>
                        {item.isCurrentSession && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800">
                            Active View
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            item.semesterOpen
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.semesterOpen ? 'Submissions Open' : 'Semester Closed'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Reference ID: <span className="font-mono font-semibold">{item.referenceId}</span>{' '}
                        • {item.categories.length} selected category(ies)
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? '' : item._id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isExpanded ? (
                        <>
                          Hide Entries <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          Preview Entries <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>

                    {!item.isCurrentSession && item.sessionStatus !== 'closed' && (
                      <button
                        type="button"
                        disabled={switchingId === item._id}
                        onClick={() => handleOpenSemester(item._id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-60"
                      >
                        {item.hasEditableCategories ? (
                          <>
                            <Edit3 className="w-3.5 h-3.5" />
                            Open to View / Edit
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            Open Semester View
                          </>
                        )}
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 p-5 space-y-3">
                    {item.categories.map((cat) => (
                      <div
                        key={cat._id}
                        className="rounded-xl bg-white border border-slate-200 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-semibold text-sm text-navy-900">
                            {cat.category?.categoryName} ({cat.entryCount} entries)
                          </div>
                          <StatusBadge status={cat.submissionStatus} />
                        </div>

                        {cat.entries?.length > 0 ? (
                          <ul className="space-y-1.5 text-xs text-slate-700 pl-4 list-disc">
                            {cat.entries.map((entry, idx) => (
                              <li key={entry.entryId || idx}>
                                <span className="font-semibold text-navy-900">{entry.title}</span>
                                {entry.date && (
                                  <span className="text-slate-400"> ({entry.date})</span>
                                )}
                                {entry.details && (
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {entry.details}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-400">No entries recorded.</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

