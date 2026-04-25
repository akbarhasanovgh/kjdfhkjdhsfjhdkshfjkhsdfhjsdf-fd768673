import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBoardStore } from '@/stores/boardStore';
import { WindowManager } from '@/components/board/WindowManager';
import { AddWidgetModal } from '@/components/board/AddWidgetModal';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Maximize, Minimize, Monitor, ChevronLeft, ChevronRight, FilePlus, Download, Archive, Loader2 } from 'lucide-react';
import { useExportBoard } from '@/components/board/ExportBoardModal';
import { useBoardSync } from '@/hooks/useBoardSync';
import { useBoardTransition } from '@/lib/boardTransition';

function useIsLargeScreen() {
  const [isLarge, setIsLarge] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 2560px)');
    const onChange = () => setIsLarge(mql.matches);
    mql.addEventListener('change', onChange);
    setIsLarge(mql.matches);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return isLarge;
}

export default function BoardViewPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const setActiveBoard = useBoardStore(s => s.setActiveBoard);
  const boards = useBoardStore(s => s.boards);
  const renameBoard = useBoardStore(s => s.renameBoard);
  const classroomMode = useBoardStore(s => s.classroomMode);
  const toggleClassroomMode = useBoardStore(s => s.toggleClassroomMode);
  const compactUI = useBoardStore(s => s.compactUI);
  const addPage = useBoardStore(s => s.addPage);
  const goToNextPage = useBoardStore(s => s.goToNextPage);
  const goToPrevPage = useBoardStore(s => s.goToPrevPage);
  const activePageId = useBoardStore(s => s.activePageId);
  const [widgetModalOpen, setWidgetModalOpen] = useState(false);
  const { handleExport, handleExportAll, exporting } = useExportBoard();
  const [focusMode, setFocusMode] = useState(false);
  const isLargeScreen = useIsLargeScreen();
  useBoardSync();

  useEffect(() => {
    if (boardId) setActiveBoard(boardId);
  }, [boardId, setActiveBoard]);

  const board = boards.find(b => b.id === boardId);

  useEffect(() => {
    if (boards.length > 0 && boardId && !board) {
      navigate('/learning/board', { replace: true });
    }
  }, [boards, boardId, board, navigate]);

  // Escape exits focus mode
  useEffect(() => {
    if (!focusMode) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [focusMode]);

  // Classroom mode auto-activates focus mode
  useEffect(() => {
    if (classroomMode) setFocusMode(true);
  }, [classroomMode]);

  const { getSourceRect, isTransitioning, setTransitioning } = useBoardTransition();
  const overlayRef = useRef<HTMLDivElement>(null);
  const [showContent, setShowContent] = useState(!isTransitioning);

  // Morph-in animation
  useEffect(() => {
    if (!isTransitioning || !boardId) {
      setShowContent(true);
      return;
    }
    const sourceRect = getSourceRect(boardId);
    if (!sourceRect || !overlayRef.current) {
      setTransitioning(false);
      setShowContent(true);
      return;
    }
    const el = overlayRef.current;
    // Start at source card position
    el.style.position = 'fixed';
    el.style.zIndex = '9999';
    el.style.top = `${sourceRect.top}px`;
    el.style.left = `${sourceRect.left}px`;
    el.style.width = `${sourceRect.width}px`;
    el.style.height = `${sourceRect.height}px`;
    el.style.borderRadius = '0px';
    el.style.opacity = '1';
    el.style.transition = 'none';
    el.style.display = 'block';

    // Force reflow
    el.getBoundingClientRect();

    // Animate to fullscreen
    el.style.transition = 'all 0.45s cubic-bezier(0.4, 0, 0.15, 1)';
    el.style.top = '0px';
    el.style.left = '0px';
    el.style.width = '100vw';
    el.style.height = '100vh';
    el.style.borderRadius = '0px';

    const onEnd = () => {
      el.style.display = 'none';
      setTransitioning(false);
      setShowContent(true);
      el.removeEventListener('transitionend', onEnd);
    };
    el.addEventListener('transitionend', onEnd);

    return () => el.removeEventListener('transitionend', onEnd);
  }, [isTransitioning, boardId, getSourceRect, setTransitioning]);

  if (!board) return null;

  const pages = board.pages || [];
  const currentPageIndex = pages.findIndex(p => p.id === activePageId);
  const totalPages = pages.length;
  const showTopBar = !focusMode && !classroomMode;
  const lgNav = (classroomMode && !compactUI) || (!classroomMode && isLargeScreen);
  return (
    <>
      {/* Morph overlay */}
      <div
        ref={overlayRef}
        className="bg-background border-2 border-foreground/20"
        style={{ display: 'none', pointerEvents: 'none' }}
      />
    <div className={`h-screen flex flex-col overflow-hidden bg-background ${showContent ? 'animate-fade-in' : 'opacity-0'}`} style={{ animationDuration: '0.2s' }}>
      {/* Top bar — glassmorphic */}
      {showTopBar && (
        <div className={`relative border-b border-border/60 bg-background/85 backdrop-blur-2xl flex items-center justify-between gap-3 px-4 shrink-0 ${isLargeScreen ? 'h-16' : 'h-14'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => navigate('/learning/board')}
              className={`flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors ${isLargeScreen ? 'h-11 w-11' : 'h-9 w-9'}`}
              title="Orqaga"
            >
              <ArrowLeft className={isLargeScreen ? 'h-5 w-5' : 'h-4 w-4'} />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`shrink-0 rounded-xl bg-violet-500/10 ring-1 ring-inset ring-violet-500/20 flex items-center justify-center ${isLargeScreen ? 'h-10 w-10' : 'h-8 w-8'}`}>
                <Monitor className={`text-violet-500 ${isLargeScreen ? 'h-5 w-5' : 'h-4 w-4'}`} strokeWidth={2.2} />
              </div>
              <input
                value={board.title}
                onChange={e => renameBoard(board.id, e.target.value)}
                className={`font-semibold bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-violet-500/30 rounded-md px-1.5 text-foreground min-w-0 max-w-[180px] sm:max-w-[280px] truncate ${isLargeScreen ? 'text-base' : 'text-sm'}`}
              />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleClassroomMode}
              className={`hidden sm:flex items-center gap-1.5 rounded-xl transition-all font-medium ${
                isLargeScreen ? 'h-11 px-4 text-sm' : 'h-9 px-3 text-xs'
              } ${
                classroomMode
                  ? 'bg-violet-500/10 text-violet-500 ring-1 ring-inset ring-violet-500/30'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/60'
              }`}
              title="Sinf rejimi"
            >
              <Monitor className={isLargeScreen ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
              Sinf
            </button>
            <button
              onClick={() => setFocusMode(true)}
              className={`flex items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-all ${isLargeScreen ? 'h-11 w-11' : 'h-9 w-9'}`}
              title="Fokus rejim"
            >
              <Maximize className={isLargeScreen ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
            </button>
            <button
              onClick={handleExport}
              disabled={exporting}
              className={`hidden sm:flex items-center gap-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-all font-medium ${
                isLargeScreen ? 'h-11 px-3 text-sm' : 'h-9 px-3 text-xs'
              } ${exporting ? 'opacity-50 pointer-events-none' : ''}`}
              title="PNG"
            >
              {exporting
                ? <Loader2 className={`${isLargeScreen ? 'h-4 w-4' : 'h-3.5 w-3.5'} animate-spin`} />
                : <Download className={isLargeScreen ? 'h-4 w-4' : 'h-3.5 w-3.5'} />}
              PNG
            </button>
            {(board.pages?.length || 0) > 1 && (
              <button
                onClick={handleExportAll}
                disabled={exporting}
                className={`hidden md:flex items-center gap-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-all font-medium ${
                  isLargeScreen ? 'h-11 px-3 text-sm' : 'h-9 px-3 text-xs'
                } ${exporting ? 'opacity-50 pointer-events-none' : ''}`}
                title="ZIP"
              >
                {exporting
                  ? <Loader2 className={`${isLargeScreen ? 'h-4 w-4' : 'h-3.5 w-3.5'} animate-spin`} />
                  : <Archive className={isLargeScreen ? 'h-4 w-4' : 'h-3.5 w-3.5'} />}
                ZIP
              </button>
            )}
            <div className={`hidden sm:block w-px bg-border/60 ${isLargeScreen ? 'h-7 mx-1' : 'h-5 mx-1'}`} />
            <Button
              size="sm"
              onClick={() => setWidgetModalOpen(true)}
              className={`rounded-xl bg-violet-500 hover:bg-violet-500/90 text-white font-semibold shadow-sm ${isLargeScreen ? 'h-11 text-sm px-4' : 'h-9 text-xs px-3.5'}`}
            >
              <Plus className={isLargeScreen ? 'h-4 w-4 mr-1.5' : 'h-3.5 w-3.5 mr-1.5'} />
              Widget
            </Button>
          </div>
        </div>
      )}

      {/* Focus mode exit button */}
      {focusMode && !classroomMode && (
        <button
          onClick={() => setFocusMode(false)}
          className={`fixed top-3 right-3 z-[100] flex items-center justify-center bg-background/80 backdrop-blur border border-foreground/20 hover:border-foreground hover:bg-background transition-all rounded-sm ${isLargeScreen ? 'h-12 w-12' : 'h-8 w-8'}`}
          title="Fokus rejimdan chiqish (Esc)"
        >
          <Minimize className={isLargeScreen ? 'h-5 w-5 text-foreground' : 'h-3.5 w-3.5 text-foreground'} />
        </button>
      )}

      {/* Classroom mode top controls (minimal) */}
      {classroomMode && (
        <div className={`fixed top-3 right-3 z-[100] flex items-center ${compactUI ? 'gap-1' : 'gap-2'}`}>
          <button
            onClick={() => setWidgetModalOpen(true)}
            className={`flex items-center justify-center bg-background/90 backdrop-blur-xl border-2 border-foreground/20 hover:border-foreground hover:bg-background transition-all shadow-lg ${
              compactUI ? 'h-8 w-8 rounded-lg' : 'h-12 w-12 rounded-xl'
            }`}
            title="Widget qo'shish"
          >
            <Plus className={compactUI ? 'h-4 w-4 text-foreground' : 'h-6 w-6 text-foreground'} />
          </button>
          <button
            onClick={() => { toggleClassroomMode(); setFocusMode(false); }}
            className={`flex items-center gap-2 bg-background/90 backdrop-blur-xl border-2 border-primary hover:bg-background transition-all shadow-lg font-bold text-primary ${
              compactUI ? 'h-8 px-3 rounded-lg text-xs' : 'h-12 px-4 rounded-xl text-sm'
            }`}
            title="Sinf rejimdan chiqish"
          >
            <Monitor className={compactUI ? 'h-3.5 w-3.5' : 'h-5 w-5'} />
            Chiqish
          </button>
        </div>
      )}

      {/* Canvas */}
      <div className="flex-1 flex min-h-0">
        <WindowManager hiddenUI={focusMode && !classroomMode} classroomMode={classroomMode} />
      </div>

      {/* Page navigation — bottom right, hidden in pure focus mode */}
      {totalPages > 0 && !(!classroomMode && focusMode) && (
        <div className={`fixed z-[60] flex items-center bg-background/95 backdrop-blur-xl border border-foreground/15 shadow-xl ${
          lgNav
            ? 'bottom-4 right-4 rounded-xl p-1.5 gap-2'
            : 'bottom-4 right-4 rounded-lg p-1 gap-1'
        }`}
          style={{ boxShadow: '0 4px 20px -4px rgba(0,0,0,0.2)' }}
        >
          <button
            onClick={goToPrevPage}
            disabled={currentPageIndex <= 0}
            className={`flex items-center justify-center transition-all ${
              lgNav ? 'h-12 w-12 rounded-xl' : 'h-8 w-8 rounded-md'
            } ${currentPageIndex <= 0 ? 'opacity-30 pointer-events-none' : 'hover:bg-accent'}`}
            title="Oldingi sahifa"
          >
            <ChevronLeft className={lgNav ? 'h-6 w-6' : 'h-4 w-4'} />
          </button>
          
          <span className={`font-bold text-foreground select-none min-w-[40px] text-center ${
            lgNav ? 'text-lg px-2' : 'text-xs px-1'
          }`}>
            {currentPageIndex + 1}/{totalPages}
          </span>
          
          <button
            onClick={goToNextPage}
            disabled={currentPageIndex >= totalPages - 1}
            className={`flex items-center justify-center transition-all ${
              lgNav ? 'h-12 w-12 rounded-xl' : 'h-8 w-8 rounded-md'
            } ${currentPageIndex >= totalPages - 1 ? 'opacity-30 pointer-events-none' : 'hover:bg-accent'}`}
            title="Keyingi sahifa"
          >
            <ChevronRight className={lgNav ? 'h-6 w-6' : 'h-4 w-4'} />
          </button>

          <div className={`bg-foreground/10 ${lgNav ? 'w-px h-8' : 'w-px h-5'}`} />

          <button
            onClick={() => addPage()}
            className={`flex items-center justify-center transition-all hover:bg-accent ${
              lgNav ? 'h-12 w-12 rounded-xl' : 'h-8 w-8 rounded-md'
            }`}
            title="Yangi sahifa"
          >
            <FilePlus className={lgNav ? 'h-5 w-5' : 'h-3.5 w-3.5'} />
          </button>
        </div>
      )}

      <AddWidgetModal open={widgetModalOpen} onOpenChange={setWidgetModalOpen} />
      
    </div>
    </>
  );
}
