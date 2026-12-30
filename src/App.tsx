import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { ROUTES } from './constants/routes';
import { Spinner } from './components/ui/Spinner';

// Lazy loading des pages
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then(m => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const HelpPage = lazy(() => import('./pages/HelpPage').then(m => ({ default: m.HelpPage })));
const BillingPage = lazy(() => import('./pages/BillingPage').then(m => ({ default: m.BillingPage })));
const PlatformDashboardPage = lazy(() => import('./pages/PlatformDashboardPage').then(m => ({ default: m.PlatformDashboardPage })));
const OrganizationsPage = lazy(() => import('./pages/OrganizationsPage').then(m => ({ default: m.OrganizationsPage })));
const SubscriptionsPage = lazy(() => import('./pages/SubscriptionsPage').then(m => ({ default: m.SubscriptionsPage })));
const PlatformUsersPage = lazy(() => import('./pages/PlatformUsersPage').then(m => ({ default: m.PlatformUsersPage })));
const PlatformSettingsPage = lazy(() => import('./pages/PlatformSettingsPage').then(m => ({ default: m.PlatformSettingsPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage').then(m => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage').then(m => ({ default: m.ProjectDetailPage })));
const ActivitiesPage = lazy(() => import('./pages/ActivitiesPage').then(m => ({ default: m.ActivitiesPage })));
const ActivityDetailPage = lazy(() => import('./pages/ActivityDetailPage').then(m => ({ default: m.ActivityDetailPage })));
const UsersPage = lazy(() => import('./pages/UsersPage').then(m => ({ default: m.UsersPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(m => ({ default: m.ReportsPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then(m => ({ default: m.NotificationsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const AIAssistantPage = lazy(() => import('./pages/AIAssistantPage').then(m => ({ default: m.AIAssistantPage })));

// Composant de chargement pour Suspense
const PageLoader = () => (
  <div className="flex h-[calc(100vh-200px)] w-full items-center justify-center">
    <Spinner size="lg" />
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path={ROUTES.LOGIN} element={<LoginPage />} />
              <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
              <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
              <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
              <Route path={ROUTES.HELP} element={<HelpPage />} />

              {/* Pages réservées aux utilisateurs connectés (sinon redirection vers /login). */}
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  {/* Profil et mot de passe : tous les rôles. */}
                  <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
                  <Route path={ROUTES.AUTH_HELP} element={<HelpPage />} />

                  {/* Espace client. */}
                  <Route element={<ProtectedRoute allowedRoles={['admin', 'manager', 'member']} />}>
                    <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
                    <Route path={ROUTES.PROJECTS} element={<ProjectsPage />} />
                    <Route path={`${ROUTES.PROJECTS}/:id`} element={<ProjectDetailPage />} />
                    <Route path={ROUTES.ACTIVITIES} element={<ActivitiesPage />} />
                    <Route path={`${ROUTES.ACTIVITIES}/:id`} element={<ActivityDetailPage />} />
                    <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />
                    <Route path={ROUTES.AI_ASSISTANT} element={<AIAssistantPage />} />
                  </Route>
                  <Route element={<ProtectedRoute allowedRoles={['admin', 'manager']} />}>
                    <Route path={ROUTES.USERS} element={<UsersPage />} />
                    <Route path={ROUTES.REPORTS} element={<ReportsPage />} />
                  </Route>
                  <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route path={ROUTES.BILLING} element={<BillingPage />} />
                  </Route>

                  {/* Console éditeur. */}
                  <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
                    <Route path={ROUTES.PLATFORM} element={<PlatformDashboardPage />} />
                    <Route path={ROUTES.PLATFORM_ORGANIZATIONS} element={<OrganizationsPage />} />
                    <Route path={ROUTES.PLATFORM_SUBSCRIPTIONS} element={<SubscriptionsPage />} />
                    <Route path={ROUTES.PLATFORM_USERS} element={<PlatformUsersPage />} />
                    <Route path={ROUTES.PLATFORM_SETTINGS} element={<PlatformSettingsPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;