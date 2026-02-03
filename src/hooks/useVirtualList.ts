import { useState, useEffect, useRef, useCallback, useMemo } from "react";

interface UseVirtualListOptions<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
}

interface VirtualListResult<T> {
  virtualItems: { item: T; index: number; style: React.CSSProperties }[];
  totalHeight: number;
  containerRef: React.RefObject<HTMLDivElement>;
  handleScroll: () => void;
}

export function useVirtualList<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 3,
}: UseVirtualListOptions<T>): VirtualListResult<T> {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      setScrollTop(containerRef.current.scrollTop);
    }
  }, []);

  const totalHeight = items.length * itemHeight;

  const virtualItems = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      items.length - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );

    const result: { item: T; index: number; style: React.CSSProperties }[] = [];

    for (let i = startIndex; i <= endIndex; i++) {
      result.push({
        item: items[i],
        index: i,
        style: {
          position: "absolute",
          top: i * itemHeight,
          height: itemHeight,
          left: 0,
          right: 0,
        },
      });
    }

    return result;
  }, [items, itemHeight, containerHeight, scrollTop, overscan]);

  return {
    virtualItems,
    totalHeight,
    containerRef,
    handleScroll,
  };
}

// Simpler hook for grid-based virtual scrolling (cards)
interface UseVirtualGridOptions<T> {
  items: T[];
  rowHeight: number;
  columnsPerRow: number;
  containerHeight: number;
  overscan?: number;
}

export function useVirtualGrid<T>({
  items,
  rowHeight,
  columnsPerRow,
  containerHeight,
  overscan = 2,
}: UseVirtualGridOptions<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      setScrollTop(containerRef.current.scrollTop);
    }
  }, []);

  const totalRows = Math.ceil(items.length / columnsPerRow);
  const totalHeight = totalRows * rowHeight;

  const virtualRows = useMemo(() => {
    const startRow = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const endRow = Math.min(
      totalRows - 1,
      Math.ceil((scrollTop + containerHeight) / rowHeight) + overscan
    );

    const result: { items: T[]; rowIndex: number; style: React.CSSProperties }[] = [];

    for (let row = startRow; row <= endRow; row++) {
      const startIdx = row * columnsPerRow;
      const rowItems = items.slice(startIdx, startIdx + columnsPerRow);
      
      result.push({
        items: rowItems,
        rowIndex: row,
        style: {
          position: "absolute",
          top: row * rowHeight,
          height: rowHeight,
          left: 0,
          right: 0,
        },
      });
    }

    return result;
  }, [items, rowHeight, columnsPerRow, containerHeight, scrollTop, totalRows, overscan]);

  return {
    virtualRows,
    totalHeight,
    containerRef,
    handleScroll,
  };
}
