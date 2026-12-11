import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Loader2, Eye } from 'lucide-react';
import { adminApi } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const STATUS_OPTIONS = [
  'Not Started',
  'Draft',
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
];

export default function AdminAchievementsPage() {
  const [searchParams] = useSearchParams();
  const initialFacultyId = searchParams.get('facultyId') || '';

  const [achievements, setAchievements] = useState([]);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [search, setSearch] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [department, setDepartment] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [submissionStatus, setSubmissionStatus] = useState('');
  const [loading, setLoading] = useState(true);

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

  const fetchAchievements = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (initialFacultyId && !search) params.facultyId = initialFacultyId;
      if (search.trim()) params.search = search.trim();
      if (academicYearId) params.academicYearId = academicYearId;
      if (semesterId) params.semesterId = semesterId;
      if (department) params.department = department;
      if (categoryId) params.categoryId = categoryId;
      if (submissionStatus) params.submissionStatus = submissionStatus;

      const { data } = await adminApi.get('/achievements', { params });
      setAchievements(data.achievements || []);
    } finally {
      setLoading(false);
    }
  }, [initialFacultyId, search, academicYearId, semesterId, department, categoryId, submissionStatus]);

  useEffect(() => {
    const t = setTimeout(fetchAchievements, 200);
    return () => clearTimeout(t);
  }, [fetchAchievements]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Achievement Records &amp; Review</h1>
        <p className="text-sm text-slate-500">
          Filter submitted categories, inspect entries &amp; documents, and approve or reject submissions
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Faculty Name, ID, or Email..."
            className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>

        <select
          value={academicYearId}
          onChange={(e) => {
            setAcademicYearId(e.target.value);
            setSemesterId('');
          }}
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
          value={semesterId}
          onChange={(e) => setSemesterId(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Semesters</option>
          {semesters
            .filter(
              (s) =>
                !academicYearId ||
                String(s.academicYearId?._id || s.academicYearId) === academicYearId
            )
            .map((s) => (
              <option key={s._id} value={s._id}>
                {s.semesterLabel}
              </option>
            ))}
        </select>

        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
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
          value={submissionStatus}
          onChange={(e) => setSubmissionStatus(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Records Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-teal-600" />
          </div>
        ) : achievements.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            No achievement records found for these filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Faculty</th>
                  <th className="px-4 py-3">Semester</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Entries</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {achievements.map((ach) => (
                  <tr key={ach._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-navy-900">
                        {ach.facultyId?.facultyName}
                      </div>
                      <div className="text-xs text-slate-500">
                        <span className="font-mono text-teal-700">{ach.facultyId?.facultyId}</span>{' '}
                        • {ach.facultyId?.department}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <div>{ach.semesterId?.semesterLabel}</div>
                      <div className="font-mono text-slate-400">
                        {ach.collectionSessionId?.referenceId}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-navy-900">
                      {ach.categoryId?.categoryName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 font-semibold">
                      {ach.entries?.length || 0}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={ach.submissionStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/admin/achievements/${ach._id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect &amp; Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

