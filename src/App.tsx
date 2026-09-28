import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BusinessProvider } from './context/BusinessContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { QrStudioPage } from './pages/QrStudioPage';
import { QuestionBuilderPage } from './pages/QuestionBuilderPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { CustomerReviewPage } from './pages/CustomerReviewPage';
import { AuthPage } from './pages/AuthPage';
import { GoogleOAuthCallbackPage } from './pages/GoogleOAuthCallbackPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ConfigurationErrorScreen } from './components/ConfigurationErrorScreen';
import { isProduction, isSupabaseConfigured } from './lib/supabase';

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
        <BusinessProvider>
          <BrowserRouter>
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

            {/* Public Mobile-First Customer Review Page (Zero Friction - No Auth) */}
            <Route path="/review/:slug" element={<CustomerReviewPage />} />
            <Route path="/review/:slug/:campaign" element={<CustomerReviewPage />} />
            <Route path="/r/:slug" element={<CustomerReviewPage />} />
            <Route path="/r/:slug/:campaign" element={<CustomerReviewPage />} />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </BusinessProvider>
    </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
