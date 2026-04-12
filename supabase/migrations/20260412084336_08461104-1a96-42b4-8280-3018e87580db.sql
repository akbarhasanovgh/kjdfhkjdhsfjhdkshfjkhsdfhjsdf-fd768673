
-- Vocab sets (pre-built word lists)
CREATE TABLE public.vocab_sets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  exam_type TEXT NOT NULL DEFAULT 'SAT',
  category TEXT NOT NULL DEFAULT 'General',
  description TEXT,
  word_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.vocab_sets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active vocab sets" ON public.vocab_sets FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage vocab sets" ON public.vocab_sets FOR ALL USING (is_admin());

-- Vocab words (words in pre-built sets)
CREATE TABLE public.vocab_words (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  set_id UUID NOT NULL REFERENCES public.vocab_sets(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  definition TEXT NOT NULL,
  uzbek_translation TEXT,
  example_sentence TEXT,
  part_of_speech TEXT,
  pronunciation TEXT,
  difficulty TEXT NOT NULL DEFAULT 'medium',
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.vocab_words ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view vocab words" ON public.vocab_words FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.vocab_sets WHERE id = vocab_words.set_id AND is_active = true)
);
CREATE POLICY "Admins can manage vocab words" ON public.vocab_words FOR ALL USING (is_admin());

-- User saved words (from tests or manual)
CREATE TABLE public.user_vocab_words (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  word TEXT NOT NULL,
  definition TEXT,
  uzbek_translation TEXT,
  example_sentence TEXT,
  part_of_speech TEXT,
  pronunciation TEXT,
  audio_url TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  source_context TEXT,
  exam_type TEXT,
  difficulty TEXT DEFAULT 'medium',
  is_learned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_vocab_words ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vocab words" ON public.user_vocab_words FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own vocab words" ON public.user_vocab_words FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own vocab words" ON public.user_vocab_words FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own vocab words" ON public.user_vocab_words FOR DELETE USING (auth.uid() = user_id);

-- SRS progress tracking
CREATE TABLE public.user_vocab_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  user_vocab_word_id UUID REFERENCES public.user_vocab_words(id) ON DELETE CASCADE,
  vocab_word_id UUID REFERENCES public.vocab_words(id) ON DELETE CASCADE,
  ease_factor NUMERIC NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  next_review_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  times_reviewed INTEGER NOT NULL DEFAULT 0,
  times_correct INTEGER NOT NULL DEFAULT 0,
  last_reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_vocab_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vocab progress" ON public.user_vocab_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own vocab progress" ON public.user_vocab_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own vocab progress" ON public.user_vocab_progress FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own vocab progress" ON public.user_vocab_progress FOR DELETE USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_vocab_words_set_id ON public.vocab_words(set_id);
CREATE INDEX idx_user_vocab_words_user_id ON public.user_vocab_words(user_id);
CREATE INDEX idx_user_vocab_progress_user_id ON public.user_vocab_progress(user_id);
CREATE INDEX idx_user_vocab_progress_next_review ON public.user_vocab_progress(user_id, next_review_at);

-- Triggers for updated_at
CREATE TRIGGER update_vocab_sets_updated_at BEFORE UPDATE ON public.vocab_sets FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER update_user_vocab_words_updated_at BEFORE UPDATE ON public.user_vocab_words FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER update_user_vocab_progress_updated_at BEFORE UPDATE ON public.user_vocab_progress FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
