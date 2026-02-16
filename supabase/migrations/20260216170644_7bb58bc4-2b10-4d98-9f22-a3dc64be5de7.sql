
-- Add domain and skill columns to exam_questions for category-based navigation
ALTER TABLE public.exam_questions ADD COLUMN domain text NOT NULL DEFAULT 'General';
ALTER TABLE public.exam_questions ADD COLUMN skill text NOT NULL DEFAULT 'General';
ALTER TABLE public.exam_questions ADD COLUMN difficulty text NOT NULL DEFAULT 'medium';
ALTER TABLE public.exam_questions ADD COLUMN score_band integer DEFAULT NULL;

-- Add section column to exam_passages for IELTS (Reading/Writing/Listening) vs SAT (English)
ALTER TABLE public.exam_passages ADD COLUMN section text NOT NULL DEFAULT 'Reading';

-- Create index for fast category queries
CREATE INDEX idx_exam_questions_domain_skill ON public.exam_questions(domain, skill);
CREATE INDEX idx_exam_passages_section ON public.exam_passages(exam_type, section);
