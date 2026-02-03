import { memo, useMemo, useCallback, useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// ============================================
// MEMOIZED CARD COMPONENT
// Prevents unnecessary re-renders
// ============================================

interface CardData {
  id: string;
  [key: string]: unknown;
}

interface MemoizedCardProps<T extends CardData> {
  item: T;
  index: number;
  renderCard: (item: T, index: number) => React.ReactNode;
  className?: string;
  animationDelay?: number;
}

export const MemoizedCard = memo(function MemoizedCard<T extends CardData>({
  item,
  index,
  renderCard,
  className,
  animationDelay = 0.03,
}: MemoizedCardProps<T>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        delay: Math.min(index * animationDelay, 0.3), 
        duration: 0.3,
        ease: "easeOut"
      }}
      className={className}
    >
      {renderCard(item, index)}
    </motion.div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison - only re-render if item ID changes
  return prevProps.item.id === nextProps.item.id && 
         prevProps.index === nextProps.index;
});

// ============================================
// VIRTUALIZED GRID COMPONENT
// For rendering large lists efficiently
// ============================================

interface VirtualizedGridProps<T extends CardData> {
  items: T[];
  renderCard: (item: T, index: number) => React.ReactNode;
  columns?: { sm?: number; md?: number; lg?: number; xl?: number };
  gap?: number;
  className?: string;
  pageSize?: number;
  loadMoreThreshold?: number;
}

export function VirtualizedGrid<T extends CardData>({
  items,
  renderCard,
  columns = { sm: 1, md: 2, lg: 3, xl: 4 },
  gap = 4,
  className,
  pageSize = 24,
  loadMoreThreshold = 400,
}: VirtualizedGridProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [displayCount, setDisplayCount] = useState(pageSize);
  
  // Visible items
  const visibleItems = useMemo(() => {
    return items.slice(0, displayCount);
  }, [items, displayCount]);

  const hasMore = displayCount < items.length;

  // Infinite scroll with intersection observer
  useEffect(() => {
    if (!hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setDisplayCount((prev) => Math.min(prev + pageSize, items.length));
        }
      },
      { rootMargin: `${loadMoreThreshold}px` }
    );

    // Observe a sentinel element at the bottom
    const sentinel = document.getElementById("load-more-sentinel");
    if (sentinel) observer.observe(sentinel);

    return () => observer.disconnect();
  }, [hasMore, pageSize, items.length, loadMoreThreshold]);

  // Reset display count when items change
  useEffect(() => {
    setDisplayCount(pageSize);
  }, [items, pageSize]);

  // Stable render callback
  const stableRenderCard = useCallback(renderCard, []);

  const gridClass = cn(
    "grid gap-4",
    `grid-cols-1`,
    `sm:grid-cols-${columns.sm || 1}`,
    `md:grid-cols-${columns.md || 2}`,
    `lg:grid-cols-${columns.lg || 3}`,
    `xl:grid-cols-${columns.xl || 4}`,
    className
  );

  return (
    <div ref={containerRef}>
      <div className={gridClass} style={{ gap: `${gap * 4}px` }}>
        {visibleItems.map((item, index) => (
          <MemoizedCard
            key={item.id}
            item={item}
            index={index}
            renderCard={stableRenderCard}
          />
        ))}
      </div>
      
      {hasMore && (
        <div 
          id="load-more-sentinel" 
          className="h-20 flex items-center justify-center"
        >
          <div className="w-6 h-6 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}

// ============================================
// OPTIMIZED LIST WRAPPER
// With search and filtering
// ============================================

interface OptimizedListWrapperProps<T extends CardData> {
  items: T[];
  isLoading?: boolean;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  renderCard: (item: T, index: number) => React.ReactNode;
  gridClassName?: string;
  searchValue?: string;
  filterFn?: (item: T, search: string) => boolean;
}

export function OptimizedListWrapper<T extends CardData>({
  items,
  isLoading,
  emptyMessage = "No items found",
  emptyIcon,
  renderCard,
  gridClassName,
  searchValue = "",
  filterFn,
}: OptimizedListWrapperProps<T>) {
  // Memoized filtered items
  const filteredItems = useMemo(() => {
    if (!searchValue.trim() || !filterFn) {
      return items;
    }
    return items.filter((item) => filterFn(item, searchValue));
  }, [items, searchValue, filterFn]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (filteredItems.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-20"
      >
        {emptyIcon && (
          <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
            {emptyIcon}
          </div>
        )}
        <p className="font-bold uppercase tracking-tight text-lg">{emptyMessage}</p>
      </motion.div>
    );
  }

  return (
    <VirtualizedGrid
      items={filteredItems}
      renderCard={renderCard}
      className={gridClassName}
    />
  );
}

// ============================================
// LAZY LOAD WRAPPER
// Defers rendering until visible
// ============================================

interface LazyLoadWrapperProps {
  children: React.ReactNode;
  placeholder?: React.ReactNode;
  threshold?: number;
  className?: string;
}

export function LazyLoadWrapper({
  children,
  placeholder,
  threshold = 100,
  className,
}: LazyLoadWrapperProps) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: `${threshold}px` }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold]);

  return (
    <div ref={ref} className={className}>
      {isVisible ? children : placeholder}
    </div>
  );
}

// ============================================
// SKELETON GRID
// For loading states
// ============================================

interface SkeletonGridProps {
  count?: number;
  columns?: { sm?: number; md?: number; lg?: number };
  aspectRatio?: "square" | "video" | "card";
}

export function SkeletonGrid({
  count = 6,
  columns = { sm: 1, md: 2, lg: 3 },
  aspectRatio = "card",
}: SkeletonGridProps) {
  const aspectClass = {
    square: "aspect-square",
    video: "aspect-video",
    card: "aspect-[3/4]",
  }[aspectRatio];

  return (
    <div className={cn(
      "grid gap-4",
      `grid-cols-1 sm:grid-cols-${columns.sm} md:grid-cols-${columns.md} lg:grid-cols-${columns.lg}`
    )}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "bg-secondary animate-pulse border-2 border-foreground/10",
            aspectClass
          )}
        />
      ))}
    </div>
  );
}
