import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

function extractVideoId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export function YouTubeWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const [urlInput, setUrlInput] = useState('');
  const videoId = widget?.config?.videoId;

  const handleSubmit = () => {
    const vid = extractVideoId(urlInput);
    if (vid) {
      updateWidget(widgetId, { config: { ...widget?.config, videoId: vid } });
      setUrlInput('');
    }
  };

  if (!videoId) {
    return (
      <div className="flex flex-col gap-3 items-center justify-center h-full">
        <p className="text-xs text-muted-foreground">YouTube URL kiriting</p>
        <div className="flex gap-2 w-full max-w-sm">
          <input value={urlInput} onChange={e => setUrlInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSubmit()} placeholder="https://youtube.com/watch?v=..."
            className="flex-1 h-8 px-2.5 text-xs border-2 border-foreground/20 bg-background text-foreground focus:outline-none focus:border-foreground placeholder:text-muted-foreground" />
          <button onClick={handleSubmit} className="h-8 px-3 text-xs font-bold bg-foreground text-background hover:bg-foreground/80 transition-colors">Yuklash</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-2">
      <iframe src={`https://www.youtube.com/embed/${videoId}`} className="w-full flex-1" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
      <button onClick={() => updateWidget(widgetId, { config: {} })} className="text-[11px] text-muted-foreground hover:text-foreground transition-colors self-start">Video almashish</button>
    </div>
  );
}
