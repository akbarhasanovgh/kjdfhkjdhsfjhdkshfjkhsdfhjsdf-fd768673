-- Battle System Tables

-- Battle categories (Art, Biology, Computer Science, etc.)
CREATE TABLE public.battle_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL DEFAULT '📚',
  color TEXT NOT NULL DEFAULT '#3B82F6',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Battle themes (100+ per category)
CREATE TABLE public.battle_themes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.battle_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  grade_level TEXT NOT NULL DEFAULT 'all', -- 'all', '9', '10', '11', '12'
  difficulty TEXT NOT NULL DEFAULT 'medium', -- 'easy', 'medium', 'hard'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(category_id, name)
);

-- Battle questions (50+ per theme)
CREATE TABLE public.battle_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  theme_id UUID NOT NULL REFERENCES public.battle_themes(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of 4 options
  correct_answer INTEGER NOT NULL DEFAULT 0, -- Index of correct option
  explanation TEXT,
  difficulty TEXT NOT NULL DEFAULT 'medium',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Battle sessions (rooms)
CREATE TABLE public.battle_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_code TEXT NOT NULL UNIQUE,
  host_id UUID NOT NULL,
  guest_id UUID,
  category_id UUID NOT NULL REFERENCES public.battle_categories(id),
  theme_id UUID NOT NULL REFERENCES public.battle_themes(id),
  grade_level TEXT NOT NULL DEFAULT '11',
  question_count INTEGER NOT NULL DEFAULT 10, -- 5, 10, or 20
  time_per_question INTEGER NOT NULL DEFAULT 30, -- seconds
  status TEXT NOT NULL DEFAULT 'waiting', -- 'waiting', 'in_progress', 'completed', 'cancelled'
  is_solo BOOLEAN NOT NULL DEFAULT false,
  current_question_index INTEGER NOT NULL DEFAULT 0,
  questions JSONB, -- Stores the question IDs for this session
  started_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Battle participant answers and scores
CREATE TABLE public.battle_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.battle_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{question_id, answer, time_taken, is_correct}]
  score INTEGER NOT NULL DEFAULT 0,
  current_question INTEGER NOT NULL DEFAULT 0,
  is_finished BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(session_id, user_id)
);

-- Enable RLS
ALTER TABLE public.battle_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battle_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battle_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battle_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battle_participants ENABLE ROW LEVEL SECURITY;

-- RLS Policies for battle_categories (public read)
CREATE POLICY "Anyone can view battle categories"
  ON public.battle_categories FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage battle categories"
  ON public.battle_categories FOR ALL
  USING (public.is_admin());

-- RLS Policies for battle_themes (public read)
CREATE POLICY "Anyone can view battle themes"
  ON public.battle_themes FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage battle themes"
  ON public.battle_themes FOR ALL
  USING (public.is_admin());

-- RLS Policies for battle_questions (public read)
CREATE POLICY "Anyone can view battle questions"
  ON public.battle_questions FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage battle questions"
  ON public.battle_questions FOR ALL
  USING (public.is_admin());

-- RLS Policies for battle_sessions
CREATE POLICY "Authenticated users can view battle sessions"
  ON public.battle_sessions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create battle sessions"
  ON public.battle_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Session hosts and guests can update sessions"
  ON public.battle_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = host_id OR auth.uid() = guest_id);

-- RLS Policies for battle_participants
CREATE POLICY "Authenticated users can view participants"
  ON public.battle_participants FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create their own participation"
  ON public.battle_participants FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own participation"
  ON public.battle_participants FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Enable realtime for battle sessions and participants
ALTER PUBLICATION supabase_realtime ADD TABLE public.battle_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.battle_participants;

-- Create indexes for performance
CREATE INDEX idx_battle_themes_category ON public.battle_themes(category_id);
CREATE INDEX idx_battle_themes_grade ON public.battle_themes(grade_level);
CREATE INDEX idx_battle_questions_theme ON public.battle_questions(theme_id);
CREATE INDEX idx_battle_sessions_room_code ON public.battle_sessions(room_code);
CREATE INDEX idx_battle_sessions_status ON public.battle_sessions(status);
CREATE INDEX idx_battle_participants_session ON public.battle_participants(session_id);
CREATE INDEX idx_battle_participants_user ON public.battle_participants(user_id);

-- Generate room code function
CREATE OR REPLACE FUNCTION public.generate_room_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;