// ============================================
// PERFORMANCE UTILITIES FOR MILLION-SCALE APP
// Throttle, RAF scheduling, memoization, etc.
// ============================================

/**
 * Throttle function execution - ideal for scroll/resize handlers
 * Limits function calls to once per specified delay
 */
export function throttle<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
): T & { cancel: () => void } {
  let lastCall = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const throttled = ((...args: Parameters<T>) => {
    const now = Date.now();
    const remaining = delay - (now - lastCall);

    if (remaining <= 0) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      lastCall = now;
      fn(...args);
    } else if (!timeoutId) {
      timeoutId = setTimeout(() => {
        lastCall = Date.now();
        timeoutId = null;
        fn(...args);
      }, remaining);
    }
  }) as T & { cancel: () => void };

  throttled.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return throttled;
}

/**
 * RAF-based throttle - syncs with browser's refresh rate
 * Best for animations and visual updates
 */
export function rafThrottle<T extends (...args: unknown[]) => void>(
  fn: T
): T & { cancel: () => void } {
  let rafId: number | null = null;
  let lastArgs: Parameters<T> | null = null;

  const throttled = ((...args: Parameters<T>) => {
    lastArgs = args;
    if (rafId === null) {
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (lastArgs) {
          fn(...lastArgs);
        }
      });
    }
  }) as T & { cancel: () => void };

  throttled.cancel = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return throttled;
}

/**
 * Enhanced debounce with immediate option and max wait
 */
export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number,
  options: { immediate?: boolean; maxWait?: number } = {}
): T & { cancel: () => void; flush: () => void } {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let maxTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<T> | null = null;
  let lastCallTime = 0;

  const { immediate = false, maxWait } = options;

  const invoke = () => {
    if (lastArgs) {
      fn(...lastArgs);
      lastArgs = null;
    }
  };

  const debounced = ((...args: Parameters<T>) => {
    lastArgs = args;
    const now = Date.now();

    if (immediate && !timeoutId) {
      invoke();
    }

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    // Set up max wait
    if (maxWait && !maxTimeoutId) {
      lastCallTime = now;
      maxTimeoutId = setTimeout(() => {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = null;
        maxTimeoutId = null;
        invoke();
      }, maxWait);
    }

    timeoutId = setTimeout(() => {
      if (maxTimeoutId) clearTimeout(maxTimeoutId);
      timeoutId = null;
      maxTimeoutId = null;
      if (!immediate) invoke();
    }, delay);
  }) as T & { cancel: () => void; flush: () => void };

  debounced.cancel = () => {
    if (timeoutId) clearTimeout(timeoutId);
    if (maxTimeoutId) clearTimeout(maxTimeoutId);
    timeoutId = null;
    maxTimeoutId = null;
    lastArgs = null;
  };

  debounced.flush = () => {
    if (timeoutId) clearTimeout(timeoutId);
    if (maxTimeoutId) clearTimeout(maxTimeoutId);
    timeoutId = null;
    maxTimeoutId = null;
    invoke();
  };

  return debounced;
}

/**
 * Memoization with LRU cache for expensive computations
 */
export function memoize<T extends (...args: unknown[]) => unknown>(
  fn: T,
  options: { maxSize?: number; ttl?: number; keyFn?: (...args: Parameters<T>) => string } = {}
): T & { clear: () => void; stats: () => { hits: number; misses: number; size: number } } {
  const { maxSize = 100, ttl, keyFn } = options;
  const cache = new Map<string, { value: ReturnType<T>; timestamp: number }>();
  let hits = 0;
  let misses = 0;

  const getKey = keyFn || ((...args: Parameters<T>) => JSON.stringify(args));

  const memoized = ((...args: Parameters<T>) => {
    const key = getKey(...args);
    const cached = cache.get(key);

    if (cached) {
      // Check TTL if specified
      if (ttl && Date.now() - cached.timestamp > ttl) {
        cache.delete(key);
      } else {
        hits++;
        // Move to end for LRU
        cache.delete(key);
        cache.set(key, cached);
        return cached.value;
      }
    }

    misses++;
    const result = fn(...args) as ReturnType<T>;

    // Evict oldest if at capacity
    if (cache.size >= maxSize) {
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }

    cache.set(key, { value: result, timestamp: Date.now() });
    return result;
  }) as T & { clear: () => void; stats: () => { hits: number; misses: number; size: number } };

  memoized.clear = () => {
    cache.clear();
    hits = 0;
    misses = 0;
  };

  memoized.stats = () => ({ hits, misses, size: cache.size });

  return memoized;
}

/**
 * Batch multiple updates into a single animation frame
 */
export function batchUpdates<T>(
  callback: (items: T[]) => void
): (item: T) => void {
  let batch: T[] = [];
  let rafId: number | null = null;

  return (item: T) => {
    batch.push(item);
    if (rafId === null) {
      rafId = requestAnimationFrame(() => {
        callback(batch);
        batch = [];
        rafId = null;
      });
    }
  };
}

/**
 * Idle callback wrapper for non-urgent work
 */
export function runWhenIdle<T>(
  fn: () => T,
  options: { timeout?: number } = {}
): Promise<T> {
  const { timeout = 5000 } = options;

  return new Promise((resolve) => {
    if ('requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts: { timeout: number }) => void })
        .requestIdleCallback(() => resolve(fn()), { timeout });
    } else {
      setTimeout(() => resolve(fn()), 1);
    }
  });
}

/**
 * Chunk array processing to avoid blocking main thread
 */
export async function processInChunks<T, R>(
  items: T[],
  processor: (item: T) => R,
  chunkSize = 50,
  delayMs = 0
): Promise<R[]> {
  const results: R[] = [];

  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const chunkResults = chunk.map(processor);
    results.push(...chunkResults);

    if (i + chunkSize < items.length) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  return results;
}

/**
 * Intersection Observer pool for efficient element tracking
 */
class ObserverPool {
  private observers = new Map<string, IntersectionObserver>();
  private callbacks = new Map<Element, (entry: IntersectionObserverEntry) => void>();

  observe(
    element: Element,
    callback: (entry: IntersectionObserverEntry) => void,
    options: IntersectionObserverInit = {}
  ): () => void {
    const key = JSON.stringify(options);
    
    if (!this.observers.has(key)) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const cb = this.callbacks.get(entry.target);
          if (cb) cb(entry);
        });
      }, options);
      this.observers.set(key, observer);
    }

    const observer = this.observers.get(key)!;
    this.callbacks.set(element, callback);
    observer.observe(element);

    return () => {
      observer.unobserve(element);
      this.callbacks.delete(element);
    };
  }

  disconnect(): void {
    this.observers.forEach((observer) => observer.disconnect());
    this.observers.clear();
    this.callbacks.clear();
  }
}

export const observerPool = new ObserverPool();

/**
 * Performance measurement utilities
 */
export const perf = {
  mark: (name: string) => {
    if (typeof performance !== 'undefined' && performance.mark) {
      performance.mark(name);
    }
  },

  measure: (name: string, startMark: string, endMark?: string) => {
    if (typeof performance !== 'undefined' && performance.measure) {
      try {
        const end = endMark || `${name}-end`;
        performance.measure(name, startMark, end);
        const entries = performance.getEntriesByName(name);
        return entries[entries.length - 1]?.duration;
      } catch {
        return undefined;
      }
    }
    return undefined;
  },

  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),

  clearMarks: () => {
    if (typeof performance !== 'undefined' && performance.clearMarks) {
      performance.clearMarks();
    }
  },
};

/**
 * Simple object comparison for shouldComponentUpdate / useMemo deps
 */
export function shallowEqual<T extends Record<string, unknown>>(
  objA: T,
  objB: T
): boolean {
  if (objA === objB) return true;
  if (!objA || !objB) return false;

  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);

  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (objA[key] !== objB[key]) return false;
  }

  return true;
}

/**
 * Create a stable reference for callback functions
 */
export function stableCallback<T extends (...args: unknown[]) => unknown>(
  callback: T
): T {
  const ref = { current: callback };
  ref.current = callback;
  
  // Return a stable function that always calls the latest callback
  const stable = ((...args: Parameters<T>) => ref.current(...args)) as T;
  return stable;
}
