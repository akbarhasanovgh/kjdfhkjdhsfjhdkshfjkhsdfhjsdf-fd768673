-- Add telegram_username and visibility setting to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS telegram_username text,
ADD COLUMN IF NOT EXISTS is_visible_in_mates boolean DEFAULT false;

-- Create badges table
CREATE TABLE public.badges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  icon text NOT NULL,
  category text NOT NULL CHECK (category IN ('profile', 'learning')),
  criteria jsonb NOT NULL DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view badges" ON public.badges FOR SELECT USING (true);

-- Create user_badges junction table
CREATE TABLE public.user_badges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  badge_id uuid NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  earned_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all badges" ON public.user_badges FOR SELECT USING (true);
CREATE POLICY "Users can earn badges" ON public.user_badges FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create blog_posts table
CREATE TABLE public.blog_posts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  content text NOT NULL,
  excerpt text,
  category text NOT NULL CHECK (category IN ('university', 'world')),
  tags text[] DEFAULT '{}',
  cover_image text,
  author text NOT NULL DEFAULT 'UniPath Team',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view blog posts" ON public.blog_posts FOR SELECT USING (true);

-- Create podcasts table
CREATE TABLE public.podcasts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text,
  audio_url text NOT NULL,
  cover_image text,
  duration text,
  language text NOT NULL CHECK (language IN ('english', 'russian', 'uzbek', 'french')),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.podcasts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view podcasts" ON public.podcasts FOR SELECT USING (true);

-- Create books table
CREATE TABLE public.books (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  author text NOT NULL,
  description text,
  pdf_url text NOT NULL,
  cover_image text,
  category text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view books" ON public.books FOR SELECT USING (true);

-- Create todos table
CREATE TABLE public.todos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  title text NOT NULL,
  is_completed boolean DEFAULT false,
  due_date date,
  priority text CHECK (priority IN ('low', 'medium', 'high')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their todos" ON public.todos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create todos" ON public.todos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their todos" ON public.todos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their todos" ON public.todos FOR DELETE USING (auth.uid() = user_id);

-- Create habits table
CREATE TABLE public.habits (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL,
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly')),
  color text DEFAULT '#8B5CF6',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their habits" ON public.habits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create habits" ON public.habits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their habits" ON public.habits FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their habits" ON public.habits FOR DELETE USING (auth.uid() = user_id);

-- Create habit_logs table
CREATE TABLE public.habit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  habit_id uuid NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  completed_at date NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE(habit_id, completed_at)
);

ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their habit logs" ON public.habit_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create habit logs" ON public.habit_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete habit logs" ON public.habit_logs FOR DELETE USING (auth.uid() = user_id);

-- Create reading_progress table for books
CREATE TABLE public.reading_progress (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  current_page integer DEFAULT 1,
  total_pages integer,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, book_id)
);

ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their reading progress" ON public.reading_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create reading progress" ON public.reading_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update reading progress" ON public.reading_progress FOR UPDATE USING (auth.uid() = user_id);

-- Insert default badges
INSERT INTO public.badges (name, description, icon, category, criteria) VALUES
('First Note', 'Created your first note', 'FileText', 'learning', '{"type": "notes_count", "value": 1}'),
('Note Taker', 'Created 10 notes', 'BookOpen', 'learning', '{"type": "notes_count", "value": 10}'),
('Course Explorer', 'Started exploring courses', 'GraduationCap', 'learning', '{"type": "courses_viewed", "value": 1}'),
('Profile Complete', 'Completed your profile', 'UserCheck', 'profile', '{"type": "profile_complete", "value": 100}'),
('Goal Setter', 'Set target universities', 'Target', 'profile', '{"type": "has_targets", "value": true}'),
('Test Ready', 'Added test scores', 'Award', 'profile', '{"type": "has_scores", "value": true}');

-- Update RLS for profiles to allow mates viewing (opt-in only)
CREATE POLICY "Users can view mates profiles" ON public.profiles 
FOR SELECT USING (
  auth.uid() = user_id OR is_visible_in_mates = true
);