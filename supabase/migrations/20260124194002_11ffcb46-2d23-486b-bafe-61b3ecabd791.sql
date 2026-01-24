-- Create table for learning courses (embedded YouTube playlists)
CREATE TABLE public.learning_courses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  category TEXT NOT NULL DEFAULT 'General',
  level TEXT CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  instructor TEXT,
  total_duration TEXT,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for course videos (playlist items)
CREATE TABLE public.learning_videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.learning_courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  youtube_video_id TEXT NOT NULL,
  duration TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table to track user's video progress
CREATE TABLE public.learning_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  course_id UUID NOT NULL REFERENCES public.learning_courses(id) ON DELETE CASCADE,
  video_id UUID NOT NULL REFERENCES public.learning_videos(id) ON DELETE CASCADE,
  watched_seconds INTEGER DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  last_watched_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, video_id)
);

-- Create table for course notes (tied to specific videos)
CREATE TABLE public.learning_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  course_id UUID NOT NULL REFERENCES public.learning_courses(id) ON DELETE CASCADE,
  video_id UUID REFERENCES public.learning_videos(id) ON DELETE SET NULL,
  content TEXT NOT NULL DEFAULT '',
  timestamp_seconds INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.learning_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_notes ENABLE ROW LEVEL SECURITY;

-- Policies for learning_courses (public read, admin write)
CREATE POLICY "Anyone can view learning courses" ON public.learning_courses FOR SELECT USING (true);
CREATE POLICY "Admins can insert learning courses" ON public.learning_courses FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "Admins can update learning courses" ON public.learning_courses FOR UPDATE USING (is_admin());
CREATE POLICY "Admins can delete learning courses" ON public.learning_courses FOR DELETE USING (is_admin());

-- Policies for learning_videos (public read, admin write)
CREATE POLICY "Anyone can view learning videos" ON public.learning_videos FOR SELECT USING (true);
CREATE POLICY "Admins can insert learning videos" ON public.learning_videos FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "Admins can update learning videos" ON public.learning_videos FOR UPDATE USING (is_admin());
CREATE POLICY "Admins can delete learning videos" ON public.learning_videos FOR DELETE USING (is_admin());

-- Policies for learning_progress (user-specific)
CREATE POLICY "Users can view their own progress" ON public.learning_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own progress" ON public.learning_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own progress" ON public.learning_progress FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own progress" ON public.learning_progress FOR DELETE USING (auth.uid() = user_id);

-- Policies for learning_notes (user-specific)
CREATE POLICY "Users can view their own notes" ON public.learning_notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own notes" ON public.learning_notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own notes" ON public.learning_notes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own notes" ON public.learning_notes FOR DELETE USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_learning_videos_course_id ON public.learning_videos(course_id);
CREATE INDEX idx_learning_progress_user_id ON public.learning_progress(user_id);
CREATE INDEX idx_learning_notes_user_id ON public.learning_notes(user_id);
CREATE INDEX idx_learning_notes_video_id ON public.learning_notes(video_id);

-- Trigger for updated_at
CREATE TRIGGER update_learning_courses_updated_at BEFORE UPDATE ON public.learning_courses FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER update_learning_notes_updated_at BEFORE UPDATE ON public.learning_notes FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();