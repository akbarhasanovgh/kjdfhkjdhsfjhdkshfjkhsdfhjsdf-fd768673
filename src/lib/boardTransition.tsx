import { createContext, useContext, useRef, useCallback, useState, ReactNode } from 'react';

interface TransitionRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface BoardTransitionContextType {
  setSourceRect: (boardId: string, rect: TransitionRect) => void;
  getSourceRect: (boardId: string) => TransitionRect | null;
  isTransitioning: boolean;
  setTransitioning: (v: boolean) => void;
}

const BoardTransitionContext = createContext<BoardTransitionContextType>({
  setSourceRect: () => {},
  getSourceRect: () => null,
  isTransitioning: false,
  setTransitioning: () => {},
});

export function BoardTransitionProvider({ children }: { children: ReactNode }) {
  const rectsRef = useRef<Record<string, TransitionRect>>({});
  const [isTransitioning, setTransitioning] = useState(false);

  const setSourceRect = useCallback((boardId: string, rect: TransitionRect) => {
    rectsRef.current[boardId] = rect;
  }, []);

  const getSourceRect = useCallback((boardId: string) => {
    return rectsRef.current[boardId] || null;
  }, []);

  return (
    <BoardTransitionContext.Provider value={{ setSourceRect, getSourceRect, isTransitioning, setTransitioning }}>
      {children}
    </BoardTransitionContext.Provider>
  );
}

export const useBoardTransition = () => useContext(BoardTransitionContext);
