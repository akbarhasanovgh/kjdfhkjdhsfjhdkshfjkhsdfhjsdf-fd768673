import { Suspense, lazy, memo } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/hooks/useTheme";
import { FullPageLoader, LogoLoader } from "@/components/LoadingSpinner";
import { queryClient } from "@/lib/queryConfig";
import { BoardTransitionProvider } from "@/lib/boardTransition";
import { GuestPreviewGate } from "@/components/GuestPreviewGate";
import { useIsAdmin } from "@/hooks/useAdmin";

// Defer non-critical UI shell: toasters + offline banner aren't needed for
// first paint. Loading them lazily shaves their JS (and their framer-motion /
// radix dependencies) out of the initial bundle.
const Toaster = lazy(() => import("@/components/ui/toaster").then(m => ({ default: m.Toaster })));
const Sonner = lazy(() => import("@/components/ui/sonner").then(m => ({ default: m.Toaster })));
const OfflineBanner = lazy(() => import("@/components/OfflineBanner").then(m => ({ default: m.OfflineBanner })));

// Eagerly load critical pages
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";


// Lazy load all other pages for faster initial load
// Dashboard merged into Profile
const Profile = lazy(() => import("./pages/Profile"));
const Advisor = lazy(() => import("./pages/Advisor"));

// Explore page (merged)
const ExplorePage = lazy(() => import("./pages/ExplorePage"));
const HomePage = lazy(() => import("./pages/HomePage"));
const WelcomePage = lazy(() => import("./pages/WelcomePage"));

// Learning pages
const LearnPage = lazy(() => import("./pages/learning/LearnPage"));
const NotebookPage = lazy(() => import("./pages/learning/NotebookPage"));
const ProductivityPage = lazy(() => import("./pages/learning/ProductivityPage"));
const MockTestsPage = lazy(() => import("./pages/learning/MockTestsPage"));
const CoursesPage = lazy(() => import("./pages/learning/CoursesPage"));
const BoardDashboard = lazy(() => import("./pages/learning/BoardDashboard"));
const BoardViewPage = lazy(() => import("./pages/learning/BoardViewPage"));
const VocabularyPage = lazy(() => import("./pages/learning/VocabularyPage"));
const StoriesPage = lazy(() => import("./pages/learning/StoriesPage"));
const StoryViewPage = lazy(() => import("./pages/learning/StoryViewPage"));
const ScrollPage = lazy(() => import("./pages/learning/ScrollPage"));
const BooksPage = lazy(() => import("./pages/learning/BooksPage"));
const BookReaderPage = lazy(() => import("./pages/learning/BookReaderPage"));
const OriginalViewPage = lazy(() => import("./pages/learning/OriginalViewPage"));

// Prepare pages
const PreparePage = lazy(() => import("./pages/prepare/PreparePage"));
const ExamPrepPage = lazy(() => import("./pages/prepare/ExamPrepPage"));
const LessonPage = lazy(() => import("./pages/prepare/LessonPage"));
const IELTSPracticePage = lazy(() => import("./pages/prepare/IELTSPracticePage"));
const IELTSTestPage = lazy(() => import("./pages/prepare/IELTSTestPage"));

// Content pages
const BlogPage = lazy(() => import("./pages/BlogPage"));
const BlogPostPage = lazy(() => import("./pages/BlogPostPage"));


// Search
const SearchPage = lazy(() => import("./pages/SearchPage"));

// Admin pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const AdminUniversitiesPage = lazy(() => import("./pages/admin/AdminUniversitiesPage"));

const AdminStudyHubPage = lazy(() => import("./pages/admin/AdminStudyHubPage"));
const AdminMockTestsPage = lazy(() => import("./pages/admin/AdminMockTestsPage"));
const AdminCustomTestsPage = lazy(() => import("./pages/admin/AdminCustomTestsPage"));
const AdminBlogPage = lazy(() => import("./pages/admin/AdminBlogPage"));


const AdminVideosPage = lazy(() => import("./pages/admin/AdminVideosPage"));
const AdminBadgesPage = lazy(() => import("./pages/admin/AdminBadgesPage"));
const AdminNotificationsPage = lazy(() => import("./pages/admin/AdminNotificationsPage"));
const AdminExtracurricularsPage = lazy(() => import("./pages/admin/AdminExtracurricularsPage"));

const AdminScholarshipsPage = lazy(() => import("./pages/admin/AdminScholarshipsPage"));
const AdminSubscriptionsPage = lazy(() => import("./pages/admin/AdminSubscriptionsPage"));

const AdminTextsPage = lazy(() => import("./pages/admin/AdminTextsPage"));
const AdminPromocodesPage = lazy(() => import("./pages/admin/AdminPromocodesPage"));
const AdminAvatarsPage = lazy(() => import("./pages/admin/AdminAvatarsPage"));
const AdminReferralsPage = lazy(() => import("./pages/admin/AdminReferralsPage"));
const AdminIELTSPage = lazy(() => import("./pages/admin/AdminIELTSPage"));
const AdminVocabularyPage = lazy(() => import("./pages/admin/AdminVocabularyPage"));
const AdminAnnouncementsPage = lazy(() => import("./pages/admin/AdminAnnouncementsPage"));
const AdminFeedbackPage = lazy(() => import("./pages/admin/AdminFeedbackPage"));
const AdminQuestionReportsPage = lazy(() => import("./pages/admin/AdminQuestionReportsPage"));
const AdminStoriesPage = lazy(() => import("./pages/admin/AdminStoriesPage"));
const AdminMemesPage = lazy(() => import("./pages/admin/AdminMemesPage"));
const AdminReelsPage = lazy(() => import("./pages/admin/AdminReelsPage"));
const AdminWikiArticlesPage = lazy(() => import("./pages/admin/AdminWikiArticlesPage"));
const AdminBooksPage = lazy(() => import("./pages/admin/AdminBooksPage"));
const AdminPodcastsPage = lazy(() => import("./pages/admin/AdminPodcastsPage"));
const AdminCinemaPage = lazy(() => import("./pages/admin/AdminCinemaPage"));
const AdminOriginalsPage = lazy(() => import("./pages/admin/AdminOriginalsPage"));
const AdminLandingVideoPage = lazy(() => import("./pages/admin/AdminLandingVideoPage"));
const AdminPagePreviewsPage = lazy(() => import("./pages/admin/AdminPagePreviewsPage"));
// Legal pages
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("./pages/TermsOfServicePage"));

// Pricing page
const PricingPage = lazy(() => import("./pages/PricingPage"));

// Test harness (e2e only) — no auth, no network
const SelectionLookupHarness = lazy(() => import("./pages/__test/SelectionLookupHarness"));

// Settings
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

// Stats
const StatsPage = lazy(() => import("./pages/StatsPage"));

// Interactive pages
const InteractivePage = lazy(() => import("./pages/InteractivePage"));

// Games
const GamesHubPage = lazy(() => import("./pages/games/GamesHubPage"));
const MemoryMatchPage = lazy(() => import("./pages/games/MemoryMatchPage"));
const FortuneWheelPage = lazy(() => import("./pages/games/FortuneWheelPage"));
const FlagsGuessPage = lazy(() => import("./pages/games/FlagsGuessPage"));
const CrosswordPage = lazy(() => import("./pages/games/CrosswordPage"));
const ChessPage = lazy(() => import("./pages/games/ChessPage"));
const SATBattlePage = lazy(() => import("./pages/games/SATBattlePage"));

// Portfolio
const PortfolioBuilderPage = lazy(() => import("./pages/PortfolioBuilderPage"));
const PublicPortfolioPage = lazy(() => import("./pages/PublicPortfolioPage"));


// Memoized protected route to prevent re-renders
const ProtectedRoute = memo(function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <FullPageLoader />;
  }
  
  if (!user) {
    // Render an in-place "preview" gate instead of redirecting to /auth.
    // Lets unauthenticated visitors freely browse the sidebar and see what
    // each section unlocks once they sign up.
    return <GuestPreviewGate />;
  }
  
  return <>{children}</>;
});

// Admin-only route: gates lazy admin chunk imports behind a role check so
// non-admins never download admin code. Server-side enforcement lives in RLS
// (is_admin()) on every admin-managed table.
const AdminRoute = memo(function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isLoading: roleLoading } = useIsAdmin();

  if (authLoading || roleLoading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    // Silent redirect — do not reveal that an admin area exists.
    return <Navigate to="/" replace />;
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
      {/* Welcome page — calm intro with sidebar; /home is the personal command center */}
      <Route path="/" element={<SuspenseWrapper><WelcomePage /></SuspenseWrapper>} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/home" element={<ProtectedRoute><SuspenseWrapper><HomePage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/stats" element={<ProtectedRoute><SuspenseWrapper><StatsPage /></SuspenseWrapper></ProtectedRoute>} />

      {/* Explore */}
      <Route path="/explore" element={<SuspenseWrapper><ExplorePage /></SuspenseWrapper>} />
      <Route path="/explore/universities" element={<Navigate to="/explore" replace />} />
      <Route path="/explore/extracurriculars" element={<Navigate to="/explore" replace />} />
      <Route path="/explore/scholarships" element={<Navigate to="/explore" replace />} />
      <Route path="/universities" element={<Navigate to="/explore" replace />} />
      <Route path="/extracurriculars" element={<Navigate to="/explore" replace />} />
      
      {/* Search */}
      <Route path="/search" element={<SuspenseWrapper><SearchPage /></SuspenseWrapper>} />
      
      {/* Tools */}
      <Route path="/advisor" element={<ProtectedRoute><SuspenseWrapper><Advisor /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/advisor/history" element={<Navigate to="/advisor" replace />} />
      
      {/* Learning */}
      <Route path="/learning" element={<SuspenseWrapper><LearnPage /></SuspenseWrapper>} />
      <Route path="/learning/mock-tests" element={<ProtectedRoute><SuspenseWrapper><MockTestsPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/notebook" element={<ProtectedRoute><SuspenseWrapper><NotebookPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/notebook/:id" element={<ProtectedRoute><SuspenseWrapper><NotebookPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/productivity" element={<ProtectedRoute><SuspenseWrapper><ProductivityPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/courses" element={<ProtectedRoute><SuspenseWrapper><CoursesPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/originals/:slug" element={<ProtectedRoute><SuspenseWrapper><OriginalViewPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/board" element={<ProtectedRoute><SuspenseWrapper><BoardDashboard /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/board/:boardId" element={<ProtectedRoute><SuspenseWrapper><BoardViewPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/vocabulary" element={<ProtectedRoute><SuspenseWrapper><VocabularyPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/stories" element={<ProtectedRoute><SuspenseWrapper><StoriesPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/vocabulary/story/:id" element={<Navigate to="/learning/stories" replace />} />
      <Route path="/learning/stories/:id" element={<ProtectedRoute><SuspenseWrapper><StoryViewPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/scroll" element={<ProtectedRoute><SuspenseWrapper><ScrollPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/memes" element={<Navigate to="/learning/scroll" replace />} />
      {/* Legacy /learning/experiments → merged into Lug'at (vocabulary) */}
      <Route path="/learning/experiments" element={<Navigate to="/learning/stories" replace />} />
      <Route path="/learning/experiments/story/:id" element={<Navigate to="/learning/stories" replace />} />
      <Route path="/learning/books" element={<ProtectedRoute><SuspenseWrapper><BooksPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/learning/books/:id" element={<ProtectedRoute><SuspenseWrapper><BookReaderPage /></SuspenseWrapper></ProtectedRoute>} />
      
      {/* Prepare */}
      <Route path="/prepare" element={<ProtectedRoute><SuspenseWrapper><PreparePage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/prepare/:examType" element={<ProtectedRoute><SuspenseWrapper><ExamPrepPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/prepare/:examType/lesson/:lessonId" element={<ProtectedRoute><SuspenseWrapper><LessonPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/prepare/ielts" element={<ProtectedRoute><SuspenseWrapper><IELTSPracticePage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/prepare/ielts/test/:testId" element={<ProtectedRoute><SuspenseWrapper><IELTSTestPage /></SuspenseWrapper></ProtectedRoute>} />
      
      {/* Content */}
      <Route path="/blog" element={<SuspenseWrapper><BlogPage /></SuspenseWrapper>} />
      <Route path="/blog/:id" element={<SuspenseWrapper><BlogPostPage /></SuspenseWrapper>} />
      
      
      {/* Pricing */}
      <Route path="/pricing" element={<SuspenseWrapper><PricingPage /></SuspenseWrapper>} />
      
      {/* Interactive */}
      <Route path="/interactive" element={<ProtectedRoute><SuspenseWrapper><InteractivePage /></SuspenseWrapper></ProtectedRoute>} />

      {/* Games */}
      <Route path="/games" element={<ProtectedRoute><SuspenseWrapper><GamesHubPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/games/memory-match" element={<ProtectedRoute><SuspenseWrapper><MemoryMatchPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/games/fortune-wheel" element={<ProtectedRoute><SuspenseWrapper><FortuneWheelPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/games/flags" element={<ProtectedRoute><SuspenseWrapper><FlagsGuessPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/games/crossword" element={<ProtectedRoute><SuspenseWrapper><CrosswordPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/games/chess" element={<ProtectedRoute><SuspenseWrapper><ChessPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/games/sat-battle" element={<ProtectedRoute><SuspenseWrapper><SATBattlePage /></SuspenseWrapper></ProtectedRoute>} />
      
      
      {/* Legal */}
      <Route path="/privacy-policy" element={<SuspenseWrapper><PrivacyPolicyPage /></SuspenseWrapper>} />
      <Route path="/terms-of-service" element={<SuspenseWrapper><TermsOfServicePage /></SuspenseWrapper>} />
      
      {/* Account */}
      <Route path="/dashboard" element={<Navigate to="/profile" replace />} />
      <Route path="/profile" element={<ProtectedRoute><SuspenseWrapper><Profile /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/onboarding" element={<ProtectedRoute><SuspenseWrapper><Profile /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SuspenseWrapper><SettingsPage /></SuspenseWrapper></ProtectedRoute>} />

      {/* Portfolio */}
      <Route path="/portfolio" element={<ProtectedRoute><SuspenseWrapper><PortfolioBuilderPage /></SuspenseWrapper></ProtectedRoute>} />
      <Route path="/p/:username" element={<SuspenseWrapper><PublicPortfolioPage /></SuspenseWrapper>} />
      
      {/* Admin Routes — admin role required. Non-admins are silently redirected. */}
      <Route path="/admin" element={<AdminRoute><SuspenseWrapper><AdminDashboard /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/analytics" element={<Navigate to="/admin" replace />} />
      <Route path="/admin/users" element={<AdminRoute><SuspenseWrapper><AdminUsersPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/universities" element={<AdminRoute><SuspenseWrapper><AdminUniversitiesPage /></SuspenseWrapper></AdminRoute>} />
      
      <Route path="/admin/study-hub" element={<AdminRoute><SuspenseWrapper><AdminStudyHubPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/mock-tests" element={<AdminRoute><SuspenseWrapper><AdminMockTestsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/custom-tests" element={<AdminRoute><SuspenseWrapper><AdminCustomTestsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/videos" element={<AdminRoute><SuspenseWrapper><AdminVideosPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/extracurriculars" element={<AdminRoute><SuspenseWrapper><AdminExtracurricularsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/scholarships" element={<AdminRoute><SuspenseWrapper><AdminScholarshipsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/blog" element={<AdminRoute><SuspenseWrapper><AdminBlogPage /></SuspenseWrapper></AdminRoute>} />
      
      <Route path="/admin/badges" element={<AdminRoute><SuspenseWrapper><AdminBadgesPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/notifications" element={<AdminRoute><SuspenseWrapper><AdminNotificationsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/subscriptions" element={<AdminRoute><SuspenseWrapper><AdminSubscriptionsPage /></SuspenseWrapper></AdminRoute>} />
      
      <Route path="/admin/texts" element={<AdminRoute><SuspenseWrapper><AdminTextsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/promocodes" element={<AdminRoute><SuspenseWrapper><AdminPromocodesPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/avatars" element={<AdminRoute><SuspenseWrapper><AdminAvatarsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/referrals" element={<AdminRoute><SuspenseWrapper><AdminReferralsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/ielts" element={<AdminRoute><SuspenseWrapper><AdminIELTSPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/vocabulary" element={<AdminRoute><SuspenseWrapper><AdminVocabularyPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/announcements" element={<AdminRoute><SuspenseWrapper><AdminAnnouncementsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/feedback" element={<AdminRoute><SuspenseWrapper><AdminFeedbackPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/question-reports" element={<AdminRoute><SuspenseWrapper><AdminQuestionReportsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/stories" element={<AdminRoute><SuspenseWrapper><AdminStoriesPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/memes" element={<AdminRoute><SuspenseWrapper><AdminMemesPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/reels" element={<AdminRoute><SuspenseWrapper><AdminReelsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/wiki" element={<AdminRoute><SuspenseWrapper><AdminWikiArticlesPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/books" element={<AdminRoute><SuspenseWrapper><AdminBooksPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/podcasts" element={<AdminRoute><SuspenseWrapper><AdminPodcastsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/cinema" element={<AdminRoute><SuspenseWrapper><AdminCinemaPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/originals" element={<AdminRoute><SuspenseWrapper><AdminOriginalsPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/landing-video" element={<AdminRoute><SuspenseWrapper><AdminLandingVideoPage /></SuspenseWrapper></AdminRoute>} />
      <Route path="/admin/page-previews" element={<AdminRoute><SuspenseWrapper><AdminPagePreviewsPage /></SuspenseWrapper></AdminRoute>} />

      <Route path="/__test/selection-lookup" element={<SuspenseWrapper><SelectionLookupHarness /></SuspenseWrapper>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider delayDuration={200}>
        <Suspense fallback={null}>
          <Sonner />
          <Toaster />
          <OfflineBanner />
        </Suspense>
        <BrowserRouter>
          <AuthProvider>
            <BoardTransitionProvider>
              <AppRoutes />
            </BoardTransitionProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
