import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBoardStore } from '@/stores/boardStore';
import { WindowManager } from '@/components/board/WindowManager';
import { AddWidgetModal } from '@/components/board/AddWidgetModal';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Sun, Moon, Maximize, Minimize } from 'lucide-react';

export default function BoardViewPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const setActiveBoard = useBoardStore(s => s.setActiveBoard);
  const boards = useBoardStore(s => s.boards);
  const renameBoard = useBoardStore(s => s.renameBoard);
  const boardTheme = useBoardStore(s => s.boardTheme);
  const toggleBoardTheme = useBoardStore(s => s.toggleBoardTheme);
  const [widgetModalOpen, setWidgetModalOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    if (boardTheme === 'dark') {
      html.classList.add('board-dark');
    } else {
      html.classList.remove('board-dark');
    }
    return () => { html.classList.remove('board-dark'); };
  }, [boardTheme]);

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

  if (!board) return null;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      {/* Top bar - hidden in focus mode */}
      {!focusMode && (
        <div className="h-12 border-b-2 border-foreground/20 flex items-center justify-between px-4 shrink-0 bg-background">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/learning/board')} className="text-muted-foreground hover:text-foreground transition-colors p-1 hover:bg-secondary">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <input
              value={board.title}
              onChange={e => renameBoard(board.id, e.target.value)}
              className="text-sm font-black bg-transparent border-none focus:outline-none text-foreground w-48 truncate uppercase"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFocusMode(true)}
              className="h-8 w-8 flex items-center justify-center border-2 border-foreground/20 hover:border-foreground hover:bg-secondary/50 transition-all"
              title="Fokus rejim (F11)"
            >
              <Maximize className="h-3.5 w-3.5 text-foreground" />
            </button>
            <button
              onClick={toggleBoardTheme}
              className="h-8 w-8 flex items-center justify-center border-2 border-foreground/20 hover:border-foreground hover:bg-secondary/50 transition-all"
              title={boardTheme === 'dark' ? 'Yorug\' rejim' : 'Qorong\'i rejim'}
            >
              {boardTheme === 'dark' ? <Sun className="h-3.5 w-3.5 text-foreground" /> : <Moon className="h-3.5 w-3.5 text-foreground" />}
            </button>
            <Button size="sm" onClick={() => setWidgetModalOpen(true)} className="h-8 text-xs px-3 bg-foreground text-background hover:bg-foreground/80 font-bold uppercase">
              <Plus className="h-3.5 w-3.5 mr-1" />
              Widget
            </Button>
          </div>
        </div>
      )}

      {/* Focus mode exit button */}
      {focusMode && (
        <button
          onClick={() => setFocusMode(false)}
          className="fixed top-3 right-3 z-[100] h-8 w-8 flex items-center justify-center bg-background/80 backdrop-blur border border-foreground/20 hover:border-foreground hover:bg-background transition-all opacity-0 hover:opacity-100 focus:opacity-100 rounded-sm"
          title="Fokus rejimdan chiqish (Esc)"
        >
          <Minimize className="h-3.5 w-3.5 text-foreground" />
        </button>
      )}

      {/* Canvas */}
      <div className="flex-1 flex min-h-0">
        <WindowManager hiddenUI={focusMode} />
      </div>

      <AddWidgetModal open={widgetModalOpen} onOpenChange={setWidgetModalOpen} />
    </div>
  );
}
