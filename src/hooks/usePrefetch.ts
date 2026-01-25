import { useCallback, useRef } from "react";

// Map of routes to their lazy import functions
const routeImports: Record<string, () => Promise<unknown>> = {
  "/dashboard": () => import("@/pages/Dashboard"),
  "/profile": () => import("@/pages/Profile"),
  "/advisor": () => import("@/pages/Advisor"),
  "/explore/universities": () => import("@/pages/explore/UniversitiesPage"),
  "/explore/majors": () => import("@/pages/explore/MajorsPage"),
  "/explore/scholarships": () => import("@/pages/explore/ScholarshipsPage"),
  "/explore/internships": () => import("@/pages/explore/InternshipsPage"),
  "/explore/mates": () => import("@/pages/explore/MatesPage"),
  "/extracurriculars": () => import("@/pages/ExtracurricularsPage"),
  "/learning/courses": () => import("@/pages/learning/CoursesPage"),
  "/learning/study": () => import("@/pages/learning/StudyHubPage"),
  "/learning/mock-tests": () => import("@/pages/learning/MockTestsPage"),
  "/learning/dictionary": () => import("@/pages/learning/DictionaryPage"),
  "/learning/notebook": () => import("@/pages/learning/NotebookPage"),
  "/learning/productivity": () => import("@/pages/learning/ProductivityPage"),
  "/blog": () => import("@/pages/BlogPage"),
  "/podcasts": () => import("@/pages/PodcastsPage"),
  "/books": () => import("@/pages/BooksPage"),
  "/search": () => import("@/pages/SearchPage"),
};

// Track already prefetched routes to avoid duplicate loads
const prefetchedRoutes = new Set<string>();

export function usePrefetch() {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const prefetch = useCallback((path: string) => {
    // Don't prefetch if already loaded
    if (prefetchedRoutes.has(path)) return;

    // Find matching route (handle dynamic routes by checking prefix)
    const importFn = routeImports[path] || 
      Object.entries(routeImports).find(([route]) => 
        path.startsWith(route + "/")
      )?.[1];

    if (importFn) {
      prefetchedRoutes.add(path);
      // Use requestIdleCallback for non-blocking prefetch
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(() => importFn(), { timeout: 2000 });
      } else {
        // Fallback for browsers without requestIdleCallback
        setTimeout(() => importFn(), 100);
      }
    }
  }, []);

  // Delayed prefetch - only triggers if user hovers for 100ms+
  const prefetchOnHover = useCallback((path: string) => {
    return {
      onMouseEnter: () => {
        timeoutRef.current = setTimeout(() => {
          prefetch(path);
        }, 100);
      },
      onMouseLeave: () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
      },
    };
  }, [prefetch]);

  return { prefetch, prefetchOnHover };
}
