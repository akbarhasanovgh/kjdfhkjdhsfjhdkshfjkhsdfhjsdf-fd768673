
-- Create avatar_options table
CREATE TABLE public.avatar_options (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'default',
  is_active BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.avatar_options ENABLE ROW LEVEL SECURITY;

-- Anyone can view active avatar options
CREATE POLICY "Anyone can view active avatars" ON public.avatar_options
  FOR SELECT USING (is_active = true);

-- Admins can manage avatar options
CREATE POLICY "Admins can manage avatars" ON public.avatar_options
  FOR ALL USING (is_admin());

-- Create avatars storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);

-- Storage RLS: anyone can read
CREATE POLICY "Anyone can view avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

-- Storage RLS: admins can upload
CREATE POLICY "Admins can upload avatars" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND (SELECT is_admin()));

-- Storage RLS: admins can delete
CREATE POLICY "Admins can delete avatars" ON storage.objects
  FOR DELETE USING (bucket_id = 'avatars' AND (SELECT is_admin()));
