import { useState, useEffect, useCallback } from "react";

// Breakpoint values matching Tailwind config
const breakpoints = {
  xs: 375,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

type Breakpoint = keyof typeof breakpoints;

/**
 * Hook to detect current breakpoint and device type
 */
export function useResponsive() {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 0,
    height: typeof window !== "undefined" ? window.innerHeight : 0,
  });

  useEffect(() => {
    let rafId: number | null = null;

    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setWindowSize({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      });
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const width = windowSize.width;
  const height = windowSize.height;

  // Device type detection
  const isMobile = width < breakpoints.md;
  const isTablet = width >= breakpoints.md && width < breakpoints.lg;
  const isDesktop = width >= breakpoints.lg;
  const isSmallMobile = width < breakpoints.sm;
  const isLargeMobile = width >= breakpoints.sm && width < breakpoints.md;

  // Touch device detection
  const isTouchDevice = typeof window !== "undefined" && (
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0
  );

  // Orientation detection
  const isLandscape = width > height;
  const isPortrait = height > width;

  // Safe area detection (for notched devices)
  const hasSafeArea = typeof window !== "undefined" && 
    CSS.supports("padding-top: env(safe-area-inset-top)");

  // Current breakpoint
  const getCurrentBreakpoint = useCallback((): Breakpoint => {
    if (width >= breakpoints["2xl"]) return "2xl";
    if (width >= breakpoints.xl) return "xl";
    if (width >= breakpoints.lg) return "lg";
    if (width >= breakpoints.md) return "md";
    if (width >= breakpoints.sm) return "sm";
    return "xs";
  }, [width]);

  // Breakpoint comparison utilities
  const isAbove = useCallback((bp: Breakpoint) => width >= breakpoints[bp], [width]);
  const isBelow = useCallback((bp: Breakpoint) => width < breakpoints[bp], [width]);
  const isBetween = useCallback(
    (bpMin: Breakpoint, bpMax: Breakpoint) =>
      width >= breakpoints[bpMin] && width < breakpoints[bpMax],
    [width]
  );

  return {
    // Window dimensions
    width,
    height,
    windowSize,

    // Device types
    isMobile,
    isTablet,
    isDesktop,
    isSmallMobile,
    isLargeMobile,
    isTouchDevice,

    // Orientation
    isLandscape,
    isPortrait,

    // Safe area
    hasSafeArea,

    // Breakpoint utilities
    breakpoint: getCurrentBreakpoint(),
    isAbove,
    isBelow,
    isBetween,
    breakpoints,
  };
}

/**
 * Hook for responsive values based on breakpoints
 */
export function useResponsiveValue<T>(values: Partial<Record<Breakpoint | "default", T>>): T {
  const { breakpoint } = useResponsive();
  
  // Priority order from largest to smallest
  const priorityOrder: (Breakpoint | "default")[] = ["2xl", "xl", "lg", "md", "sm", "xs", "default"];
  
  // Find the current breakpoint index
  const currentIndex = priorityOrder.indexOf(breakpoint);
  
  // Find the closest defined value
  for (let i = currentIndex; i < priorityOrder.length; i++) {
    const bp = priorityOrder[i];
    if (values[bp] !== undefined) {
      return values[bp] as T;
    }
  }
  
  return values.default as T;
}

/**
 * Hook to detect if user prefers reduced motion
 */
export function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const listener = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  return prefersReducedMotion;
}

/**
 * Hook to detect keyboard visibility on mobile
 */
export function useKeyboardVisible() {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const { isMobile } = useResponsive();

  useEffect(() => {
    if (!isMobile) return;

    const initialHeight = window.innerHeight;
    
    const handleResize = () => {
      // If viewport height reduced significantly, keyboard is likely visible
      const heightDifference = initialHeight - window.innerHeight;
      setIsKeyboardVisible(heightDifference > 150);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isMobile]);

  return isKeyboardVisible;
}

/**
 * Hook for swipe gestures
 */
export function useSwipeGesture(
  onSwipeLeft?: () => void,
  onSwipeRight?: () => void,
  threshold = 50
) {
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  }, []);

  const onTouchEnd = useCallback(() => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > threshold;
    const isRightSwipe = distance < -threshold;

    if (isLeftSwipe && onSwipeLeft) {
      onSwipeLeft();
    }
    if (isRightSwipe && onSwipeRight) {
      onSwipeRight();
    }
  }, [touchStart, touchEnd, threshold, onSwipeLeft, onSwipeRight]);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
  };
}
