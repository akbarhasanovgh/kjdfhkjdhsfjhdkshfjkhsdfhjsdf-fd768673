import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { throttle, rafThrottle } from "@/lib/performance";

interface UseOptimizedListOptions<T> {
  items: T[];
  pageSize?: number;
  searchFields?: (keyof T)[];
  initialSearch?: string;
}

interface UseOptimizedListResult<T> {
  // Visible items (paginated)
  visibleItems: T[];
  // All filtered items
  filteredItems: T[];
  // Total count
  totalCount: number;
  // Search
  search: string;
  setSearch: (value: string) => void;
  // Pagination
  page: number;
  setPage: (page: number) => void;
  totalPages: number;
  hasMore: boolean;
  // Load more (for infinite scroll)
  loadMore: () => void;
  // Reset
  reset: () => void;
}

/**
 * Optimized list hook with search, pagination, and memoization
 * Handles large lists efficiently
 */
export function useOptimizedList<T extends Record<string, unknown>>({
  items,
  pageSize = 20,
  searchFields = [],
  initialSearch = "",
}: UseOptimizedListOptions<T>): UseOptimizedListResult<T> {
  const [search, setSearchRaw] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [displayCount, setDisplayCount] = useState(pageSize);

  // Debounced search to avoid filtering on every keystroke
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);

  const setSearch = useCallback((value: string) => {
    setSearchRaw(value);
    
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(1);
      setDisplayCount(pageSize);
    }, 200);
  }, [pageSize]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Memoized filtered items
  const filteredItems = useMemo(() => {
    if (!debouncedSearch.trim() || searchFields.length === 0) {
      return items;
    }

    const searchLower = debouncedSearch.toLowerCase().trim();
    
    return items.filter((item) => {
      return searchFields.some((field) => {
        const value = item[field];
        if (typeof value === "string") {
          return value.toLowerCase().includes(searchLower);
        }
        if (Array.isArray(value)) {
          return value.some((v) => 
            typeof v === "string" && v.toLowerCase().includes(searchLower)
          );
        }
        return false;
      });
    });
  }, [items, debouncedSearch, searchFields]);

  // Memoized visible items (paginated)
  const visibleItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredItems.slice(start, start + displayCount);
  }, [filteredItems, page, pageSize, displayCount]);

  const totalCount = filteredItems.length;
  const totalPages = Math.ceil(totalCount / pageSize);
  const hasMore = displayCount < filteredItems.length;

  const loadMore = useCallback(() => {
    setDisplayCount((prev) => Math.min(prev + pageSize, filteredItems.length));
  }, [pageSize, filteredItems.length]);

  const reset = useCallback(() => {
    setSearchRaw("");
    setDebouncedSearch("");
    setPage(1);
    setDisplayCount(pageSize);
  }, [pageSize]);

  return {
    visibleItems,
    filteredItems,
    totalCount,
    search,
    setSearch,
    page,
    setPage,
    totalPages,
    hasMore,
    loadMore,
    reset,
  };
}

/**
 * Infinite scroll hook with intersection observer
 */
export function useInfiniteScroll<T>(
  items: T[],
  options: { pageSize?: number; threshold?: number } = {}
) {
  const { pageSize = 20, threshold = 200 } = options;
  const [displayCount, setDisplayCount] = useState(pageSize);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const visibleItems = useMemo(() => {
    return items.slice(0, displayCount);
  }, [items, displayCount]);

  const hasMore = displayCount < items.length;

  // Throttled load more to prevent rapid firing
  const loadMore = useCallback(
    throttle(() => {
      setDisplayCount((prev) => Math.min(prev + pageSize, items.length));
    }, 200),
    [pageSize, items.length]
  );

  // Intersection observer for triggering load more
  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: `${threshold}px` }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [hasMore, loadMore, threshold]);

  const reset = useCallback(() => {
    setDisplayCount(pageSize);
  }, [pageSize]);

  return {
    visibleItems,
    hasMore,
    loadMoreRef,
    reset,
    totalCount: items.length,
  };
}

/**
 * Scroll position restoration hook
 */
export function useScrollRestore(key: string) {
  const scrollPositions = useRef(new Map<string, number>());

  const saveScrollPosition = useCallback(() => {
    scrollPositions.current.set(key, window.scrollY);
  }, [key]);

  const restoreScrollPosition = useCallback(() => {
    const position = scrollPositions.current.get(key);
    if (position !== undefined) {
      requestAnimationFrame(() => {
        window.scrollTo(0, position);
      });
    }
  }, [key]);

  // Auto-save on unmount
  useEffect(() => {
    return () => saveScrollPosition();
  }, [saveScrollPosition]);

  return { saveScrollPosition, restoreScrollPosition };
}

/**
 * Optimized scroll handler with RAF throttling
 */
export function useOptimizedScroll(
  callback: (scrollY: number, direction: "up" | "down") => void,
  enabled = true
) {
  const lastScrollY = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    const handleScroll = rafThrottle(() => {
      const scrollY = window.scrollY;
      const direction = scrollY > lastScrollY.current ? "down" : "up";
      lastScrollY.current = scrollY;
      callback(scrollY, direction);
    });

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      handleScroll.cancel();
    };
  }, [callback, enabled]);
}
