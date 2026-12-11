import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Printer, Download, Loader2, Edit3 } from 'lucide-react';
import { facultyApi } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { getEntryDisplayTitle } from '../utils/categoryConfig';

export default function SubmissionSummaryPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    facultyApi
      .get('/summary')
      .then((res) => setSummary(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!summary) return null;

  const { session, stats, achievements, documents } = summary;
  const faculty = session.faculty || {};

  const handleDownloadSummary = () => {
    const lines = [
      'FACULTY ACHIEVEMENT COLLECTION PORTAL - SUBMISSION SUMMARY',
      '========================================================',
      `Reference ID: ${session.referenceId}`,
      `Faculty Name: ${faculty.facultyName}`,
      `Faculty ID: ${faculty.facultyId}`,
      `Designation: ${faculty.designation}`,
      `Department: ${faculty.department}`,
      `Email: ${faculty.email}`,
      `Academic Year: ${session.academicYear?.yearLabel}`,
      `Semester: ${session.semester?.semesterLabel}`,
      '',
      `Total Selected Categories: ${stats.totalSelected}`,
      `Not Started: ${stats.notStarted} | Draft: ${stats.draft} | Submitted: ${stats.submitted} | Approved: ${stats.approved} | Rejected: ${stats.rejected}`,
      '',
      'CATEGORY DETAILS:',
    ];

    achievements.forEach((ach, idx) => {
      lines.push(`\n${idx + 1}. ${ach.categoryId?.categoryName} [${ach.submissionStatus}]`);
      (ach.entries || []).forEach((entry, eIdx) => {
        lines.push(`   - Entry ${eIdx + 1}: ${getEntryDisplayTitle(entry)}`);
      });
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Submission_Summary_${session.referenceId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4 text-teal-600" />
            Download Summary
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-700 hover:bg-navy-800 text-white text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            Print Summary
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Faculty Achievement Collection Portal
            </div>
            <h1 className="text-2xl font-bold text-navy-900">Submission Summary</h1>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-slate-400">Reference ID</div>
            <div className="text-lg font-bold font-mono text-navy-900">{session.referenceId}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-xs text-slate-400 block">Faculty Name</span>
            <span className="font-semibold text-navy-900">{faculty.facultyName}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Faculty ID</span>
            <span className="font-semibold text-navy-900 font-mono">{faculty.facultyId}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Department</span>
            <span className="font-semibold text-navy-900">{faculty.department}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Designation</span>
            <span className="font-semibold text-navy-900">{faculty.designation}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Academic Year</span>
            <span className="font-semibold text-navy-900">{session.academicYear?.yearLabel}</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Semester</span>
            <span className="font-semibold text-navy-900">{session.semester?.semesterLabel}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-4 border-t border-slate-100">
          {[
            { label: 'Selected', value: stats.totalSelected },
            { label: 'Not Started', value: stats.notStarted },
            { label: 'Draft', value: stats.draft },
            { label: 'Submitted', value: stats.submitted },
            { label: 'Approved', value: stats.approved },
            { label: 'Rejected', value: stats.rejected },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
              <div className="text-xl font-bold text-navy-900">{stat.value}</div>
              <div className="text-xs text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="space-y-4 pt-2">
          <h2 className="text-base font-bold text-navy-900">Selected Categories Breakdown</h2>
          {achievements.map((ach) => {
            const cat = ach.categoryId || {};
            const catDocs = documents.filter((d) => String(d.achievementId) === String(ach._id));
            const editable = ['Not Started', 'Draft', 'Rejected'].includes(ach.submissionStatus);

            return (
              <div key={ach._id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-semibold text-navy-900">{cat.categoryName}</h3>
                    <StatusBadge status={ach.submissionStatus} />
                  </div>
                  {editable && (
                    <Link
                      to={`/dashboard/category/${cat._id}`}
                      className="no-print inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Continue Editing
                    </Link>
                  )}
                </div>

                {ach.entries?.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-700 pl-4 list-disc">
                    {ach.entries.map((entry, idx) => (
                      <li key={entry.entryId || idx}>
                        <span className="font-medium text-navy-900">
                          {getEntryDisplayTitle(entry)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">No entries added yet.</p>
                )}

                {catDocs.length > 0 && (
                  <div className="text-xs text-slate-500">
                    Attached files: {catDocs.map((d) => d.originalFileName).join(', ')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

