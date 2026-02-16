
-- Exam passages table with rich metadata
CREATE TABLE public.exam_passages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  exam_type TEXT NOT NULL CHECK (exam_type IN ('ielts_reading', 'ielts_writing', 'sat_reading')),
  title TEXT NOT NULL,
  passage_text TEXT NOT NULL,
  word_count INTEGER NOT NULL,
  topic_category TEXT NOT NULL,
  difficulty_level TEXT NOT NULL,
  estimated_reading_time_minutes NUMERIC(4,1) NOT NULL,
  vocabulary_level TEXT NOT NULL CHECK (vocabulary_level IN ('intermediate', 'upper_intermediate', 'advanced', 'proficiency')),
  reasoning_types TEXT[] NOT NULL DEFAULT '{}',
  ielts_band_target NUMERIC(2,1) CHECK (ielts_band_target IN (5.5, 6.5, 7.5, 8.5)),
  sat_difficulty INTEGER CHECK (sat_difficulty BETWEEN 1 AND 5),
  writing_task_type TEXT CHECK (writing_task_type IN ('task1', 'task2')),
  writing_prompt TEXT,
  writing_sample_answer TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Exam questions linked to passages
CREATE TABLE public.exam_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  passage_id UUID NOT NULL REFERENCES public.exam_passages(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'true_false_not_given', 'matching', 'sentence_completion', 'short_answer')),
  options JSONB NOT NULL DEFAULT '[]',
  correct_answer INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  reasoning_type TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.exam_passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;

-- Everyone can read active passages and their questions
CREATE POLICY "Anyone can read active exam passages"
  ON public.exam_passages FOR SELECT
  USING (is_active = true);

CREATE POLICY "Anyone can read exam questions"
  ON public.exam_questions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.exam_passages WHERE id = passage_id AND is_active = true));

-- Only admins can manage
CREATE POLICY "Admins can manage exam passages"
  ON public.exam_passages FOR ALL
  USING (public.is_admin());

CREATE POLICY "Admins can manage exam questions"
  ON public.exam_questions FOR ALL
  USING (public.is_admin());

-- Updated_at trigger
CREATE TRIGGER update_exam_passages_updated_at
  BEFORE UPDATE ON public.exam_passages
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Index for filtering
CREATE INDEX idx_exam_passages_type ON public.exam_passages(exam_type);
CREATE INDEX idx_exam_passages_difficulty ON public.exam_passages(difficulty_level);
CREATE INDEX idx_exam_questions_passage ON public.exam_questions(passage_id);
