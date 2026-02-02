-- Add has_ai_helper column to learning_courses table
ALTER TABLE public.learning_courses 
ADD COLUMN has_ai_helper boolean DEFAULT false;