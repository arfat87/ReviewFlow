import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BusinessProvider } from './context/BusinessContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NotificationProvider } from './context/NotificationContext';
import { ConfigurationErrorScreen } from './components/ConfigurationErrorScreen';
import { isProduction, isSupabaseConfigured } from './lib/supabase';

// Code-split routes for optimal performance and ultra-fast mobile review funnel loading
const LandingPage = lazy(() => import('./pages/LandingPage').then(m => ({ default: m.LandingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const QrStudioPage = lazy(() => import('./pages/QrStudioPage').then(m => ({ default: m.QrStudioPage })));
const QuestionBuilderPage = lazy(() => import('./pages/QuestionBuilderPage').then(m => ({ default: m.QuestionBuilderPage })));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage').then(m => ({ default: m.ReviewsPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then(m => ({ default: m.OnboardingPage })));
const CustomerReviewPage = lazy(() => import('./pages/CustomerReviewPage').then(m => ({ default: m.CustomerReviewPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then(m => ({ default: m.AuthPage })));
const GoogleOAuthCallbackPage = lazy(() => import('./pages/GoogleOAuthCallbackPage').then(m => ({ default: m.GoogleOAuthCallbackPage })));
const StaffPage = lazy(() => import('./features/staff/StaffPage').then(m => ({ default: m.StaffPage })));
const DestinationsPage = lazy(() => import('./features/destinations/DestinationsPage').then(m => ({ default: m.DestinationsPage })));
const PrivateFeedbackInbox = lazy(() => import('./features/private-feedback/PrivateFeedbackInbox').then(m => ({ default: m.PrivateFeedbackInbox })));
const LiveReviewsPage = lazy(() => import('./features/reviews-manager/LiveReviewsPage').then(m => ({ default: m.LiveReviewsPage })));
const BillingPage = lazy(() => import('./features/billing/BillingPage').then(m => ({ default: m.BillingPage })));
const InvitePage = lazy(() => import('./features/omnichannel/InvitePage').then(m => ({ default: m.InvitePage })));
const EmbedWidgetPage = lazy(() => import('./features/widgets/EmbedWidgetPage').then(m => ({ default: m.EmbedWidgetPage })));
const SeoKeywordsPage = lazy(() => import('./features/seo/SeoKeywordsPage').then(m => ({ default: m.SeoKeywordsPage })));
const SocialAutoPostPage = lazy(() => import('./features/social/SocialAutoPostPage').then(m => ({ default: m.SocialAutoPostPage })));
const CustomerSupportPage = lazy(() => import('./features/support/CustomerSupportPage').then(m => ({ default: m.CustomerSupportPage })));
const EmbedReviewPage = lazy(() => import('./pages/EmbedReviewPage').then(m => ({ default: m.EmbedReviewPage })));

// Isolated lazy-loaded Company Super-Admin Control Panel chunks
const AdminRoute = lazy(() => import('./components/AdminRoute').then(m => ({ default: m.AdminRoute })));
const AdminLayout = lazy(() => import('./features/admin/AdminLayout').then(m => ({ default: m.AdminLayout })));
const AdminOverviewPage = lazy(() => import('./features/admin/AdminOverviewPage').then(m => ({ default: m.AdminOverviewPage })));
const AdminCustomersPage = lazy(() => import('./features/admin/AdminCustomersPage').then(m => ({ default: m.AdminCustomersPage })));
const AdminErrorMonitorPage = lazy(() => import('./features/admin/AdminErrorMonitorPage').then(m => ({ default: m.AdminErrorMonitorPage })));
const AdminSupportDeskPage = lazy(() => import('./features/admin/AdminSupportDeskPage').then(m => ({ default: m.AdminSupportDeskPage })));
const AdminSystemSettingsPage = lazy(() => import('./features/admin/AdminSystemSettingsPage').then(m => ({ default: m.AdminSystemSettingsPage })));

const PageLoadingFallback: React.FC = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center p-6 space-y-3">
    <div className="w-8 h-8 border-3 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
    <span className="text-xs font-semibold text-slate-400">Loading ReviewFlow...</span>
  </div>
);

// Layout with SaaS dashboard navigation
const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 pb-16 lg:pb-0">{children}</main>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  // If running a production build without Supabase credentials, fail securely with clear guidance
  if (isProduction && !isSupabaseConfigured) {
    return <ConfigurationErrorScreen />;
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <BusinessProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoadingFallback />}>
                <Routes>
            {/* Public Marketing Landing */}
            <Route
              path="/"
              element={
                <DashboardLayout>
                  <LandingPage />
                </DashboardLayout>
              }
            />

            {/* Authentication Routes */}
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/signup" element={<AuthPage initialMode="signup" />} />
            <Route path="/forgot-password" element={<AuthPage initialMode="forgot" />} />
            <Route path="/reset-password" element={<AuthPage initialMode="reset" />} />
            <Route path="/auth" element={<Navigate to="/login" replace />} />
            <Route path="/auth/google-callback" element={<GoogleOAuthCallbackPage />} />

            {/* Google Business Profile & Business Onboarding */}
            <Route
              path="/onboarding"
              element={
                <DashboardLayout>
                  <OnboardingPage />
                </DashboardLayout>
              }
            />

            {/* Protected Business Owner SaaS Dashboard Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DashboardPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DashboardPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/new"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DashboardPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/:businessId"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DashboardPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/:businessId/qr"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <QrStudioPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/:businessId/questions"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <QuestionBuilderPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/:businessId/reviews"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <ReviewsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/:businessId/analytics"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <AnalyticsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/:businessId/settings"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SettingsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Primary Direct Dashboard Navigation Aliases */}
            <Route
              path="/qr-studio"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <QrStudioPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/questions"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <QuestionBuilderPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reviews"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <ReviewsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <AnalyticsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SettingsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* SaaS Expansion Routes */}
            <Route
              path="/staff"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <StaffPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/destinations"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DestinationsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/inbox"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <PrivateFeedbackInbox />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/live-reviews"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <LiveReviewsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/billing"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <BillingPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/invites"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <InvitePage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/widgets"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <EmbedWidgetPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/seo-keywords"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SeoKeywordsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/business/:businessId/seo"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SeoKeywordsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/social-autopost"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <SocialAutoPostPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/support"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <CustomerSupportPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Company Super-Admin & Support Control Panel (Strictly RBAC Guarded & Code-Split) */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminLayout />
                </AdminRoute>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="errors" element={<AdminErrorMonitorPage />} />
              <Route path="support" element={<AdminSupportDeskPage />} />
              <Route path="settings" element={<AdminSystemSettingsPage />} />
            </Route>

            {/* Public Mobile-First Customer Review Page & Lightweight Website Embed (Zero Auth) */}
            <Route path="/review/:slug" element={<CustomerReviewPage />} />
            <Route path="/review/:slug/:campaign" element={<CustomerReviewPage />} />
            <Route path="/r/:slug" element={<CustomerReviewPage />} />
            <Route path="/r/:slug/:campaign" element={<CustomerReviewPage />} />
            <Route path="/embed/:slug" element={<EmbedReviewPage />} />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      </BusinessProvider>
      </NotificationProvider>
    </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
