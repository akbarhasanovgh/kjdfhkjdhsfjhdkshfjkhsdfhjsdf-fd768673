import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { Plus, Trash } from "@phosphor-icons/react";

export function TasksWidget({ widgetId }: { widgetId: string }) {
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const tasks = useBoardStore(s => s.tasks);
  const addTask = useBoardStore(s => s.addTask);
  const toggleTask = useBoardStore(s => s.toggleTask);
  const removeTask = useBoardStore(s => s.removeTask);
  const [input, setInput] = useState('');

  const boardTasks = tasks.filter(t => t.boardId === activeBoardId);

  const handleAdd = () => { if (!input.trim()) return; addTask(input); setInput(''); };

  return (
    <div className="flex flex-col h-full">
      <div className="flex gap-1.5 mb-3 shrink-0">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAdd()} placeholder="Vazifa qo'shish..."
          className="flex-1 h-7 px-2.5 text-xs border-2 border-foreground/20 bg-background text-foreground focus:outline-none focus:border-foreground placeholder:text-muted-foreground" />
        <button onClick={handleAdd} className="h-7 w-7 flex items-center justify-center bg-foreground text-background hover:bg-foreground/80 transition-colors shrink-0">
          <Plus className="h-3 w-3" />
        </button>
      </div>
      <div className="flex-1 overflow-auto space-y-0.5">
        {boardTasks.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Hali vazifalar yo'q</p>}
        {boardTasks.map(task => (
          <div key={task.id} className="group flex items-center gap-2 py-1.5 px-1 hover:bg-muted/30 transition-colors">
            <input type="checkbox" checked={task.done} onChange={() => toggleTask(task.id)} className="h-3.5 w-3.5 border-foreground accent-accent shrink-0 cursor-pointer" />
            <span className={`flex-1 text-xs ${task.done ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{task.text}</span>
            <button onClick={() => removeTask(task.id)} className="h-4 w-4 items-center justify-center text-muted-foreground hover:text-destructive transition-colors hidden group-hover:flex shrink-0">
              <Trash className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
