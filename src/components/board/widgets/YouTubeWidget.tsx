import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { toast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

function extractVideoId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export function YouTubeWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const [urlInput, setUrlInput] = useState('');
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const videoId = widget?.config?.videoId;

  const handleSubmit = async () => {
    const vid = extractVideoId(urlInput);
    if (!vid) {
      toast({ title: 'Noto\'g\'ri YouTube havola', variant: 'destructive' });
      return;
    }
    if (!user) {
      toast({ title: 'Avval tizimga kiring', variant: 'destructive' });
      return;
    }
    setBusy(true);
    try {
      const { data: canPaste, error: checkErr } = await supabase.rpc('check_usage_limit', {
        target_user_id: user.id,
        limit_type: 'youtube_widget_paste',
      });
      if (checkErr) throw checkErr;
      if (!canPaste) {
        toast({
          title: 'YouTube limit tugadi',
          description: 'Bu oy uchun YouTube video qo\'shish limiti tugadi. Obunangizni yangilang.',
          variant: 'destructive',
        });
        return;
      }
      const { error: incErr } = await supabase.rpc('increment_usage', {
        target_user_id: user.id,
        limit_type: 'youtube_widget_paste',
      });
      if (incErr) throw incErr;
      updateWidget(widgetId, { config: { ...widget?.config, videoId: vid } });
      setUrlInput('');
      queryClient.invalidateQueries({ queryKey: ['usage', user.id] });
    } catch (e: any) {
      toast({ title: 'Xatolik', description: e?.message ?? 'Yuklab bo\'lmadi', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  if (!videoId) {
    return (
      <div className="flex flex-col gap-3 items-center justify-center h-full">
        <p className="text-xs text-muted-foreground">YouTube URL kiriting</p>
        <div className="flex gap-2 w-full max-w-sm">
          <input value={urlInput} onChange={e => setUrlInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !busy && handleSubmit()} placeholder="https://youtube.com/watch?v=..."
            className="flex-1 h-8 px-2.5 text-xs border-2 border-foreground/20 bg-background text-foreground focus:outline-none focus:border-foreground placeholder:text-muted-foreground" />
          <button onClick={handleSubmit} disabled={busy} className="h-8 px-3 text-xs font-bold bg-foreground text-background hover:bg-foreground/80 disabled:opacity-50 transition-colors">{busy ? '…' : 'Yuklash'}</button>
        </div>
        <p className="text-[10px] text-muted-foreground">Obuna asosida cheklov qo'llaniladi</p>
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
