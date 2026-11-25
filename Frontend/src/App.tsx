import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './auth/AuthContext';
import { BrandingProvider } from './context/BrandingContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { MobileViewNoticeModal } from './components/common/MobileViewNoticeModal';

// Layouts
import { MainLayout } from './layouts/MainLayout';
import { AdminLayout } from './layouts/AdminLayout';

// Pages
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { AutomationPage } from './pages/AutomationPage';
import { JobsPage } from './pages/JobsPage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { ApplicationDetailsPage } from './pages/ApplicationDetailsPage';
import { ActionRequiredPage } from './pages/ActionRequiredPage';
import { ReportsPage } from './pages/ReportsPage';
import { ReportDetailsPage } from './pages/ReportDetailsPage';
import { ProfilePage } from './pages/ProfilePage';
import { PreferencesPage } from './pages/PreferencesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage';
import { InterviewExperiencePage } from './pages/InterviewExperiencePage';
import { SalaryInsightsPage } from './pages/SalaryInsightsPage';
import { CoverLetterPage } from './pages/CoverLetterPage';
import { CareerRoadmapPage } from './pages/CareerRoadmapPage';
import { SupportPage } from './pages/SupportPage';

// Admin Pages
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminJobsPage } from './pages/AdminJobsPage';
import { AdminJobPreparationsPage } from './pages/AdminJobPreparationsPage';
import { AdminProjectsPage } from './pages/AdminProjectsPage';
import { AdminInterviewsPage } from './pages/AdminInterviewsPage';
import { AdminSupportPage } from './pages/AdminSupportPage';
import { AdminApplicationsPage } from './pages/AdminApplicationsPage';
import { AdminSourcesPage } from './pages/AdminSourcesPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { AdminSeoPage } from './pages/AdminSeoPage';
import { AdminBrandingPage } from './pages/AdminBrandingPage';
import { AdminEarningsPage } from './pages/AdminEarningsPage';
import { AdminAiToolsPage } from './pages/AdminAiToolsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <BrandingProvider>
          <AuthProvider>
            <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Candidate SaaS Routes */}
            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/automation" element={<AutomationPage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/jobs/:jobId" element={<JobDetailsPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:identifier" element={<ProjectDetailsPage />} />
              <Route path="/interviews" element={<InterviewExperiencePage />} />
              <Route path="/salary-insights" element={<SalaryInsightsPage />} />
              <Route path="/cover-letter" element={<CoverLetterPage />} />
              <Route path="/cover-letters" element={<CoverLetterPage />} />
              <Route path="/career-roadmap" element={<CareerRoadmapPage />} />
              <Route path="/roadmap" element={<CareerRoadmapPage />} />
              <Route path="/applications" element={<ApplicationsPage />} />
              <Route path="/applications/:applicationId" element={<ApplicationDetailsPage />} />
              <Route path="/action-required" element={<ActionRequiredPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/reports/:reportId" element={<ReportDetailsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/preferences" element={<PreferencesPage />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute requireAdmin>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Admin Authentication */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/forgot-password" element={<AdminLoginPage />} />
            <Route path="/admin/reset-password" element={<AdminLoginPage />} />

            {/* Admin Console Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="jobs" element={<AdminJobsPage />} />
              <Route path="preparations" element={<AdminJobPreparationsPage />} />
              <Route path="ai-tools" element={<AdminAiToolsPage />} />
              <Route path="projects" element={<AdminProjectsPage />} />
              <Route path="interviews" element={<AdminInterviewsPage />} />
              <Route path="earnings" element={<AdminEarningsPage />} />
              <Route path="support" element={<AdminSupportPage />} />
              <Route path="applications" element={<AdminApplicationsPage />} />
              <Route path="sources" element={<AdminSourcesPage />} />
              <Route path="integrations" element={<SettingsPage />} />
              <Route path="seo" element={<AdminSeoPage />} />
              <Route path="branding" element={<AdminBrandingPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Default Fallback */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          {/* Global Mobile Device Notice */}
          <MobileViewNoticeModal />
        </AuthProvider>
      </BrandingProvider>
    </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
