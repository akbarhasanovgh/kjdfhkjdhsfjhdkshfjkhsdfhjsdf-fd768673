import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";

const onQueryError = (error: Error) => {
  if (process.env.NODE_ENV === "production") {
    console.error("[Query Error]", error.message);
  }
};

const onMutationError = (error: Error) => {
  if (process.env.NODE_ENV === "production") {
    console.error("[Mutation Error]", error.message);
  }
};

const queryCache = new QueryCache({ onError: onQueryError });
const mutationCache = new MutationCache({ onError: onMutationError });

export const queryClient = new QueryClient({
  queryCache,
  mutationCache,
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000,
      gcTime: 60 * 60 * 1000,
      retry: (failureCount, error) => {
        if (error instanceof Error && error.message.includes("4")) return false;
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
      refetchOnWindowFocus: false,
      // Within staleTime window, mounting a hook reuses cache instead of refetching.
      // Cuts duplicate round-trips when the user navigates between pages that share
      // hooks (profile / subscription / usage / badges). Override per-hook
      // (refetchOnMount: 'always') where freshness is critical (e.g. live counters).
      refetchOnMount: false,
      refetchOnReconnect: "always",
      placeholderData: (previousData: unknown) => previousData,
      networkMode: "offlineFirst",
      structuralSharing: true,
    },
    mutations: {
      retry: 1,
      retryDelay: 1000,
      networkMode: "offlineFirst",
    },
  },
});

export const queryKeys = {
  profile: (userId: string) => ["profile", userId] as const,
  subscription: (userId: string) => ["subscription", userId] as const,
  badges: (userId: string) => ["badges", userId] as const,
  courses: () => ["learning-courses"] as const,
  course: (id: string) => ["learning-course", id] as const,
  progress: (userId: string, courseId: string) => ["learning-progress", userId, courseId] as const,
  universities: (filters?: Record<string, unknown>) => ["universities", filters] as const,
  scholarships: (filters?: Record<string, unknown>) => ["scholarships", filters] as const,
  majors: () => ["majors"] as const,
  mockTestResults: (userId: string) => ["mock-test-results", userId] as const,
  customTests: (type?: string) => ["custom-tests", type] as const,
  todos: (userId: string) => ["todos", userId] as const,
  habits: (userId: string) => ["habits", userId] as const,
  notebooks: (userId: string) => ["notebooks", userId] as const,
  platformTexts: (page?: string) => ["platform-texts", page] as const,
} as const;

export const prefetchQueries = {
  universities: () => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.universities(),
      staleTime: 24 * 60 * 60 * 1000,
    });
  },
  scholarships: () => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.scholarships(),
      staleTime: 24 * 60 * 60 * 1000,
    });
  },
  courses: () => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.courses(),
      staleTime: 5 * 60 * 1000,
    });
  },
};

export const invalidateQueries = {
  profile: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) }),
  subscription: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.subscription(userId) }),
  todos: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.todos(userId) }),
  notebooks: (userId: string) => queryClient.invalidateQueries({ queryKey: queryKeys.notebooks(userId) }),
};
