import { useEffect, useState, useCallback } from 'react';
import { CalendarPlus, Plus, Power, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';

export default function AdminAcademicYearsPage() {
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newYearLabel, setNewYearLabel] = useState('');
  const [semForm, setSemForm] = useState({
    academicYearId: '',
    semesterName: 'Odd',
    semesterLabel: '',
    openingDate: '',
    closingDate: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [yRes, sRes] = await Promise.all([
        adminApi.get('/academic-years'),
        adminApi.get('/semesters'),
      ]);
      const yList = yRes.data.academicYears || [];
      setYears(yList);
      setSemesters(sRes.data.semesters || []);
      if (yList.length > 0 && !semForm.academicYearId) {
        setSemForm((p) => ({ ...p, academicYearId: yList[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  }, [semForm.academicYearId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateYear = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/academic-years', { yearLabel: newYearLabel.trim(), isActive: true });
      toast.success(`Academic year ${newYearLabel} added`);
      setNewYearLabel('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add academic year');
    }
  };

  const toggleYearActive = async (year) => {
    try {
      await adminApi.patch(`/academic-years/${year._id}`, { isActive: !year.isActive });
      toast.success('Academic year updated');
      loadData();
    } catch {
      toast.error('Update failed');
    }
  };

  const handleCreateSemester = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/semesters', {
        ...semForm,
        openingDate: semForm.openingDate || null,
        closingDate: semForm.closingDate || null,
        isActive: true,
      });
      toast.success(`Semester "${semForm.semesterLabel}" created`);
      setSemForm((p) => ({ ...p, semesterLabel: '', openingDate: '', closingDate: '' }));
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create semester');
    }
  };

  const toggleSemesterActive = async (sem) => {
    try {
      await adminApi.patch(`/semesters/${sem._id}`, { isActive: !sem.isActive });
      toast.success(`Semester ${sem.isActive ? 'closed' : 'activated'}`);
      loadData();
    } catch {
      toast.error('Failed to update semester');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Academic Year &amp; Semester Management</h1>
        <p className="text-sm text-slate-500">
          Add future academic years, configure Odd/Even semesters, and open or close collection windows without code changes
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-teal-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Academic Years */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-teal-600" />
              Academic Years
            </h2>

            <form onSubmit={handleCreateYear} className="flex gap-2">
              <input
                type="text"
                required
                value={newYearLabel}
                onChange={(e) => setNewYearLabel(e.target.value)}
                placeholder="e.g., 2027–2028"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add Year
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {years.map((y) => (
                <div key={y._id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-navy-900 text-sm">{y.yearLabel}</div>
                    <div className="text-xs text-slate-500">
                      {y.isActive ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleYearActive(y)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      y.isActive
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {y.isActive ? 'Active' : 'Activate'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Semesters */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="text-base font-bold text-navy-900">Add New Semester</h2>

            <form onSubmit={handleCreateSemester} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  required
                  value={semForm.academicYearId}
                  onChange={(e) => setSemForm((p) => ({ ...p, academicYearId: e.target.value }))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select Academic Year</option>
                  {years.map((y) => (
                    <option key={y._id} value={y._id}>
                      {y.yearLabel}
                    </option>
                  ))}
                </select>

                <select
                  required
                  value={semForm.semesterName}
                  onChange={(e) => setSemForm((p) => ({ ...p, semesterName: e.target.value }))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Odd">Odd</option>
                  <option value="Even">Even</option>
                  <option value="Summer">Summer</option>
                </select>
              </div>

              <input
                type="text"
                required
                value={semForm.semesterLabel}
                onChange={(e) => setSemForm((p) => ({ ...p, semesterLabel: e.target.value }))}
                placeholder="Semester Label (e.g., 2027–28 Odd Semester)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Opening Date (Optional)</label>
                  <input
                    type="date"
                    value={semForm.openingDate}
                    onChange={(e) => setSemForm((p) => ({ ...p, openingDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Closing Date (Optional)</label>
                  <input
                    type="date"
                    value={semForm.closingDate}
                    onChange={(e) => setSemForm((p) => ({ ...p, closingDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-700 hover:bg-navy-800 text-white text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                Create Semester
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Existing Semesters
              </h3>
              {semesters.map((s) => (
                <div
                  key={s._id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-navy-900">{s.semesterLabel}</div>
                    <div className="text-xs text-slate-500">
                      Year: {s.academicYearId?.yearLabel} •{' '}
                      {s.closingDate
                        ? `Closes ${new Date(s.closingDate).toLocaleDateString()}`
                        : 'No closing date'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSemesterActive(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      s.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {s.isActive ? 'Open (Click to Close)' : 'Closed (Reopen)'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

