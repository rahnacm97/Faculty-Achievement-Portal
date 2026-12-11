import { useEffect, useState } from 'react';
import { FileSpreadsheet, FileDown, FolderArchive, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';

export default function AdminReportsPage() {
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [filters, setFilters] = useState({
    academicYearId: '',
    semesterId: '',
    department: '',
    facultyName: '',
    facultyCode: '',
    categoryId: '',
    submissionStatus: '',
  });
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    Promise.all([
      adminApi.get('/academic-years'),
      adminApi.get('/semesters'),
      adminApi.get('/categories'),
      adminApi.get('/departments'),
    ])
      .then(([yRes, sRes, cRes, dRes]) => {
        setYears(yRes.data.academicYears || []);
        setSemesters(sRes.data.semesters || []);
        setCategories(cRes.data.categories || []);
        setDepartments(dRes.data.departments || []);
      })
      .catch(() => {});
  }, []);

  const triggerDownload = async (endpoint, filename, extraParams = {}) => {
    setDownloading(`${endpoint}-${extraParams.preset || 'custom'}`);
    try {
      const params = {};
      Object.entries({ ...filters, ...extraParams }).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await adminApi.get(endpoint, { params, responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(
        err.response?.status === 404
          ? 'No matching documents found for ZIP export.'
          : 'Export failed.'
      );
    } finally {
      setDownloading('');
    }
  };

  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Reports &amp; Data Export</h1>
        <p className="text-sm text-slate-500">
          Export multi-entry achievement reports in Excel (.xlsx), CSV, or download supporting documents as a ZIP archive
        </p>
      </div>

      {/* Filters Panel */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
          <Filter className="w-4 h-4 text-teal-600" />
          Export Filters
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <select
            value={filters.academicYearId}
            onChange={(e) =>
              setFilters((p) => ({ ...p, academicYearId: e.target.value, semesterId: '' }))
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Academic Years</option>
            {years.map((y) => (
              <option key={y._id} value={y._id}>
                {y.yearLabel}
              </option>
            ))}
          </select>

          <select
            value={filters.semesterId}
            onChange={(e) => setFilters((p) => ({ ...p, semesterId: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Semesters</option>
            {semesters
              .filter(
                (s) =>
                  !filters.academicYearId ||
                  String(s.academicYearId?._id || s.academicYearId) === filters.academicYearId
              )
              .map((s) => (
                <option key={s._id} value={s._id}>
                  {s.semesterLabel}
                </option>
              ))}
          </select>

          <select
            value={filters.department}
            onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={filters.facultyName}
            onChange={(e) => setFilters((p) => ({ ...p, facultyName: e.target.value }))}
            placeholder="Filter by Faculty Name"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />

          <input
            type="text"
            value={filters.facultyCode}
            onChange={(e) => setFilters((p) => ({ ...p, facultyCode: e.target.value }))}
            placeholder="Filter by Faculty ID"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
          />

          <select
            value={filters.categoryId}
            onChange={(e) => setFilters((p) => ({ ...p, categoryId: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.categoryName}
              </option>
            ))}
          </select>

          <select
            value={filters.submissionStatus}
            onChange={(e) => setFilters((p) => ({ ...p, submissionStatus: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Under Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Draft">Draft</option>
            <option value="PENDING_REVIEW">Pending Review (Submitted + Under Review)</option>
          </select>
        </div>

        <div className="pt-3 flex flex-wrap gap-3 border-t border-slate-100">
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => triggerDownload('/export/excel', `achievements_${stamp}.xlsx`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Filtered to Excel (.xlsx)
          </button>

          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => triggerDownload('/export/csv', `achievements_${stamp}.csv`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-700 hover:bg-navy-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            <FileDown className="w-4 h-4" />
            Export Filtered to CSV
          </button>

          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => triggerDownload('/export/zip', `supporting_documents_${stamp}.zip`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-60"
          >
            <FolderArchive className="w-4 h-4 text-teal-600" />
            Download Supporting Documents (.zip)
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-navy-900">Quick One-Click Reports</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() =>
              triggerDownload('/export/excel', `all_achievements_${stamp}.xlsx`, {
                academicYearId: '',
                semesterId: '',
                department: '',
                facultyName: '',
                facultyCode: '',
                categoryId: '',
                submissionStatus: '',
                preset: 'all',
              })
            }
            className="p-4 rounded-xl border border-slate-200 hover:border-teal-400 text-left transition"
          >
            <div className="text-sm font-semibold text-navy-900">All Records (Excel)</div>
            <div className="text-xs text-slate-500 mt-0.5">Complete database export across all semesters</div>
          </button>

          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() =>
              triggerDownload('/export/excel', `approved_achievements_${stamp}.xlsx`, {
                preset: 'approved',
              })
            }
            className="p-4 rounded-xl border border-slate-200 hover:border-emerald-400 text-left transition"
          >
            <div className="text-sm font-semibold text-emerald-800">Approved Records (Excel)</div>
            <div className="text-xs text-slate-500 mt-0.5">Verified &amp; approved faculty achievements</div>
          </button>

          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() =>
              triggerDownload('/export/excel', `pending_review_${stamp}.xlsx`, {
                preset: 'pending',
              })
            }
            className="p-4 rounded-xl border border-slate-200 hover:border-amber-400 text-left transition"
          >
            <div className="text-sm font-semibold text-amber-800">Pending Reviews (Excel)</div>
            <div className="text-xs text-slate-500 mt-0.5">Submitted &amp; under-review records</div>
          </button>
        </div>
      </div>
    </div>
  );
}

