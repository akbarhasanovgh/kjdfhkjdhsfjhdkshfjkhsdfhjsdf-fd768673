import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Advisor from "./pages/Advisor";
import NotFound from "./pages/NotFound";

// Explore pages
import UniversitiesPage from "./pages/explore/UniversitiesPage";
import MajorsPage from "./pages/explore/MajorsPage";
import ScholarshipsPage from "./pages/explore/ScholarshipsPage";
import InternshipsPage from "./pages/explore/InternshipsPage";
import MatesPage from "./pages/explore/MatesPage";

// Tools pages
import ExtracurricularsPage from "./pages/ExtracurricularsPage";

// Learning pages
import CoursesPage from "./pages/learning/CoursesPage";
import StudyHubPage from "./pages/learning/StudyHubPage";
import CoursePlayerPage from "./pages/learning/CoursePlayerPage";
import NotebookPage from "./pages/learning/NotebookPage";
import ProductivityPage from "./pages/learning/ProductivityPage";
import MockTestsPage from "./pages/learning/MockTestsPage";
import DictionaryPage from "./pages/learning/DictionaryPage";

// Content pages
import BlogPage from "./pages/BlogPage";
import PodcastsPage from "./pages/PodcastsPage";
import BooksPage from "./pages/BooksPage";

// Search
import SearchPage from "./pages/SearchPage";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminAnalyticsPage from "./pages/admin/AdminAnalyticsPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminUniversitiesPage from "./pages/admin/AdminUniversitiesPage";
import AdminCoursesPage from "./pages/admin/AdminCoursesPage";
import AdminStudyHubPage from "./pages/admin/AdminStudyHubPage";
import AdminMockTestsPage from "./pages/admin/AdminMockTestsPage";
import AdminBlogPage from "./pages/admin/AdminBlogPage";
import AdminPodcastsPage from "./pages/admin/AdminPodcastsPage";
import AdminBooksPage from "./pages/admin/AdminBooksPage";
import AdminVideosPage from "./pages/admin/AdminVideosPage";
import AdminBadgesPage from "./pages/admin/AdminBadgesPage";
import AdminNotificationsPage from "./pages/admin/AdminNotificationsPage";
import AdminExtracurricularsPage from "./pages/admin/AdminExtracurricularsPage";
import AdminMajorsPage from "./pages/admin/AdminMajorsPage";
import AdminScholarshipsPage from "./pages/admin/AdminScholarshipsPage";
import AdminInternshipsPage from "./pages/admin/AdminInternshipsPage";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/auth" element={<Auth />} />
    
    {/* Explore routes */}
    <Route path="/explore/universities" element={<UniversitiesPage />} />
    <Route path="/explore/majors" element={<MajorsPage />} />
    <Route path="/explore/scholarships" element={<ScholarshipsPage />} />
    <Route path="/explore/internships" element={<InternshipsPage />} />
    <Route path="/explore/mates" element={<ProtectedRoute><MatesPage /></ProtectedRoute>} />
    <Route path="/universities" element={<Navigate to="/explore/universities" replace />} />
    
    {/* Search */}
    <Route path="/search" element={<SearchPage />} />
    
    {/* Tools */}
    <Route path="/advisor" element={<ProtectedRoute><Advisor /></ProtectedRoute>} />
    <Route path="/extracurriculars" element={<ExtracurricularsPage />} />
    
    {/* Learning */}
    <Route path="/learning/courses" element={<CoursesPage />} />
    <Route path="/learning/study" element={<StudyHubPage />} />
    <Route path="/learning/study/:courseId" element={<CoursePlayerPage />} />
    <Route path="/learning/mock-tests" element={<ProtectedRoute><MockTestsPage /></ProtectedRoute>} />
    <Route path="/learning/dictionary" element={<DictionaryPage />} />
    <Route path="/learning/notebook" element={<ProtectedRoute><NotebookPage /></ProtectedRoute>} />
    <Route path="/learning/notebook/:id" element={<ProtectedRoute><NotebookPage /></ProtectedRoute>} />
    <Route path="/learning/productivity" element={<ProtectedRoute><ProductivityPage /></ProtectedRoute>} />
    
    {/* Content */}
    <Route path="/blog" element={<BlogPage />} />
    <Route path="/podcasts" element={<PodcastsPage />} />
    <Route path="/books" element={<BooksPage />} />
    
    {/* Account */}
    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/onboarding" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    
    {/* Admin Routes - Protected by AdminLayout which checks role */}
    <Route path="/admin" element={<AdminDashboard />} />
    <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
    <Route path="/admin/users" element={<AdminUsersPage />} />
    <Route path="/admin/universities" element={<AdminUniversitiesPage />} />
    <Route path="/admin/majors" element={<AdminMajorsPage />} />
    <Route path="/admin/courses" element={<AdminCoursesPage />} />
    <Route path="/admin/study-hub" element={<AdminStudyHubPage />} />
    <Route path="/admin/mock-tests" element={<AdminMockTestsPage />} />
    <Route path="/admin/videos" element={<AdminVideosPage />} />
    <Route path="/admin/extracurriculars" element={<AdminExtracurricularsPage />} />
    <Route path="/admin/scholarships" element={<AdminScholarshipsPage />} />
    <Route path="/admin/internships" element={<AdminInternshipsPage />} />
    <Route path="/admin/blog" element={<AdminBlogPage />} />
    <Route path="/admin/podcasts" element={<AdminPodcastsPage />} />
    <Route path="/admin/books" element={<AdminBooksPage />} />
    <Route path="/admin/badges" element={<AdminBadgesPage />} />
    <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
    
    <Route path="*" element={<NotFound />} />
  </Routes>
);

// Initialize theme on app load
function ThemeInitializer({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const theme = savedTheme || "light";
    
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeInitializer>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeInitializer>
  </QueryClientProvider>
);

export default App;
