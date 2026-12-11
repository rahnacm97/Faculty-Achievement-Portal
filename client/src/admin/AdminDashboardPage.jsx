import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FolderKanban,
  CheckCircle2,
  Clock,
  XCircle,
  Send,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { adminApi } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const PIE_COLORS = ['#94a3b8', '#f59e0b', '#0d9488', '#0284c7', '#10b981', '#e11d48'];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [academicYearId, setAcademicYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.get('/academic-years'), adminApi.get('/semesters')])
      .then(([yRes, sRes]) => {
        setYears(yRes.data.academicYears || []);
        setSemesters(sRes.data.semesters || []);
      })
      .catch(() => {});
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (academicYearId) params.academicYearId = academicYearId;
      if (semesterId) params.semesterId = semesterId;
      const res = await adminApi.get('/dashboard', { params });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [academicYearId, semesterId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredSemesters = academicYearId
    ? semesters.filter((s) => String(s.academicYearId?._id || s.academicYearId) === academicYearId)
    : semesters;

  const summary = data?.summary || {};
  const kpis = [
    { label: 'Total Faculty Members', value: summary.totalFacultyMembers ?? 0, icon: Users, color: 'text-navy-700 bg-navy-50' },
    { label: 'Total Achievement Records', value: summary.totalAchievementRecords ?? 0, icon: FolderKanban, color: 'text-teal-700 bg-teal-50' },
    { label: 'Submitted Categories', value: summary.totalSubmittedCategories ?? 0, icon: Send, color: 'text-sky-700 bg-sky-50' },
    { label: 'Pending Reviews', value: summary.pendingReviews ?? 0, icon: Clock, color: 'text-amber-700 bg-amber-50' },
    { label: 'Approved Records', value: summary.approvedRecords ?? 0, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Rejected Records', value: summary.rejectedRecords ?? 0, icon: XCircle, color: 'text-rose-700 bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Institutional overview of semester-wise faculty achievement submissions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={academicYearId}
            onChange={(e) => {
              setAcademicYearId(e.target.value);
              setSemesterId('');
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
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
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
          >
            <option value="">All Semesters</option>
            {filteredSemesters.map((s) => (
              <option key={s._id} value={s._id}>
                {s.semesterLabel}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && !data ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${kpi.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="mt-3 text-2xl font-bold text-navy-900">{kpi.value}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{kpi.label}</div>
                </div>
              );
            })}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-navy-900 mb-4">
                Entries by Achievement Category
              </h2>
              <div className="h-72">
                {data?.charts?.byCategory?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.charts.byCategory.slice(0, 8)} margin={{ bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 10 }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="entries" name="Entries" fill="#0d9488" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    No category data available yet
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-navy-900 mb-4">Status Breakdown</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={(data?.charts?.byStatus || []).filter((s) => s.count > 0)}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {(data?.charts?.byStatus || []).map((entry, idx) => (
                        <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Department Chart & Recent Submissions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-navy-900 mb-4">
                Department-wise Submissions
              </h2>
              <div className="h-64">
                {data?.charts?.byDepartment?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.charts.byDepartment}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="submissions" name="Submissions" fill="#0f3d5e" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    No department submissions yet
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-navy-900">Recent Submissions</h2>
                <Link
                  to="/admin/achievements"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data?.recentSubmissions?.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {data.recentSubmissions.map((item) => (
                    <Link
                      key={item._id}
                      to={`/admin/achievements/${item._id}`}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-navy-900 truncate">
                          {item.facultyId?.facultyName} ({item.facultyId?.facultyId})
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {item.categoryId?.categoryName} • {item.entries?.length || 0} entries
                        </div>
                      </div>
                      <StatusBadge status={item.submissionStatus} />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  No submissions recorded yet.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

