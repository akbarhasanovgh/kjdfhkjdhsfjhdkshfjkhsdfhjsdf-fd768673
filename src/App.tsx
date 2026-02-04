import { Suspense, lazy, memo } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/hooks/useTheme";
import { FullPageLoader, LogoLoader } from "@/components/LoadingSpinner";
import { queryClient } from "@/lib/queryConfig";

// Eagerly load critical pages
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

// Lazy load all other pages for faster initial load
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const Advisor = lazy(() => import("./pages/Advisor"));

// Explore pages
const UniversitiesPage = lazy(() => import("./pages/explore/UniversitiesPage"));
const MajorsPage = lazy(() => import("./pages/explore/MajorsPage"));
const ScholarshipsPage = lazy(() => import("./pages/explore/ScholarshipsPage"));
const ExtracurricularsPage = lazy(() => import("./pages/ExtracurricularsPage"));

// Learning pages
const LearnPage = lazy(() => import("./pages/learning/LearnPage"));
const CoursePlayerPage = lazy(() => import("./pages/learning/CoursePlayerPage"));
const NotebookPage = lazy(() => import("./pages/learning/NotebookPage"));
const ProductivityPage = lazy(() => import("./pages/learning/ProductivityPage"));
const MockTestsPage = lazy(() => import("./pages/learning/MockTestsPage"));

// Content pages
const BlogPage = lazy(() => import("./pages/BlogPage"));
const BlogPostPage = lazy(() => import("./pages/BlogPostPage"));
const PodcastPlayerPage = lazy(() => import("./pages/PodcastPlayerPage"));
const BooksPage = lazy(() => import("./pages/BooksPage"));

// Search
const SearchPage = lazy(() => import("./pages/SearchPage"));

// Admin pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminAnalyticsPage = lazy(() => import("./pages/admin/AdminAnalyticsPage"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const AdminUniversitiesPage = lazy(() => import("./pages/admin/AdminUniversitiesPage"));
const AdminCoursesPage = lazy(() => import("./pages/admin/AdminCoursesPage"));
const AdminStudyHubPage = lazy(() => import("./pages/admin/AdminStudyHubPage"));
const AdminMockTestsPage = lazy(() => import("./pages/admin/AdminMockTestsPage"));
const AdminCustomTestsPage = lazy(() => import("./pages/admin/AdminCustomTestsPage"));
const AdminBlogPage = lazy(() => import("./pages/admin/AdminBlogPage"));
const AdminPodcastsPage = lazy(() => import("./pages/admin/AdminPodcastSeriesPage"));
const AdminBooksPage = lazy(() => import("./pages/admin/AdminBooksPage"));
const AdminVideosPage = lazy(() => import("./pages/admin/AdminVideosPage"));
const AdminBadgesPage = lazy(() => import("./pages/admin/AdminBadgesPage"));
const AdminNotificationsPage = lazy(() => import("./pages/admin/AdminNotificationsPage"));
const AdminExtracurricularsPage = lazy(() => import("./pages/admin/AdminExtracurricularsPage"));
const AdminMajorsPage = lazy(() => import("./pages/admin/AdminMajorsPage"));
const AdminScholarshipsPage = lazy(() => import("./pages/admin/AdminScholarshipsPage"));
const AdminSubscriptionsPage = lazy(() => import("./pages/admin/AdminSubscriptionsPage"));
const AdminBattlePage = lazy(() => import("./pages/admin/AdminBattlePage"));
const AdminTextsPage = lazy(() => import("./pages/admin/AdminTextsPage"));
const AdminPromocodesPage = lazy(() => import("./pages/admin/AdminPromocodesPage"));

// Legal pages
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("./pages/TermsOfServicePage"));

// Pricing page
const PricingPage = lazy(() => import("./pages/PricingPage"));

// Interactive pages
const BattlePage = lazy(() => import("./pages/interactive/BattlePage"));

// Memoized protected route to prevent re-renders
const ProtectedRoute = memo(function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <FullPageLoader />;
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  return <>{children}</>;
});

// Memoized suspense wrapper
const SuspenseWrapper = memo(function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LogoLoader />}>
      {children}
    </Suspense>
  );
});

const AppRoutes = memo(function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/auth" element={<Auth />} />
      
      {/* Explore routes */}
      <Route path="/explore/universities" element={<SuspenseWrapper><UniversitiesPage /></SuspenseWrapper>} />
      <Route path="/explore/majors" element={<SuspenseWrapper><MajorsPage /></SuspenseWrapper>} />
      <Route path="/explore/extracurriculars" element={<SuspenseWrapper><ExtracurricularsPage /></SuspenseWrapper>} />
      <Route path="/explore/scholarships" element={<SuspenseWrapper><ScholarshipsPage /></SuspenseWrapper>} />
      <Route path="/universities" element={<Navigate to="/explore/universities" replace />} />
      <Route path="/extracurriculars" element={<Navigate to="/explore/extracurriculars" replace />} />
      
      {/* Search */}
      <Route path="/search" element={<SuspenseWrapper><SearchPage /></SuspenseWrapper>} />
      
      {/* Tools */}
      <Route path="/advisor" element={<ProtectedRoute><SuspenseWrapper><Advisor /></SuspenseWrapper></ProtectedRoute>} />
      
      {/* Learning */}
      <Route path="/learning" element={<SuspenseWrapper><LearnPage /></SuspenseWrapper>} />
      <Route path="/learning/study" element={<Navigate to="/learning" replace />} />
      <Route path="/learning/dictionary" element={<Navigate to="/learning" replace />} />
      <Route path="/podcasts" element={<Navigate to="/learning" replace />} />
      <Route path="/learning/study/:courseId" element={<SuspenseWrapper><CoursePlayerPage /></SuspenseWrapper>} />
      <Route path="/podcasts/:id" element={<SuspenseWrapper><PodcastPlayerPage /></SuspenseWrapper>} />
      <Route path="/learning/mock-tests" element={<ProtectedRoute><SuspenseWrapper><MockTestsPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/notebook" element={<ProtectedRoute><SuspenseWrapper><NotebookPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/notebook/:id" element={<ProtectedRoute><SuspenseWrapper><NotebookPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/productivity" element={<ProtectedRoute><SuspenseWrapper><ProductivityPage /></SuspenseWrapper></ProtectedRoute>} />
      
      {/* Content */}
      <Route path="/blog" element={<SuspenseWrapper><BlogPage /></SuspenseWrapper>} />
      <Route path="/blog/:id" element={<SuspenseWrapper><BlogPostPage /></SuspenseWrapper>} />
      <Route path="/books" element={<SuspenseWrapper><BooksPage /></SuspenseWrapper>} />
      
      {/* Pricing */}
      <Route path="/pricing" element={<SuspenseWrapper><PricingPage /></SuspenseWrapper>} />
      
      {/* Interactive */}
      <Route path="/interactive/battle" element={<ProtectedRoute><SuspenseWrapper><BattlePage /></SuspenseWrapper></ProtectedRoute>} />
      
      {/* Legal */}
      <Route path="/privacy-policy" element={<SuspenseWrapper><PrivacyPolicyPage /></SuspenseWrapper>} />
      <Route path="/terms-of-service" element={<SuspenseWrapper><TermsOfServicePage /></SuspenseWrapper>} />
      
      {/* Account */}
      <Route path="/dashboard" element={<ProtectedRoute><SuspenseWrapper><Dashboard /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><SuspenseWrapper><Profile /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/onboarding" element={<ProtectedRoute><SuspenseWrapper><Profile /></SuspenseWrapper></ProtectedRoute>} />
      
      {/* Admin Routes */}
      <Route path="/admin" element={<SuspenseWrapper><AdminDashboard /></SuspenseWrapper>} />
      <Route path="/admin/analytics" element={<SuspenseWrapper><AdminAnalyticsPage /></SuspenseWrapper>} />
      <Route path="/admin/users" element={<SuspenseWrapper><AdminUsersPage /></SuspenseWrapper>} />
      <Route path="/admin/universities" element={<SuspenseWrapper><AdminUniversitiesPage /></SuspenseWrapper>} />
      <Route path="/admin/majors" element={<SuspenseWrapper><AdminMajorsPage /></SuspenseWrapper>} />
      <Route path="/admin/courses" element={<SuspenseWrapper><AdminCoursesPage /></SuspenseWrapper>} />
      <Route path="/admin/study-hub" element={<SuspenseWrapper><AdminStudyHubPage /></SuspenseWrapper>} />
      <Route path="/admin/mock-tests" element={<SuspenseWrapper><AdminMockTestsPage /></SuspenseWrapper>} />
      <Route path="/admin/custom-tests" element={<SuspenseWrapper><AdminCustomTestsPage /></SuspenseWrapper>} />
      <Route path="/admin/videos" element={<SuspenseWrapper><AdminVideosPage /></SuspenseWrapper>} />
      <Route path="/admin/extracurriculars" element={<SuspenseWrapper><AdminExtracurricularsPage /></SuspenseWrapper>} />
      <Route path="/admin/scholarships" element={<SuspenseWrapper><AdminScholarshipsPage /></SuspenseWrapper>} />
      <Route path="/admin/blog" element={<SuspenseWrapper><AdminBlogPage /></SuspenseWrapper>} />
      <Route path="/admin/podcasts" element={<SuspenseWrapper><AdminPodcastsPage /></SuspenseWrapper>} />
      <Route path="/admin/books" element={<SuspenseWrapper><AdminBooksPage /></SuspenseWrapper>} />
      <Route path="/admin/badges" element={<SuspenseWrapper><AdminBadgesPage /></SuspenseWrapper>} />
      <Route path="/admin/notifications" element={<SuspenseWrapper><AdminNotificationsPage /></SuspenseWrapper>} />
      <Route path="/admin/subscriptions" element={<SuspenseWrapper><AdminSubscriptionsPage /></SuspenseWrapper>} />
      <Route path="/admin/battle" element={<SuspenseWrapper><AdminBattlePage /></SuspenseWrapper>} />
      <Route path="/admin/texts" element={<SuspenseWrapper><AdminTextsPage /></SuspenseWrapper>} />
      <Route path="/admin/promocodes" element={<SuspenseWrapper><AdminPromocodesPage /></SuspenseWrapper>} />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider delayDuration={200}>
        <Toaster />
        <Sonner position="top-center" richColors closeButton />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
