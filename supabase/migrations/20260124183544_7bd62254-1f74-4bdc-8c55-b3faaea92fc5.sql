-- Create enum for app roles
CREATE TYPE public.app_role AS ENUM ('user', 'admin');

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  role app_role NOT NULL DEFAULT 'user',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check if user has a role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Users can view their own role" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can insert roles" ON public.user_roles
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update roles" ON public.user_roles
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "Admins can delete roles" ON public.user_roles
  FOR DELETE USING (public.is_admin());

-- Create videos table
CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  embed_url text NOT NULL,
  thumbnail_url text,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  category text,
  tags text[] DEFAULT '{}',
  duration text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active videos" ON public.videos FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Admins can insert videos" ON public.videos FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update videos" ON public.videos FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete videos" ON public.videos FOR DELETE USING (public.is_admin());

-- Create notifications table
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  template_type text CHECK (template_type IN ('reminder', 'announcement', 'deadline', 'welcome', 'custom')),
  target_audience text CHECK (target_audience IN ('all', 'users', 'admins')),
  is_active boolean DEFAULT true,
  schedule_at timestamp with time zone,
  sent_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view notifications" ON public.notifications FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can insert notifications" ON public.notifications FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update notifications" ON public.notifications FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete notifications" ON public.notifications FOR DELETE USING (public.is_admin());

-- Add admin policies to existing tables
-- Universities
CREATE POLICY "Admins can insert universities" ON public.universities FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update universities" ON public.universities FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete universities" ON public.universities FOR DELETE USING (public.is_admin());

-- Courses
CREATE POLICY "Admins can insert courses" ON public.courses FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update courses" ON public.courses FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete courses" ON public.courses FOR DELETE USING (public.is_admin());

-- Blog posts
CREATE POLICY "Admins can insert blog posts" ON public.blog_posts FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update blog posts" ON public.blog_posts FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete blog posts" ON public.blog_posts FOR DELETE USING (public.is_admin());

-- Podcasts
CREATE POLICY "Admins can insert podcasts" ON public.podcasts FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update podcasts" ON public.podcasts FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete podcasts" ON public.podcasts FOR DELETE USING (public.is_admin());

-- Books
CREATE POLICY "Admins can insert books" ON public.books FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update books" ON public.books FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete books" ON public.books FOR DELETE USING (public.is_admin());

-- Badges
CREATE POLICY "Admins can insert badges" ON public.badges FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update badges" ON public.badges FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete badges" ON public.badges FOR DELETE USING (public.is_admin());

-- Extracurricular categories
CREATE POLICY "Admins can insert extracurricular categories" ON public.extracurricular_categories FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update extracurricular categories" ON public.extracurricular_categories FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete extracurricular categories" ON public.extracurricular_categories FOR DELETE USING (public.is_admin());

-- Extracurricular ideas
CREATE POLICY "Admins can insert extracurricular ideas" ON public.extracurricular_ideas FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update extracurricular ideas" ON public.extracurricular_ideas FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete extracurricular ideas" ON public.extracurricular_ideas FOR DELETE USING (public.is_admin());

-- Majors
CREATE POLICY "Admins can insert majors" ON public.majors FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update majors" ON public.majors FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete majors" ON public.majors FOR DELETE USING (public.is_admin());

-- Scholarships
CREATE POLICY "Admins can insert scholarships" ON public.scholarships FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update scholarships" ON public.scholarships FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete scholarships" ON public.scholarships FOR DELETE USING (public.is_admin());

-- Internships
CREATE POLICY "Admins can insert internships" ON public.internships FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update internships" ON public.internships FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admins can delete internships" ON public.internships FOR DELETE USING (public.is_admin());

-- Admin can view all profiles
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.is_admin());

-- Trigger to create user role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();