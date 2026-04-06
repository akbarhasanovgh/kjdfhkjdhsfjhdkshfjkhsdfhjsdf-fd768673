import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBoardStore } from '@/stores/boardStore';
import { WindowManager } from '@/components/board/WindowManager';
import { AddWidgetModal } from '@/components/board/AddWidgetModal';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Maximize, Minimize, Monitor, FilePlus, ChevronDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export default function BoardViewPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const setActiveBoard = useBoardStore(s => s.setActiveBoard);
  const boards = useBoardStore(s => s.boards);
  const renameBoard = useBoardStore(s => s.renameBoard);
  const createBoard = useBoardStore(s => s.createBoard);
  const classroomMode = useBoardStore(s => s.classroomMode);
  const toggleClassroomMode = useBoardStore(s => s.toggleClassroomMode);
  const allBoards = useBoardStore(s => s.boards);
  const [widgetModalOpen, setWidgetModalOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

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

  if (!board) return null;

  const showTopBar = !focusMode && !classroomMode;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      {/* Top bar - hidden in focus mode and classroom mode */}
      {showTopBar && (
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
              onClick={toggleClassroomMode}
              className={`h-8 px-3 flex items-center gap-1.5 border-2 transition-all text-xs font-bold uppercase ${
                classroomMode
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-foreground/20 hover:border-foreground hover:bg-secondary/50 text-muted-foreground'
              }`}
              title="Sinf rejimi — katta ekranlar uchun"
            >
              <Monitor className="h-3.5 w-3.5" />
              Sinf
            </button>
            <button
              onClick={() => setFocusMode(true)}
              className="h-8 w-8 flex items-center justify-center border-2 border-foreground/20 hover:border-foreground hover:bg-secondary/50 transition-all"
              title="Fokus rejim (F11)"
            >
              <Maximize className="h-3.5 w-3.5 text-foreground" />
            </button>
            <Button size="sm" onClick={() => setWidgetModalOpen(true)} className="h-8 text-xs px-3 bg-foreground text-background hover:bg-foreground/80 font-bold uppercase">
              <Plus className="h-3.5 w-3.5 mr-1" />
              Widget
            </Button>
          </div>
        </div>
      )}

      {/* Focus mode exit button (not in classroom mode — classroom has its own exit) */}
      {focusMode && !classroomMode && (
        <button
          onClick={() => setFocusMode(false)}
          className="fixed top-3 right-3 z-[100] h-8 w-8 flex items-center justify-center bg-background/80 backdrop-blur border border-foreground/20 hover:border-foreground hover:bg-background transition-all rounded-sm"
          title="Fokus rejimdan chiqish (Esc)"
        >
          <Minimize className="h-3.5 w-3.5 text-foreground" />
        </button>
      )}

      {/* Classroom mode floating controls */}
      {classroomMode && (
        <div className="fixed top-3 right-3 z-[100] flex items-center gap-2">
          {/* New board button */}
          <button
            onClick={() => {
              const id = createBoard('Yangi doska');
              navigate(`/learning/board/${id}`);
            }}
            className="h-12 px-4 flex items-center gap-2 bg-background/90 backdrop-blur-xl border-2 border-foreground/20 hover:border-foreground hover:bg-background transition-all rounded-xl shadow-lg text-sm font-bold"
            title="Yangi doska yaratish"
          >
            <FilePlus className="h-5 w-5" />
            Yangi
          </button>
          {/* Switch board dropdown */}
          {allBoards.length > 1 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="h-12 px-4 flex items-center gap-2 bg-background/90 backdrop-blur-xl border-2 border-foreground/20 hover:border-foreground hover:bg-background transition-all rounded-xl shadow-lg text-sm font-bold max-w-[180px]"
                  title="Boshqa doskaga o'tish"
                >
                  <span className="truncate">{board.title}</span>
                  <ChevronDown className="h-4 w-4 shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-60 overflow-y-auto">
                {allBoards.map(b => (
                  <DropdownMenuItem
                    key={b.id}
                    onClick={() => navigate(`/learning/board/${b.id}`)}
                    className={`text-sm font-semibold ${b.id === boardId ? 'bg-accent' : ''}`}
                  >
                    {b.title}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <button
            onClick={() => setWidgetModalOpen(true)}
            className="h-12 w-12 flex items-center justify-center bg-background/90 backdrop-blur-xl border-2 border-foreground/20 hover:border-foreground hover:bg-background transition-all rounded-xl shadow-lg"
            title="Widget qo'shish"
          >
            <Plus className="h-6 w-6 text-foreground" />
          </button>
          <button
            onClick={() => {
              toggleClassroomMode();
              setFocusMode(false);
            }}
            className="h-12 px-4 flex items-center gap-2 bg-background/90 backdrop-blur-xl border-2 border-primary hover:bg-background transition-all rounded-xl shadow-lg text-sm font-bold text-primary"
            title="Sinf rejimdan chiqish"
          >
            <Monitor className="h-5 w-5" />
            Chiqish
          </button>
        </div>
      )}

      {/* Canvas */}
      <div className="flex-1 flex min-h-0">
        <WindowManager hiddenUI={focusMode && !classroomMode} classroomMode={classroomMode} />
      </div>

      <AddWidgetModal open={widgetModalOpen} onOpenChange={setWidgetModalOpen} />
    </div>
  );
}
