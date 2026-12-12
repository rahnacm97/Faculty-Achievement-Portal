import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Power, Loader2, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [catForm, setCatForm] = useState({ categoryName: '', categoryDescription: '' });
  const [deptForm, setDeptForm] = useState({ name: '', code: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, dRes] = await Promise.all([
        adminApi.get('/categories'),
        adminApi.get('/departments'),
      ]);
      setCategories(cRes.data.categories || []);
      setDepartments(dRes.data.departments || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/categories', catForm);
      toast.success('Category added');
      setCatForm({ categoryName: '', categoryDescription: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    }
  };

  const toggleCategory = async (cat) => {
    try {
      await adminApi.patch(`/categories/${cat._id}`, { isActive: !cat.isActive });
      toast.success('Category status updated');
      loadData();
    } catch {
      toast.error('Update failed');
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/departments', deptForm);
      toast.success('Department added');
      setDeptForm({ name: '', code: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add department');
    }
  };

  const toggleDepartment = async (dept) => {
    try {
      await adminApi.patch(`/departments/${dept._id}`, { isActive: !dept.isActive });
      toast.success('Department updated');
      loadData();
    } catch {
      toast.error('Update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Category &amp; Department Management</h1>
        <p className="text-sm text-slate-500">
          Manage achievement categories and configurable institutional departments
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-teal-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Categories */}
          <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="text-base font-bold text-navy-900">
              Achievement Categories ({categories.length})
            </h2>

            <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={catForm.categoryName}
                onChange={(e) => setCatForm((p) => ({ ...p, categoryName: e.target.value }))}
                placeholder="New category name"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={catForm.categoryDescription}
                onChange={(e) =>
                  setCatForm((p) => ({ ...p, categoryDescription: e.target.value }))
                }
                placeholder="Short description"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add Category
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <div key={cat._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-navy-900">
                      {cat.displayOrder}. {cat.categoryName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {cat.categoryDescription}{' '}
                      <span className="text-teal-700 font-medium">
                        • {cat.formFields?.length || 0} question(s)
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/admin/categories/${cat._id}/form`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-50 text-navy-700 hover:bg-navy-100 text-xs font-semibold"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Edit Questions
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        cat.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Departments */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
            <h2 className="text-base font-bold text-navy-900">
              Departments ({departments.length})
            </h2>

            <form onSubmit={handleAddDepartment} className="space-y-2.5">
              <input
                type="text"
                required
                value={deptForm.name}
                onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Department Name"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="Code (e.g., AI&DS)"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-navy-700 hover:bg-navy-800 text-white text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  Add
                </button>
              </div>
            </form>

            <div className="divide-y divide-slate-100">
              {departments.map((d) => (
                <div key={d._id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-navy-900 truncate">{d.name}</div>
                    {d.code && <div className="text-xs text-slate-400">{d.code}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDepartment(d)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                      d.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {d.isActive ? 'Active' : 'Inactive'}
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

