import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Loader2, ExternalLink, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';

export default function AdminFacultyRecordsPage() {
  const [records, setRecords] = useState([]);
  const [years, setYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [loading, setLoading] = useState(true);
  const [issuedToken, setIssuedToken] = useState(null);

  useEffect(() => {
    Promise.all([
      adminApi.get('/academic-years'),
      adminApi.get('/semesters'),
      adminApi.get('/departments'),
    ])
      .then(([yRes, sRes, dRes]) => {
        setYears(yRes.data.academicYears || []);
        setSemesters(sRes.data.semesters || []);
        setDepartments(dRes.data.departments || []);
      })
      .catch(() => {});
  }, []);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (department) params.department = department;
      if (academicYearId) params.academicYearId = academicYearId;
      if (semesterId) params.semesterId = semesterId;
      const { data } = await adminApi.get('/faculty', { params });
      setRecords(data.records || []);
    } finally {
      setLoading(false);
    }
  }, [search, department, academicYearId, semesterId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecords();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const handleResetToken = async (sessionId) => {
    try {
      const { data } = await adminApi.post(`/sessions/${sessionId}/regenerate-token`);
      setIssuedToken(data);
      toast.success(`New resume token generated for ${data.referenceId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to regenerate resume token');
    }
  };

  return (
    <div className="space-y-6">
      {issuedToken && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-amber-950">
            <strong>New Resume Credentials Issued:</strong> Reference ID{' '}
            <code className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-amber-200">
              {issuedToken.referenceId}
            </code>{' '}
            • Resume Token{' '}
            <code className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-amber-200">
              {issuedToken.resumeToken}
            </code>
          </div>
          <button
            type="button"
            onClick={() => setIssuedToken(null)}
            className="text-xs font-semibold text-amber-900 underline self-start sm:self-auto"
          >
            Dismiss
          </button>
        </div>
      )}
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Faculty Records</h1>
        <p className="text-sm text-slate-500">
          Search faculty members and inspect semester-wise collection progress
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Faculty Name or ID..."
            className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>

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
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-teal-600" />
          </div>
        ) : records.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            No faculty records match the selected criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Faculty</th>
                  <th className="px-4 py-3">Department &amp; Designation</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Semester Sessions</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((fac) => (
                  <tr key={fac._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-navy-900">{fac.facultyName}</div>
                      <div className="text-xs font-mono text-teal-700">{fac.facultyId}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-700">{fac.department}</div>
                      <div className="text-xs text-slate-500">{fac.designation}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-700 text-xs">{fac.email}</div>
                      {fac.contactNumber && (
                        <div className="text-xs text-slate-400">{fac.contactNumber}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="space-y-1.5">
                        {fac.sessions?.map((s) => (
                          <div
                            key={s._id}
                            className="text-xs rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-semibold text-navy-800">
                                {s.semester?.semesterLabel}
                              </span>{' '}
                              <span className="font-mono text-slate-500">({s.referenceId})</span>
                              <div className="text-[11px] text-slate-600 mt-0.5">
                                {s.submittedCount}/{s.selectedCount} submitted • {s.totalEntries} entries
                                • {s.approvedCount} approved
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResetToken(s._id)}
                              title="Generate a new Resume Token if faculty misplaced theirs"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-medium text-slate-700 shrink-0"
                            >
                              <KeyRound className="w-3 h-3 text-teal-600" />
                              Reset Token
                            </button>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/admin/achievements?facultyId=${fac._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-50 text-navy-700 hover:bg-navy-100 text-xs font-semibold"
                      >
                        View Submissions
                        <ExternalLink className="w-3.5 h-3.5" />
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

