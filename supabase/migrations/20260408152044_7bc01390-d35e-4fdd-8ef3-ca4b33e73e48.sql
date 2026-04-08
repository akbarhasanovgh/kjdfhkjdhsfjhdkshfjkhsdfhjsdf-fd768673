
-- Main practice test table
CREATE TABLE public.ielts_practice_tests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_number INTEGER NOT NULL,
  test_type TEXT NOT NULL DEFAULT 'academic' CHECK (test_type IN ('academic', 'general')),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'generating' CHECK (status IN ('generating', 'ready', 'failed')),
  difficulty_level TEXT DEFAULT 'medium' CHECK (difficulty_level IN ('easy', 'medium', 'hard')),
  target_band NUMERIC(2,1) DEFAULT 6.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Reading passages (3 per test)
CREATE TABLE public.ielts_reading_passages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.ielts_practice_tests(id) ON DELETE CASCADE,
  passage_number INTEGER NOT NULL CHECK (passage_number BETWEEN 1 AND 3),
  title TEXT NOT NULL,
  passage_text TEXT NOT NULL,
  topic_category TEXT,
  word_count INTEGER DEFAULT 0,
  source_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(test_id, passage_number)
);

-- Reading questions (13-14 per passage, 40 total)
CREATE TABLE public.ielts_reading_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  passage_id UUID NOT NULL REFERENCES public.ielts_reading_passages(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN (
    'true_false_not_given', 'yes_no_not_given', 'multiple_choice', 
    'matching_headings', 'matching_information', 'matching_features',
    'sentence_completion', 'summary_completion', 'note_completion',
    'table_completion', 'flow_chart_completion', 'diagram_labelling',
    'short_answer'
  )),
  question_text TEXT NOT NULL,
  options JSONB, -- for MCQ and matching types
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  group_instruction TEXT, -- shared instruction for question groups
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Writing tasks (2 per test)
CREATE TABLE public.ielts_writing_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.ielts_practice_tests(id) ON DELETE CASCADE,
  task_number INTEGER NOT NULL CHECK (task_number IN (1, 2)),
  task_type TEXT NOT NULL, -- 'graph', 'chart', 'table', 'diagram', 'map', 'process', 'essay'
  prompt TEXT NOT NULL,
  image_description TEXT, -- for Task 1 data description
  image_data JSONB, -- chart/graph data for rendering
  sample_answer TEXT,
  sample_band_score NUMERIC(2,1),
  word_limit INTEGER DEFAULT 250,
  time_limit_minutes INTEGER DEFAULT 40,
  scoring_criteria JSONB, -- band descriptors for this task
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(test_id, task_number)
);

-- Listening sections (4 per test)
CREATE TABLE public.ielts_listening_sections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.ielts_practice_tests(id) ON DELETE CASCADE,
  section_number INTEGER NOT NULL CHECK (section_number BETWEEN 1 AND 4),
  title TEXT NOT NULL,
  context_description TEXT, -- describes the audio scenario
  transcript TEXT NOT NULL,
  audio_url TEXT, -- ElevenLabs generated audio URL
  duration_seconds INTEGER,
  speaker_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(test_id, section_number)
);

-- Listening questions (10 per section, 40 total)
CREATE TABLE public.ielts_listening_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  section_id UUID NOT NULL REFERENCES public.ielts_listening_sections(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN (
    'multiple_choice', 'matching', 'plan_map_diagram',
    'form_completion', 'note_completion', 'table_completion',
    'flow_chart_completion', 'summary_completion', 'sentence_completion',
    'short_answer'
  )),
  question_text TEXT NOT NULL,
  options JSONB,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  group_instruction TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Speaking parts (3 per test)
CREATE TABLE public.ielts_speaking_parts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.ielts_practice_tests(id) ON DELETE CASCADE,
  part_number INTEGER NOT NULL CHECK (part_number BETWEEN 1 AND 3),
  topic TEXT NOT NULL,
  questions JSONB NOT NULL, -- array of questions
  cue_card TEXT, -- for Part 2
  follow_up_questions JSONB, -- for Part 3
  time_limit_minutes INTEGER,
  preparation_time_seconds INTEGER, -- for Part 2 (1 minute)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(test_id, part_number)
);

-- User test attempts
CREATE TABLE public.ielts_test_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  test_id UUID NOT NULL REFERENCES public.ielts_practice_tests(id) ON DELETE CASCADE,
  section TEXT NOT NULL CHECK (section IN ('reading', 'writing', 'listening', 'speaking', 'full')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  answers JSONB,
  reading_score NUMERIC(2,1),
  writing_score NUMERIC(2,1),
  listening_score NUMERIC(2,1),
  speaking_score NUMERIC(2,1),
  overall_score NUMERIC(2,1),
  time_taken_seconds INTEGER,
  feedback JSONB,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_ielts_tests_status ON public.ielts_practice_tests(status);
CREATE INDEX idx_ielts_reading_passages_test ON public.ielts_reading_passages(test_id);
CREATE INDEX idx_ielts_reading_questions_passage ON public.ielts_reading_questions(passage_id);
CREATE INDEX idx_ielts_writing_tasks_test ON public.ielts_writing_tasks(test_id);
CREATE INDEX idx_ielts_listening_sections_test ON public.ielts_listening_sections(test_id);
CREATE INDEX idx_ielts_listening_questions_section ON public.ielts_listening_questions(section_id);
CREATE INDEX idx_ielts_speaking_parts_test ON public.ielts_speaking_parts(test_id);
CREATE INDEX idx_ielts_test_attempts_user ON public.ielts_test_attempts(user_id);
CREATE INDEX idx_ielts_test_attempts_test ON public.ielts_test_attempts(test_id);

-- RLS
ALTER TABLE public.ielts_practice_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_reading_passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_reading_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_writing_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_listening_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_listening_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_speaking_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ielts_test_attempts ENABLE ROW LEVEL SECURITY;

-- Everyone can read ready tests
CREATE POLICY "Anyone can view ready tests" ON public.ielts_practice_tests FOR SELECT USING (status = 'ready');
CREATE POLICY "Anyone can view reading passages" ON public.ielts_reading_passages FOR SELECT USING (true);
CREATE POLICY "Anyone can view reading questions" ON public.ielts_reading_questions FOR SELECT USING (true);
CREATE POLICY "Anyone can view writing tasks" ON public.ielts_writing_tasks FOR SELECT USING (true);
CREATE POLICY "Anyone can view listening sections" ON public.ielts_listening_sections FOR SELECT USING (true);
CREATE POLICY "Anyone can view listening questions" ON public.ielts_listening_questions FOR SELECT USING (true);
CREATE POLICY "Anyone can view speaking parts" ON public.ielts_speaking_parts FOR SELECT USING (true);

-- Admins can manage tests
CREATE POLICY "Admins can manage tests" ON public.ielts_practice_tests FOR ALL USING (public.is_admin());
CREATE POLICY "Admins can manage reading passages" ON public.ielts_reading_passages FOR ALL USING (public.is_admin());
CREATE POLICY "Admins can manage reading questions" ON public.ielts_reading_questions FOR ALL USING (public.is_admin());
CREATE POLICY "Admins can manage writing tasks" ON public.ielts_writing_tasks FOR ALL USING (public.is_admin());
CREATE POLICY "Admins can manage listening sections" ON public.ielts_listening_sections FOR ALL USING (public.is_admin());
CREATE POLICY "Admins can manage listening questions" ON public.ielts_listening_questions FOR ALL USING (public.is_admin());
CREATE POLICY "Admins can manage speaking parts" ON public.ielts_speaking_parts FOR ALL USING (public.is_admin());

-- User attempts
CREATE POLICY "Users can view own attempts" ON public.ielts_test_attempts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own attempts" ON public.ielts_test_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own attempts" ON public.ielts_test_attempts FOR UPDATE USING (auth.uid() = user_id);

-- Updated at trigger
CREATE TRIGGER update_ielts_tests_updated_at BEFORE UPDATE ON public.ielts_practice_tests
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
