import { useEffect, useCallback } from "react";

interface PerformanceMetrics {
  fcp: number | null; // First Contentful Paint
  lcp: number | null; // Largest Contentful Paint
  fid: number | null; // First Input Delay
  cls: number | null; // Cumulative Layout Shift
  ttfb: number | null; // Time to First Byte
}

type MetricHandler = (metrics: PerformanceMetrics) => void;

/**
 * Hook to measure Core Web Vitals
 * Call with a handler to receive metrics when they become available
 */
export function usePerformanceMetrics(onMetrics?: MetricHandler) {
  useEffect(() => {
    if (typeof window === "undefined" || !("PerformanceObserver" in window)) {
      return;
    }

    const metrics: PerformanceMetrics = {
      fcp: null,
      lcp: null,
      fid: null,
      cls: null,
      ttfb: null,
    };

    // First Contentful Paint
    try {
      const fcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcpEntry = entries.find((e) => e.name === "first-contentful-paint");
        if (fcpEntry) {
          metrics.fcp = fcpEntry.startTime;
          onMetrics?.({ ...metrics });
        }
      });
      fcpObserver.observe({ type: "paint", buffered: true });
    } catch (e) {
      // Observer not supported
    }

    // Largest Contentful Paint
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        if (lastEntry) {
          metrics.lcp = lastEntry.startTime;
          onMetrics?.({ ...metrics });
        }
      });
      lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
    } catch (e) {
      // Observer not supported
    }

    // First Input Delay
    try {
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const firstEntry = entries[0] as PerformanceEventTiming;
        if (firstEntry) {
          metrics.fid = firstEntry.processingStart - firstEntry.startTime;
          onMetrics?.({ ...metrics });
        }
      });
      fidObserver.observe({ type: "first-input", buffered: true });
    } catch (e) {
      // Observer not supported
    }

    // Cumulative Layout Shift
    try {
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as LayoutShift).hadRecentInput) {
            clsValue += (entry as LayoutShift).value;
          }
        }
        metrics.cls = clsValue;
        onMetrics?.({ ...metrics });
      });
      clsObserver.observe({ type: "layout-shift", buffered: true });
    } catch (e) {
      // Observer not supported
    }

    // Time to First Byte
    try {
      const navigationEntries = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      if (navigationEntries.length > 0) {
        metrics.ttfb = navigationEntries[0].responseStart;
        onMetrics?.({ ...metrics });
      }
    } catch (e) {
      // Not supported
    }

    return () => {
      // Observers will be garbage collected
    };
  }, [onMetrics]);
}

// Extend PerformanceEntry for layout-shift
interface LayoutShift extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
}

// Extend PerformanceEntry for first-input
interface PerformanceEventTiming extends PerformanceEntry {
  processingStart: number;
}

/**
 * Utility to measure component render time
 */
export function measureRender(componentName: string): () => void {
  const startTime = performance.now();
  
  return () => {
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    // Only log slow renders (> 16ms = below 60fps)
    if (duration > 16) {
      console.warn(`[Performance] ${componentName} render took ${duration.toFixed(2)}ms`);
    }
  };
}

/**
 * Simple profiling wrapper for async operations
 */
export async function profileAsync<T>(
  operationName: string,
  operation: () => Promise<T>
): Promise<T> {
  const startTime = performance.now();
  
  try {
    const result = await operation();
    const duration = performance.now() - startTime;
    
    // Log slow operations (> 100ms)
    if (duration > 100) {
      console.warn(`[Performance] ${operationName} took ${duration.toFixed(2)}ms`);
    }
    
    return result;
  } catch (error) {
    const duration = performance.now() - startTime;
    console.error(`[Performance] ${operationName} failed after ${duration.toFixed(2)}ms`);
    throw error;
  }
}
