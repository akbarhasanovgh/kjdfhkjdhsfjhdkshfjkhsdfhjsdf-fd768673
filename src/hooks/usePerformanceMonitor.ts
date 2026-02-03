import { useEffect, useRef, useCallback, useState } from "react";
import { perf } from "@/lib/performance";

interface PerformanceMetrics {
  fps: number;
  memory: number | null;
  renderTime: number;
  loadTime: number;
  interactionDelay: number;
}

interface UsePerformanceMonitorOptions {
  enabled?: boolean;
  sampleInterval?: number;
  onSlowRender?: (duration: number) => void;
  slowRenderThreshold?: number;
}

/**
 * Hook to monitor component and app performance
 */
export function usePerformanceMonitor(
  componentName: string,
  options: UsePerformanceMonitorOptions = {}
) {
  const {
    enabled = process.env.NODE_ENV === "development",
    sampleInterval = 1000,
    onSlowRender,
    slowRenderThreshold = 16, // 60fps = 16.67ms per frame
  } = options;

  const renderCount = useRef(0);
  const lastRenderTime = useRef(perf.now());
  const renderTimes = useRef<number[]>([]);

  // Track render time
  useEffect(() => {
    if (!enabled) return;

    const now = perf.now();
    const renderTime = now - lastRenderTime.current;
    renderTimes.current.push(renderTime);

    // Keep only last 60 samples
    if (renderTimes.current.length > 60) {
      renderTimes.current.shift();
    }

    if (renderTime > slowRenderThreshold && onSlowRender) {
      onSlowRender(renderTime);
    }

    renderCount.current++;
    lastRenderTime.current = now;
  });

  // Get average render time
  const getAverageRenderTime = useCallback(() => {
    if (renderTimes.current.length === 0) return 0;
    const sum = renderTimes.current.reduce((a, b) => a + b, 0);
    return sum / renderTimes.current.length;
  }, []);

  // Get render count
  const getRenderCount = useCallback(() => renderCount.current, []);

  // Reset metrics
  const reset = useCallback(() => {
    renderCount.current = 0;
    renderTimes.current = [];
    lastRenderTime.current = perf.now();
  }, []);

  return {
    getAverageRenderTime,
    getRenderCount,
    reset,
  };
}

/**
 * Global performance monitor for app-wide metrics
 */
export function useGlobalPerformance(enabled = process.env.NODE_ENV === "development") {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 60,
    memory: null,
    renderTime: 0,
    loadTime: 0,
    interactionDelay: 0,
  });

  useEffect(() => {
    if (!enabled) return;

    let frameCount = 0;
    let lastTime = performance.now();
    let rafId: number;

    const measureFPS = () => {
      frameCount++;
      const now = performance.now();
      const delta = now - lastTime;

      if (delta >= 1000) {
        const fps = Math.round((frameCount * 1000) / delta);
        
        // Get memory if available
        let memory = null;
        if ("memory" in performance) {
          const memInfo = (performance as Performance & { memory: { usedJSHeapSize: number } }).memory;
          memory = Math.round(memInfo.usedJSHeapSize / (1024 * 1024));
        }

        setMetrics((prev) => ({
          ...prev,
          fps,
          memory,
        }));

        frameCount = 0;
        lastTime = now;
      }

      rafId = requestAnimationFrame(measureFPS);
    };

    rafId = requestAnimationFrame(measureFPS);

    // Measure load time
    if (performance.timing) {
      const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
      setMetrics((prev) => ({ ...prev, loadTime }));
    }

    return () => cancelAnimationFrame(rafId);
  }, [enabled]);

  return metrics;
}

/**
 * Hook to track and log slow operations
 */
export function useOperationTimer(operationName: string) {
  const startTime = useRef<number | null>(null);

  const start = useCallback(() => {
    startTime.current = perf.now();
    perf.mark(`${operationName}-start`);
  }, [operationName]);

  const end = useCallback(() => {
    if (startTime.current !== null) {
      const duration = perf.now() - startTime.current;
      perf.mark(`${operationName}-end`);
      
      if (process.env.NODE_ENV === "development" && duration > 100) {
        console.warn(`[Performance] ${operationName} took ${duration.toFixed(2)}ms`);
      }
      
      startTime.current = null;
      return duration;
    }
    return 0;
  }, [operationName]);

  return { start, end };
}

/**
 * Hook to detect jank (frame drops)
 */
export function useJankDetector(
  callback?: (droppedFrames: number) => void,
  enabled = process.env.NODE_ENV === "development"
) {
  const lastFrameTime = useRef(performance.now());

  useEffect(() => {
    if (!enabled) return;

    let rafId: number;
    const targetFrameTime = 1000 / 60; // 60fps target

    const checkFrame = () => {
      const now = performance.now();
      const delta = now - lastFrameTime.current;
      const droppedFrames = Math.floor(delta / targetFrameTime) - 1;

      if (droppedFrames > 0 && callback) {
        callback(droppedFrames);
      }

      lastFrameTime.current = now;
      rafId = requestAnimationFrame(checkFrame);
    };

    rafId = requestAnimationFrame(checkFrame);
    return () => cancelAnimationFrame(rafId);
  }, [enabled, callback]);
}

/**
 * Hook to measure component mount time
 */
export function useMountTime(componentName: string) {
  const mountStart = useRef(perf.now());

  useEffect(() => {
    const mountTime = perf.now() - mountStart.current;
    
    if (process.env.NODE_ENV === "development" && mountTime > 50) {
      console.info(`[Mount] ${componentName}: ${mountTime.toFixed(2)}ms`);
    }
  }, [componentName]);
}
