import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useBoardStore } from '@/stores/boardStore';
import { ScrollArea } from '@/components/ui/scroll-area';

import { cn } from '@/lib/utils';
import { ArrowLeft, BookOpen, CaretRight, Clock, MagnifyingGlass, Play, User } from "@phosphor-icons/react";

interface Course {
  id: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  instructor: string | null;
  thumbnail_url: string | null;
}

interface Video {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
}

export function CourseWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const [search, setSearch] = useState('');

  const courseId = widget?.config?.courseId as string | undefined;
  const activeVideoId = widget?.config?.activeVideoId as string | undefined;

  const { data: courses } = useQuery({
    queryKey: ['widget_courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('learning_courses')
        .select('id, title, description, category, level, instructor, thumbnail_url')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Course[];
    },
    enabled: !courseId,
  });

  const { data: videos } = useQuery({
    queryKey: ['widget_videos', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('learning_videos')
        .select('*')
        .eq('course_id', courseId!)
        .order('order_index', { ascending: true });
      if (error) throw error;
      return data as Video[];
    },
    enabled: !!courseId,
  });

  const activeVideo = videos?.find(v => v.id === activeVideoId) || videos?.[0];

  // Auto-select first video when videos load
  useEffect(() => {
    if (videos?.length && !activeVideoId) {
      updateWidget(widgetId, { config: { ...widget?.config, activeVideoId: videos[0].id } });
    }
  }, [videos]);

  const selectCourse = (id: string) => {
    updateWidget(widgetId, { config: { ...widget?.config, courseId: id, activeVideoId: undefined } });
  };

  const selectVideo = (id: string) => {
    updateWidget(widgetId, { config: { ...widget?.config, activeVideoId: id } });
  };

  const goBack = () => {
    updateWidget(widgetId, { config: {} });
  };

  // Course browser view
  if (!courseId) {
    const filtered = courses?.filter(c =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.category.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-accent shrink-0" />
          <span className="text-sm font-bold">Kurslar</span>
        </div>
        <div className="px-3 py-2">
          <div className="relative">
            <MagnifyingGlass className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Qidirish..."
              className="w-full h-8 pl-7 pr-2 text-xs border border-border rounded bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
        </div>
        <ScrollArea className="flex-1 min-h-0">
          <div className="px-3 pb-3 space-y-2">
            {filtered?.map(course => (
              <button
                key={course.id}
                onClick={() => selectCourse(course.id)}
                className="w-full text-left border border-border rounded-lg overflow-hidden hover:border-accent/50 transition-colors group"
              >
                {course.thumbnail_url ? (
                  <img src={course.thumbnail_url} alt="" className="w-full aspect-video object-cover" />
                ) : (
                  <div className="w-full aspect-video bg-secondary flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <div className="p-2">
                  <p className="text-xs font-bold line-clamp-2 group-hover:text-accent transition-colors">{course.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">{course.category}</span>
                    {course.instructor && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                        <User className="h-2.5 w-2.5" />
                        {course.instructor}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
            {filtered?.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6">Kurs topilmadi</p>
            )}
          </div>
        </ScrollArea>
      </div>
    );
  }

  // Course player view
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-2 border-b border-border flex items-center gap-2 shrink-0">
        <button onClick={goBack} className="p-1 hover:bg-secondary rounded transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <span className="text-xs font-bold truncate flex-1">
          {courses?.find(c => c.id === courseId)?.title || 'Kurs'}
        </span>
      </div>

      {/* Video player */}
      {activeVideo && (
        <div className="aspect-video w-full shrink-0 bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${activeVideo.youtube_video_id}`}
            title={activeVideo.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
          />
        </div>
      )}

      {/* Video title */}
      {activeVideo && (
        <div className="px-3 py-2 border-b border-border shrink-0">
          <p className="text-xs font-bold line-clamp-2">{activeVideo.title}</p>
        </div>
      )}

      {/* Playlist */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="divide-y divide-border">
          {videos?.map((video, i) => (
            <button
              key={video.id}
              onClick={() => selectVideo(video.id)}
              className={cn(
                "w-full text-left p-2.5 flex items-start gap-2 transition-colors hover:bg-secondary",
                activeVideo?.id === video.id && "bg-accent/10"
              )}
            >
              <span className={cn(
                "w-5 h-5 flex items-center justify-center text-[10px] font-bold shrink-0 rounded",
                activeVideo?.id === video.id
                  ? "bg-accent text-accent-foreground"
                  : "bg-secondary text-muted-foreground"
              )}>
                {activeVideo?.id === video.id ? <Play className="h-2.5 w-2.5" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn(
                  "text-xs font-semibold truncate",
                  activeVideo?.id === video.id && "text-accent"
                )}>
                  {video.title}
                </p>
                {video.duration && (
                  <p className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                    <Clock className="h-2.5 w-2.5" />
                    {video.duration}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
