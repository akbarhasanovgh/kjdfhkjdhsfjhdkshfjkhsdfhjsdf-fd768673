import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";

// ============================================
// PRODUCTION-GRADE QUERY CONFIG FOR MILLION USERS
// Optimized caching, deduplication, error handling
// ============================================

// Global error handler for queries
const onQueryError = (error: Error) => {
  // Log to monitoring service in production
  if (process.env.NODE_ENV === "production") {
    console.error("[Query Error]", error.message);
  }
};

// Global error handler for mutations  
const onMutationError = (error: Error) => {
  if (process.env.NODE_ENV === "production") {
    console.error("[Mutation Error]", error.message);
  }
};

// Query cache with global error handling
const queryCache = new QueryCache({
  onError: onQueryError,
});

// Mutation cache with global error handling
const mutationCache = new MutationCache({
  onError: onMutationError,
});

// Optimized query client for high-traffic scenarios
export const queryClient = new QueryClient({
  queryCache,
  mutationCache,
  defaultOptions: {
    queries: {
      // Data stays fresh for 10 minutes (reduces DB reads = less cost)
      staleTime: 10 * 60 * 1000,
      // Cache persists for 1 hour (memory efficiency)
      gcTime: 60 * 60 * 1000,
      // Smart retry with exponential backoff
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors (client errors)
        if (error instanceof Error && error.message.includes("4")) {
          return false;
        }
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
      // Don't refetch on window focus (reduces unnecessary requests)
      refetchOnWindowFocus: false,
      // Refetch on reconnect to ensure data freshness
      refetchOnReconnect: "always",
      // Show stale data while fetching new data
      placeholderData: (previousData: unknown) => previousData,
      // Network-first with offline fallback
      networkMode: "offlineFirst",
      // Structural sharing for optimal re-renders
      structuralSharing: true,
    },
    mutations: {
      // Retry mutations once on transient failures
      retry: 1,
      retryDelay: 1000,
      networkMode: "offlineFirst",
    },
  },
});

// Query key factories for consistent cache management
export const queryKeys = {
  // User-related
  profile: (userId: string) => ["profile", userId] as const,
  subscription: (userId: string) => ["subscription", userId] as const,
  badges: (userId: string) => ["badges", userId] as const,
  
  // Learning
  courses: () => ["learning-courses"] as const,
  course: (id: string) => ["learning-course", id] as const,
  progress: (userId: string, courseId: string) => ["learning-progress", userId, courseId] as const,
  
  // Explore
  universities: (filters?: Record<string, unknown>) => ["universities", filters] as const,
  scholarships: (filters?: Record<string, unknown>) => ["scholarships", filters] as const,
  majors: () => ["majors"] as const,
  
  // Tests
  mockTestResults: (userId: string) => ["mock-test-results", userId] as const,
  customTests: (type?: string) => ["custom-tests", type] as const,
  
  // Productivity
  todos: (userId: string) => ["todos", userId] as const,
  habits: (userId: string) => ["habits", userId] as const,
  notebooks: (userId: string) => ["notebooks", userId] as const,
  
  // Battle
  battleSession: (id: string) => ["battle-session", id] as const,
  battleCategories: () => ["battle-categories"] as const,

  // Platform
  platformTexts: (page?: string) => ["platform-texts", page] as const,
} as const;

// Prefetch utilities for route-based prefetching
export const prefetchQueries = {
  // Prefetch universities when hovering explore link
  universities: () => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.universities(),
      staleTime: 24 * 60 * 60 * 1000,
    });
  },
  
  // Prefetch scholarships
  scholarships: () => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.scholarships(),
      staleTime: 24 * 60 * 60 * 1000,
    });
  },
  
  // Prefetch courses for learning page
  courses: () => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.courses(),
      staleTime: 5 * 60 * 1000,
    });
  },
};

// Invalidation utilities for cache busting
export const invalidateQueries = {
  profile: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) }),
  subscription: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.subscription(userId) }),
  todos: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.todos(userId) }),
  notebooks: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.notebooks(userId) }),
};
