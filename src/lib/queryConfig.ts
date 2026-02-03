import { QueryClient } from "@tanstack/react-query";

// Optimized query client configuration for high-traffic scenarios
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data stays fresh for 5 minutes (reduces refetches)
      staleTime: 5 * 60 * 1000,
      // Cache persists for 30 minutes
      gcTime: 30 * 60 * 1000,
      // Retry failed requests up to 2 times with exponential backoff
      retry: 2,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
      // Don't refetch on window focus for better UX
      refetchOnWindowFocus: false,
      // Refetch on reconnect to ensure data freshness
      refetchOnReconnect: true,
      // Network-only mode when online
      networkMode: "offlineFirst",
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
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
} as const;
