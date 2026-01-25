-- Add code compiler flag to learning_courses
ALTER TABLE public.learning_courses 
ADD COLUMN has_code_compiler boolean DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN public.learning_courses.has_code_compiler IS 'Enable code compiler for this course (typically for Computer Science courses)';