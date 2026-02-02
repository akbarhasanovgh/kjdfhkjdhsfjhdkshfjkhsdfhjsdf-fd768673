-- Add video size control columns to learning_courses table
ALTER TABLE public.learning_courses 
ADD COLUMN IF NOT EXISTS video_max_height_vh integer DEFAULT 50,
ADD COLUMN IF NOT EXISTS video_max_height_with_tools_vh integer DEFAULT 35;

-- Add comments for clarity
COMMENT ON COLUMN public.learning_courses.video_max_height_vh IS 'Maximum video height in viewport height units (vh) for courses without tools';
COMMENT ON COLUMN public.learning_courses.video_max_height_with_tools_vh IS 'Maximum video height in viewport height units (vh) for courses with AI helper or code compiler';