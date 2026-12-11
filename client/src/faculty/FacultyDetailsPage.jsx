import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, ArrowRight, UserCheck } from 'lucide-react';
import { useFaculty } from '../context/FacultyContext';
import { DESIGNATION_OPTIONS } from '../utils/categoryConfig';

export default function FacultyDetailsPage() {
  const { config, draftFaculty, setDraftFaculty } = useFaculty();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: draftFaculty,
  });

  useEffect(() => {
    reset(draftFaculty);
  }, [draftFaculty, reset]);

  const onSubmit = (values) => {
    setDraftFaculty({
      ...values,
      facultyId: values.facultyId.trim().toUpperCase(),
    });
    navigate('/collect/semester');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Step 1 of 3 • Faculty Profile
        </div>
        <h1 className="mt-1 text-2xl font-bold text-navy-900">Faculty Details</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your institutional details for this semester&apos;s achievement collection.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <UserCheck className="w-5 h-5 text-teal-600" />
          <span className="text-sm font-semibold text-navy-800">
            Personal &amp; Departmental Information
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Faculty Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Dr. Ananya Sharma"
              {...register('facultyName', {
                required: 'Faculty Name is required',
                minLength: { value: 2, message: 'Enter at least 2 characters' },
              })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            {errors.facultyName && (
              <p className="mt-1 text-xs text-rose-600">{errors.facultyName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Faculty ID <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., FAC-CSE-104"
              {...register('facultyId', {
                required: 'Faculty ID is required',
                pattern: {
                  value: /^[A-Za-z0-9_-]{2,30}$/,
                  message: 'Use 2–30 letters, numbers, hyphens, or underscores',
                },
              })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            {errors.facultyId && (
              <p className="mt-1 text-xs text-rose-600">{errors.facultyId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Designation <span className="text-rose-500">*</span>
            </label>
            <select
              {...register('designation', { required: 'Designation is required' })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Select Designation</option>
              {DESIGNATION_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {errors.designation && (
              <p className="mt-1 text-xs text-rose-600">{errors.designation.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Department <span className="text-rose-500">*</span>
            </label>
            <select
              {...register('department', { required: 'Department is required' })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              <option value="">Select Department</option>
              {(config.departments || []).map((dept) => (
                <option key={dept._id || dept.name} value={dept.name}>
                  {dept.name}
                </option>
              ))}
            </select>
            {errors.department && (
              <p className="mt-1 text-xs text-rose-600">{errors.department.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email ID <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              placeholder="e.g., ananya.sharma@college.edu"
              {...register('email', {
                required: 'Email ID is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Please enter a valid email address',
                },
              })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Contact Number <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="tel"
              placeholder="e.g., +91 9876543210"
              {...register('contactNumber', {
                pattern: {
                  value: /^$|^[+\d\s()-]{7,20}$/,
                  message: 'Enter a valid phone number',
                },
              })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            {errors.contactNumber && (
              <p className="mt-1 text-xs text-rose-600">{errors.contactNumber.message}</p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition shadow-xs"
          >
            Continue to Semester
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

