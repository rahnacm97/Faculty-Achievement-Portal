import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Clock,
  FileText,
  Eye,
  Download,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import FilePreviewModal from '../components/FilePreviewModal';
import { CATEGORY_FORM_CONFIG, getEntryDisplayTitle } from '../utils/categoryConfig';

export default function AdminAchievementDetailPage() {
  const { id } = useParams();
  const [achievement, setAchievement] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get(`/achievements/${id}`);
      setAchievement(data.achievement);
      setDocuments(data.documents || []);
      setReviewHistory(data.reviewHistory || []);
      setRemarks(data.achievement?.rejectionRemarks || '');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const fetchDocBlob = useCallback(async (doc) => {
    const res = await adminApi.get(`/documents/${doc._id}`, { responseType: 'blob' });
    return res.data;
  }, []);

  const handleDownloadDoc = async (doc) => {
    try {
      const blob = await fetchDocBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalFileName || 'document';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Unable to download document.');
    }
  };

  const handleReviewAction = async (status) => {
    if (status === 'Rejected' && !remarks.trim()) {
      toast.error('Please enter rejection remarks before rejecting.');
      return;
    }

    setUpdating(true);
    try {
      const { data } = await adminApi.patch(`/achievements/${id}/review`, {
        status,
        remarks: remarks.trim(),
      });
      setAchievement(data.achievement);
      setReviewHistory(data.reviewHistory || []);
      toast.success(data.message || `Updated to ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review update failed.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!achievement) {
    return (
      <div className="text-center py-12 text-slate-500">Achievement record not found.</div>
    );
  }

  const faculty = achievement.facultyId || {};
  const category = achievement.categoryId || {};
  const formCfg = CATEGORY_FORM_CONFIG[category.slug];
  const displayFields =
    category.formFields?.length > 0 ? category.formFields : formCfg?.fields || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/achievements"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Achievement Records
        </Link>
        <StatusBadge status={achievement.submissionStatus} />
      </div>

      {/* Header Info */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              {category.categoryName}
            </div>
            <h1 className="text-xl font-bold text-navy-900 mt-1">
              {faculty.facultyName} ({faculty.facultyId})
            </h1>
          </div>
          <div className="text-xs text-slate-500 text-left sm:text-right">
            <div>Reference ID: <span className="font-mono font-semibold">{achievement.collectionSessionId?.referenceId}</span></div>
            <div>{achievement.semesterId?.semesterLabel}</div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div>
            <span className="text-slate-400 block text-xs">Department</span>
            <span className="font-medium text-navy-900">{faculty.department}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-xs">Designation</span>
            <span className="font-medium text-navy-900">{faculty.designation}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-xs">Email</span>
            <span className="font-medium text-navy-900">{faculty.email}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-xs">Submitted At</span>
            <span className="font-medium text-navy-900">
              {achievement.submittedAt ? new Date(achievement.submittedAt).toLocaleString() : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Entries */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-navy-900">
          Submitted Entries ({achievement.entries?.length || 0})
        </h2>

        {(achievement.entries || []).length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-400">
            No entries have been added yet in this category.
          </div>
        ) : (
          achievement.entries.map((entry, idx) => {
            const entryDocs = documents.filter((d) => d.entryId === entry.entryId);
            return (
              <div
                key={entry.entryId || idx}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-navy-900">
                    #{idx + 1}: {getEntryDisplayTitle(entry, displayFields)}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  {displayFields.map((field) => {
                    const rawVal = entry[field.name];
                    const formattedVal =
                      field.type === 'file'
                        ? `${entryDocs.filter((d) => d.fieldName === field.name).length} file(s) attached`
                        : Array.isArray(rawVal)
                        ? rawVal.length > 0
                          ? rawVal.join(', ')
                          : '—'
                        : rawVal || '—';
                    return (
                      <div
                        key={field.name}
                        className={
                          field.fullWidth || ['textarea', 'checkbox', 'radio', 'file'].includes(field.type)
                            ? 'sm:col-span-2'
                            : ''
                        }
                      >
                        <span className="text-xs text-slate-400 block">{field.label}</span>
                        <span className="font-medium text-slate-800 break-words">
                          {formattedVal}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Documents */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-600 mb-2">
                    Supporting Documents ({entryDocs.length})
                  </div>
                  {entryDocs.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {entryDocs.map((doc) => (
                        <div
                          key={doc._id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                        >
                          <FileText className="w-3.5 h-3.5 text-teal-600" />
                          <span className="font-medium text-slate-700 max-w-[200px] truncate">
                            {doc.originalFileName}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="text-teal-700 hover:text-teal-800 font-semibold inline-flex items-center gap-0.5"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadDoc(doc)}
                            className="text-navy-700 hover:text-navy-900 font-semibold inline-flex items-center gap-0.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Save
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">No documents attached.</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Review Actions */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-navy-900">Admin Review &amp; Decision</h2>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Remarks (required when rejecting; optional when approving or reopening)
          </label>
          <textarea
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Enter review notes, correction instructions, or rejection reason..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={updating}
            onClick={() => handleReviewAction('Approved')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            Approve Category
          </button>

          <button
            type="button"
            disabled={updating}
            onClick={() => handleReviewAction('Under Review')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Clock className="w-4 h-4" />
            Mark Under Review
          </button>

          <button
            type="button"
            disabled={updating}
            onClick={() => handleReviewAction('Rejected')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            <XCircle className="w-4 h-4" />
            Reject with Remarks
          </button>

          <button
            type="button"
            disabled={updating}
            onClick={() => handleReviewAction('Draft')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold disabled:opacity-60"
          >
            <RotateCcw className="w-4 h-4" />
            Reopen for Faculty Edit
          </button>
        </div>
      </div>

      {/* Review History */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
        <h2 className="text-base font-bold text-navy-900 mb-3">Review History</h2>
        {reviewHistory.length === 0 ? (
          <p className="text-sm text-slate-400">No review actions recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {reviewHistory.map((h) => (
              <div
                key={h._id}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-semibold text-navy-900">{h.adminName}</span> updated
                  status from <strong>{h.previousStatus}</strong> →{' '}
                  <strong>{h.newStatus}</strong>
                  {h.remarks && <div className="mt-1 text-slate-600">Remarks: {h.remarks}</div>}
                </div>
                <span className="text-slate-400">
                  {new Date(h.reviewedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <FilePreviewModal
        doc={previewDoc}
        fetchBlob={fetchDocBlob}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}

