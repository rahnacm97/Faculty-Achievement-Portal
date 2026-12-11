import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Download,
  Printer,
  ArrowRight,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useFaculty } from '../context/FacultyContext';

export default function AcknowledgementPage() {
  const { dashboardData, oneTimeCredentials } = useFaculty();

  const session = dashboardData?.session || {};
  const referenceId = oneTimeCredentials?.referenceId || session.referenceId || '';
  const resumeToken = oneTimeCredentials?.resumeToken || '';
  const faculty = oneTimeCredentials?.faculty || session.faculty || {};
  const semesterLabel =
    oneTimeCredentials?.semester?.semesterLabel || session.semester?.semesterLabel || '';

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied to clipboard`);
    } catch {
      toast.error('Unable to copy automatically.');
    }
  };

  const downloadReceipt = () => {
    const content = [
      'FACULTY ACHIEVEMENT COLLECTION PORTAL - ACKNOWLEDGEMENT',
      '======================================================',
      `Faculty Name: ${faculty.facultyName || ''}`,
      `Faculty ID: ${faculty.facultyId || ''}`,
      `Department: ${faculty.department || ''}`,
      `Semester: ${semesterLabel}`,
      '',
      `Reference ID: ${referenceId}`,
      resumeToken
        ? `Resume Token: ${resumeToken}`
        : 'Resume Token: (Provided at initial session creation — keep confidential)',
      '',
      'HOW TO RESUME LATER:',
      `1. Open ${window.location.origin}/resume`,
      '2. Enter your Reference ID and Resume Token.',
      '3. Complete and submit any remaining achievement categories.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Acknowledgement_${referenceId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-10 shadow-xs space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">
              Collection Session Acknowledgement
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Your semester achievement collection is active. Use the credentials below to resume
              your remaining categories anytime.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-navy-900 text-white p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs uppercase tracking-wider text-teal-300 font-semibold">
                Unique Submission Reference ID
              </div>
              <div className="mt-1 text-2xl font-mono font-bold tracking-wide">{referenceId}</div>
            </div>
            <button
              type="button"
              onClick={() => copyText(referenceId, 'Reference ID')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium self-start"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy ID
            </button>
          </div>

          {resumeToken ? (
            <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                  Secret Resume Token (Shown Only Once)
                </div>
                <div className="mt-1 text-xl font-mono font-bold tracking-wider text-amber-200">
                  {resumeToken}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyText(resumeToken, 'Resume Token')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium self-start"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Token
              </button>
            </div>
          ) : (
            <div className="pt-4 border-t border-white/15 text-xs text-slate-300 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-teal-300 shrink-0" />
              Your secret Resume Token was issued when this session was first created and is stored securely as an irreversible hash.
            </div>
          )}
        </div>

        {resumeToken && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Important:</strong> Please copy, download, or print this acknowledgement now.
              For security, your Resume Token is hashed in the database and cannot be recovered if lost.
            </div>
          </div>
        )}

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 space-y-1.5">
          <div className="font-semibold text-navy-900">Resume Instructions</div>
          <p className="text-xs text-slate-600">
            To continue later, visit the Resume Collection page at{' '}
            <span className="font-mono text-teal-700">{window.location.origin}/resume</span> and
            enter your Reference ID and Resume Token.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={downloadReceipt}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-teal-600" />
              Download Acknowledgement
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-4 h-4 text-navy-700" />
              Print
            </button>
          </div>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition"
          >
            Go to My Achievement Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

