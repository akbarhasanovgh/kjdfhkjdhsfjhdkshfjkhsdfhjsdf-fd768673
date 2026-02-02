-- Create saved_roadmaps table
CREATE TABLE public.saved_roadmaps (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    university_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.saved_roadmaps ENABLE ROW LEVEL SECURITY;

-- Users can view their own roadmaps
CREATE POLICY "Users can view their own roadmaps"
ON public.saved_roadmaps
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own roadmaps
CREATE POLICY "Users can create their own roadmaps"
ON public.saved_roadmaps
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own roadmaps
CREATE POLICY "Users can delete their own roadmaps"
ON public.saved_roadmaps
FOR DELETE
USING (auth.uid() = user_id);