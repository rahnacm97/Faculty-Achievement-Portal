import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { FacultyProvider } from './context/FacultyContext';
import { AdminProvider } from './context/AdminContext';

import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute';
import { ProtectedSessionRoute } from './components/ProtectedSessionRoute';

import HomePage from './pages/HomePage';
import FacultyDetailsPage from './faculty/FacultyDetailsPage';
import SemesterSelectionPage from './faculty/SemesterSelectionPage';
import CategorySelectionPage from './faculty/CategorySelectionPage';
import FacultyDashboardPage from './faculty/FacultyDashboardPage';
import CategoryFormPage from './faculty/CategoryFormPage';
import SubmissionSummaryPage from './faculty/SubmissionSummaryPage';
import AcknowledgementPage from './faculty/AcknowledgementPage';
import ResumeCollectionPage from './faculty/ResumeCollectionPage';
import PreviousHistoryPage from './faculty/PreviousHistoryPage';

import AdminLoginPage from './admin/AdminLoginPage';
import AdminDashboardPage from './admin/AdminDashboardPage';
import AdminFacultyRecordsPage from './admin/AdminFacultyRecordsPage';
import AdminAchievementsPage from './admin/AdminAchievementsPage';
import AdminAchievementDetailPage from './admin/AdminAchievementDetailPage';
import AdminReportsPage from './admin/AdminReportsPage';
import AdminAcademicYearsPage from './admin/AdminAcademicYearsPage';
import AdminCategoriesPage from './admin/AdminCategoriesPage';
import AdminCategoryFormBuilderPage from './admin/AdminCategoryFormBuilderPage';

export default function App() {
  return (
    <BrowserRouter>
      <AdminProvider>
        <FacultyProvider>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
          <Routes>
            {/* Public Faculty Portal */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/collect/details" element={<FacultyDetailsPage />} />
              <Route path="/collect/semester" element={<SemesterSelectionPage />} />
              <Route path="/collect/categories" element={<CategorySelectionPage />} />
              <Route path="/my-submissions" element={<ResumeCollectionPage />} />
              <Route path="/resume" element={<ResumeCollectionPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedSessionRoute>
                    <FacultyDashboardPage />
                  </ProtectedSessionRoute>
                }
              />
              <Route
                path="/dashboard/category/:categoryId"
                element={
                  <ProtectedSessionRoute>
                    <CategoryFormPage />
                  </ProtectedSessionRoute>
                }
              />
              <Route
                path="/dashboard/summary"
                element={
                  <ProtectedSessionRoute>
                    <SubmissionSummaryPage />
                  </ProtectedSessionRoute>
                }
              />
              <Route
                path="/dashboard/acknowledgement"
                element={
                  <ProtectedSessionRoute>
                    <AcknowledgementPage />
                  </ProtectedSessionRoute>
                }
              />
              <Route
                path="/dashboard/history"
                element={
                  <ProtectedSessionRoute>
                    <PreviousHistoryPage />
                  </ProtectedSessionRoute>
                }
              />
            </Route>

            {/* Admin Portal */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="faculty" element={<AdminFacultyRecordsPage />} />
              <Route path="achievements" element={<AdminAchievementsPage />} />
              <Route path="achievements/:id" element={<AdminAchievementDetailPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="academic-years" element={<AdminAcademicYearsPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="categories/:id/form" element={<AdminCategoryFormBuilderPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </FacultyProvider>
      </AdminProvider>
    </BrowserRouter>
  );
}

