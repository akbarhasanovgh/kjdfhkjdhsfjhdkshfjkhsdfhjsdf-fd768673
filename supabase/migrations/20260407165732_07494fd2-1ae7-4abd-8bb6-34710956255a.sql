
-- Prep categories (exam types and their sections/topics)
CREATE TABLE public.prep_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  exam_type TEXT NOT NULL, -- 'ielts', 'sat', 'dtm', 'ap'
  parent_id UUID REFERENCES public.prep_categories(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Prep lessons (individual learning units)
CREATE TABLE public.prep_lessons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.prep_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'mixed', -- 'video', 'text', 'mixed'
  content_text TEXT, -- markdown content
  video_url TEXT, -- youtube or other video URL
  video_id TEXT, -- youtube video ID for embedding
  order_index INTEGER NOT NULL DEFAULT 0,
  difficulty TEXT DEFAULT 'beginner', -- 'beginner', 'intermediate', 'advanced'
  duration_minutes INTEGER,
  is_free BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User progress tracking
CREATE TABLE public.prep_user_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  lesson_id UUID NOT NULL REFERENCES public.prep_lessons(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  score INTEGER,
  time_spent_seconds INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

-- Indexes
CREATE INDEX idx_prep_categories_exam_type ON public.prep_categories(exam_type);
CREATE INDEX idx_prep_categories_parent ON public.prep_categories(parent_id);
CREATE INDEX idx_prep_lessons_category ON public.prep_lessons(category_id);
CREATE INDEX idx_prep_user_progress_user ON public.prep_user_progress(user_id);

-- Enable RLS
ALTER TABLE public.prep_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prep_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prep_user_progress ENABLE ROW LEVEL SECURITY;

-- Categories: anyone can view, admins can manage
CREATE POLICY "Anyone can view active prep categories"
  ON public.prep_categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage prep categories"
  ON public.prep_categories FOR ALL
  USING (is_admin());

-- Lessons: anyone can view active, admins can manage
CREATE POLICY "Anyone can view active prep lessons"
  ON public.prep_lessons FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage prep lessons"
  ON public.prep_lessons FOR ALL
  USING (is_admin());

-- User progress: users manage their own
CREATE POLICY "Users can view own prep progress"
  ON public.prep_user_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own prep progress"
  ON public.prep_user_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own prep progress"
  ON public.prep_user_progress FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own prep progress"
  ON public.prep_user_progress FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all prep progress"
  ON public.prep_user_progress FOR SELECT
  USING (is_admin());

-- Updated_at triggers
CREATE TRIGGER update_prep_categories_updated_at
  BEFORE UPDATE ON public.prep_categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_prep_lessons_updated_at
  BEFORE UPDATE ON public.prep_lessons
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_prep_user_progress_updated_at
  BEFORE UPDATE ON public.prep_user_progress
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
