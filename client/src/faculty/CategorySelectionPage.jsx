import { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckSquare, Square, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useFaculty } from '../context/FacultyContext';
import { publicApi, facultyApi } from '../services/api';
import { getCategoryIcon } from '../utils/categoryConfig';

export default function CategorySelectionPage() {
  const {
    config,
    draftFaculty,
    draftPeriod,
    draftSelectedCategories,
    setDraftSelectedCategories,
    sessionToken,
    dashboardData,
    activateSession,
    refreshDashboard,
  } = useFaculty();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isManageMode = searchParams.get('mode') === 'manage' && Boolean(sessionToken);

  const [selected, setSelected] = useState(() => {
    if (isManageMode && dashboardData?.categories) {
      return dashboardData.categories.map((c) => c.category._id);
    }
    return draftSelectedCategories || [];
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isManageMode && (!draftFaculty?.facultyId || !draftPeriod?.semesterId)) {
      navigate('/collect/details', { replace: true });
    }
  }, [isManageMode, draftFaculty, draftPeriod, navigate]);

  useEffect(() => {
    if (!isManageMode) {
      setDraftSelectedCategories(selected);
    }
  }, [selected, isManageMode, setDraftSelectedCategories]);

  const categories = config.categories || [];
  const lockedCategoryIds = new Set(
    isManageMode && dashboardData?.categories
      ? dashboardData.categories
          .filter((c) => c.submissionStatus !== 'Not Started' || c.entryCount > 0)
          .map((c) => c.category._id)
      : []
  );

  const toggleCategory = (catId) => {
    if (lockedCategoryIds.has(catId)) {
      toast('Categories with saved entries or submissions cannot be deselected.');
      return;
    }
    setSelected((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const selectAll = () => {
    setSelected(categories.map((c) => c._id));
  };

  const clearSelection = () => {
    setSelected([...lockedCategoryIds]);
  };

  const handleContinue = async (e) => {
    e.preventDefault();
    if (selected.length === 0) {
      toast.error('Please select at least one achievement category.');
      return;
    }

    setSubmitting(true);

    try {
      if (isManageMode) {
        await facultyApi.patch('/session/categories', { selectedCategories: selected });
        await refreshDashboard();
        toast.success('Selected categories updated.');
        navigate('/dashboard');
        return;
      }

      const { data } = await publicApi.post('/sessions', {
        faculty: draftFaculty,
        academicYearId: draftPeriod.academicYearId,
        semesterId: draftPeriod.semesterId,
        selectedCategories: selected,
      });

      activateSession(data.sessionToken);

      await refreshDashboard();
      toast.success(
        data.resumedExisting
          ? 'Loaded your existing semester collection!'
          : 'Collection session started!'
      );
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to start collection session.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {isManageMode ? 'Manage Categories' : 'Step 3 of 3 • Achievement Categories'}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-navy-900">
            Select Relevant Achievement Categories
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose only the categories you have achievements to report. You will fill and submit each category independently.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3.5 py-1.5 rounded-full bg-navy-50 text-navy-800 border border-navy-100 text-xs font-semibold">
            {selected.length} of {categories.length} Selected
          </span>
          <button
            type="button"
            onClick={selectAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <CheckSquare className="w-3.5 h-3.5 text-teal-600" />
            Select All
          </button>
          <button
            type="button"
            onClick={clearSelection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Square className="w-3.5 h-3.5 text-slate-400" />
            Clear Selection
          </button>
        </div>
      </div>

      <form onSubmit={handleContinue} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const isChecked = selected.includes(cat._id);
            const isLocked = lockedCategoryIds.has(cat._id);
            const Icon = getCategoryIcon(cat.categoryIcon);

            return (
              <label
                key={cat._id}
                onClick={(e) => {
                  e.preventDefault();
                  toggleCategory(cat._id);
                }}
                className={`group cursor-pointer rounded-2xl border p-4 transition flex flex-col justify-between ${
                  isChecked
                    ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-500/20 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isChecked
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-navy-700 group-hover:bg-teal-50 group-hover:text-teal-700'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                        isChecked
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-navy-900 leading-snug">
                    {cat.categoryName}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                    {cat.categoryDescription}
                  </p>
                </div>

                {isLocked && (
                  <div className="mt-3 pt-2 border-t border-teal-200/60 text-[11px] font-medium text-teal-800">
                    Active in collection
                  </div>
                )}
              </label>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <Link
            to={isManageMode ? '/dashboard' : '/collect/semester'}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>

          <button
            type="submit"
            disabled={submitting || selected.length === 0}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition shadow-xs disabled:opacity-60"
          >
            {submitting
              ? 'Preparing Dashboard...'
              : isManageMode
              ? 'Save Categories'
              : 'Continue to My Dashboard'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

