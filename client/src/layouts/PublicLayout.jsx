import { Link, Outlet, useLocation } from 'react-router-dom';
import { ClipboardList, ShieldCheck, LayoutDashboard } from 'lucide-react';
import { useFaculty } from '../context/FacultyContext';

export default function PublicLayout() {
  const { sessionToken, dashboardData } = useFaculty();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/presidency-logo.png"
                alt="Presidency University"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-navy-800 truncate leading-tight">
                Presidency University
              </div>
              <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                Faculty Achievement Portal
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            {sessionToken && (
              <Link
                to="/dashboard"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                  location.pathname.startsWith('/dashboard')
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="hidden sm:inline">My Collection</span>
                {dashboardData?.session?.referenceId && (
                  <span className="text-[11px] font-mono bg-teal-600 text-white px-1.5 py-0.5 rounded">
                    {dashboardData.session.referenceId}
                  </span>
                )}
              </Link>
            )}
            <Link
              to="/my-submissions"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                location.pathname === '/my-submissions' || location.pathname === '/resume'
                  ? 'bg-navy-50 text-navy-800 border border-navy-100'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ClipboardList className="w-4 h-4 text-teal-600" />
              <span>View Submitted Details</span>
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-600 hover:text-navy-800 hover:bg-slate-100 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Faculty</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Presidency University • Faculty Achievement Collection Portal</span>
          <span>Public Portal (No Faculty Login Required)</span>
        </div>
      </footer>
    </div>
  );
}

