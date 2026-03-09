import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBoardStore } from '@/stores/boardStore';
import { Plus, Trash2, Layout as LayoutIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Layout } from '@/components/Layout';
import { useSEO } from '@/hooks/useSEO';

export default function BoardDashboard() {
  const boards = useBoardStore(s => s.boards);
  const createBoard = useBoardStore(s => s.createBoard);
  const deleteBoard = useBoardStore(s => s.deleteBoard);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');

  useSEO({
    title: "Doska - O'quv taxtasi",
    description: "Interaktiv o'quv taxtasi: eslatmalar, videolar, vazifalar va boshqalar bilan o'rganishni samarali qiling.",
    keywords: "doska, whiteboard, o'quv taxtasi, ta'lim, edupath",
  });

  const handleCreate = () => {
    const name = title.trim() || `Doska ${boards.length + 1}`;
    const id = createBoard(name);
    setTitle('');
    navigate(`/learning/board/${id}`);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight">Doska</h1>
            <p className="text-sm text-muted-foreground mt-1">O'quv taxtangizni yarating va o'rganishni boshlang</p>
          </div>
        </div>

        {/* Create new board */}
        <div className="flex gap-2 mb-8">
          <Input
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
            placeholder="Yangi doska nomi..."
            className="border-2 border-foreground/20 focus:border-foreground"
          />
          <Button onClick={handleCreate} className="bg-foreground text-background hover:bg-foreground/80 font-bold uppercase shrink-0">
            <Plus className="h-4 w-4 mr-2" />
            Yaratish
          </Button>
        </div>

        {/* Board list */}
        {boards.length === 0 ? (
          <div className="text-center py-20">
            <div className="h-16 w-16 mx-auto mb-4 bg-accent/20 border-2 border-foreground flex items-center justify-center">
              <LayoutIcon className="h-8 w-8 text-foreground" />
            </div>
            <h2 className="text-lg font-black uppercase mb-2">Hali doskalar yo'q</h2>
            <p className="text-sm text-muted-foreground">Yuqoridagi tugmadan yangi doska yarating</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {boards.map(board => (
              <button
                key={board.id}
                onClick={() => navigate(`/learning/board/${board.id}`)}
                className="group text-left p-4 border-2 border-foreground/20 hover:border-foreground bg-background hover:bg-secondary/50 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black uppercase truncate">{board.title}</h3>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {new Date(board.updatedAt).toLocaleDateString('uz-UZ')}
                    </p>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); deleteBoard(board.id); }}
                    className="h-6 w-6 flex items-center justify-center text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
