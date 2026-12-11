import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CalendarDays, ArrowLeft, ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useFaculty } from '../context/FacultyContext';

export default function SemesterSelectionPage() {
  const { config, draftFaculty, draftPeriod, setDraftPeriod } = useFaculty();
  const navigate = useNavigate();

  useEffect(() => {
    if (!draftFaculty?.facultyId) {
      navigate('/collect/details', { replace: true });
    }
  }, [draftFaculty, navigate]);

  useEffect(() => {
    if (!draftPeriod.academicYearId && config.academicYears?.length > 0) {
      setDraftPeriod((prev) => ({
        ...prev,
        academicYearId: config.academicYears[0]._id,
      }));
    }
  }, [config.academicYears, draftPeriod.academicYearId, setDraftPeriod]);

  const filteredSemesters = (config.semesters || []).filter(
    (s) => String(s.academicYearId) === String(draftPeriod.academicYearId)
  );

  const handleContinue = () => {
    if (!draftPeriod.academicYearId || !draftPeriod.semesterId) {
      toast.error('Please select both an Academic Year and a Semester.');
      return;
    }
    const chosen = filteredSemesters.find((s) => s._id === draftPeriod.semesterId);
    if (!chosen?.isOpen) {
      toast.error('Submissions are currently closed for the selected semester.');
      return;
    }
    navigate('/collect/categories');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Step 2 of 3 • Collection Period
        </div>
        <h1 className="mt-1 text-2xl font-bold text-navy-900">
          Select Academic Year &amp; Semester
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Submitting as <span className="font-semibold text-navy-800">{draftFaculty.facultyName}</span> ({draftFaculty.facultyId})
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <label className="block text-sm font-semibold text-navy-900 mb-3">
            Academic Year
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(config.academicYears || []).map((year) => {
              const selected = draftPeriod.academicYearId === year._id;
              return (
                <button
                  key={year._id}
                  type="button"
                  onClick={() => setDraftPeriod({ academicYearId: year._id, semesterId: '' })}
                  className={`flex items-center justify-between p-4 rounded-xl border text-left transition ${
                    selected
                      ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CalendarDays className={`w-5 h-5 ${selected ? 'text-teal-700' : 'text-slate-400'}`} />
                    <span className="font-semibold text-sm text-navy-900">{year.yearLabel}</span>
                  </div>
                  {selected && <CheckCircle2 className="w-5 h-5 text-teal-600" />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-navy-900 mb-3">
            Semester
          </label>
          {filteredSemesters.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500">
              No active semesters configured for the selected academic year.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredSemesters.map((sem) => {
                const selected = draftPeriod.semesterId === sem._id;
                return (
                  <button
                    key={sem._id}
                    type="button"
                    disabled={!sem.isOpen}
                    onClick={() =>
                      setDraftPeriod((prev) => ({ ...prev, semesterId: sem._id }))
                    }
                    className={`flex items-start justify-between p-4 rounded-xl border text-left transition ${
                      !sem.isOpen
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : selected
                        ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm text-navy-900">
                        {sem.semesterLabel}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {sem.isOpen
                          ? sem.closingDate
                            ? `Open until ${new Date(sem.closingDate).toLocaleDateString()}`
                            : 'Submissions Open'
                          : 'Submissions Closed'}
                      </div>
                    </div>
                    {!sem.isOpen ? (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    ) : selected ? (
                      <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <Link
            to="/collect/details"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <button
            type="button"
            onClick={handleContinue}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition shadow-xs"
          >
            Continue to Categories
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

