-- Create majors/fields of study table
CREATE TABLE public.majors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- University rankings by major
CREATE TABLE public.university_major_rankings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  university_id UUID REFERENCES public.universities(id) ON DELETE CASCADE,
  major_id UUID REFERENCES public.majors(id) ON DELETE CASCADE,
  ranking INTEGER,
  score NUMERIC(3,1),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(university_id, major_id)
);

-- Scholarships table
CREATE TABLE public.scholarships (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  description TEXT,
  amount_usd INTEGER,
  amount_text TEXT,
  deadline DATE,
  eligibility TEXT[],
  countries TEXT[],
  majors TEXT[],
  link TEXT,
  is_recurring BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Internships table
CREATE TABLE public.internships (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  is_remote BOOLEAN DEFAULT false,
  duration TEXT,
  deadline DATE,
  requirements TEXT[],
  majors TEXT[],
  link TEXT,
  is_paid BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Extracurricular categories
CREATE TABLE public.extracurricular_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Extracurricular activities ideas
CREATE TABLE public.extracurricular_ideas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID REFERENCES public.extracurricular_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  impact_level TEXT CHECK (impact_level IN ('low', 'medium', 'high')),
  time_commitment TEXT,
  resources TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Courses table
CREATE TABLE public.courses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  provider TEXT NOT NULL,
  description TEXT,
  majors TEXT[],
  level TEXT CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  duration TEXT,
  is_free BOOLEAN DEFAULT false,
  link TEXT,
  rating NUMERIC(2,1),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User notebooks
CREATE TABLE public.notebooks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'Untitled',
  content TEXT,
  folder TEXT DEFAULT 'General',
  is_pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User saved scholarships
CREATE TABLE public.saved_scholarships (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scholarship_id UUID REFERENCES public.scholarships(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, scholarship_id)
);

-- User saved internships
CREATE TABLE public.saved_internships (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  internship_id UUID REFERENCES public.internships(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, internship_id)
);

-- Enable RLS on all tables
ALTER TABLE public.majors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.university_major_rankings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extracurricular_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extracurricular_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notebooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_internships ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "Anyone can view majors" ON public.majors FOR SELECT USING (true);
CREATE POLICY "Anyone can view university rankings" ON public.university_major_rankings FOR SELECT USING (true);
CREATE POLICY "Anyone can view scholarships" ON public.scholarships FOR SELECT USING (true);
CREATE POLICY "Anyone can view internships" ON public.internships FOR SELECT USING (true);
CREATE POLICY "Anyone can view extracurricular categories" ON public.extracurricular_categories FOR SELECT USING (true);
CREATE POLICY "Anyone can view extracurricular ideas" ON public.extracurricular_ideas FOR SELECT USING (true);
CREATE POLICY "Anyone can view courses" ON public.courses FOR SELECT USING (true);

-- User-specific policies for notebooks
CREATE POLICY "Users can view their notebooks" ON public.notebooks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create notebooks" ON public.notebooks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their notebooks" ON public.notebooks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their notebooks" ON public.notebooks FOR DELETE USING (auth.uid() = user_id);

-- User saved items policies
CREATE POLICY "Users can view saved scholarships" ON public.saved_scholarships FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save scholarships" ON public.saved_scholarships FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unsave scholarships" ON public.saved_scholarships FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view saved internships" ON public.saved_internships FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save internships" ON public.saved_internships FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unsave internships" ON public.saved_internships FOR DELETE USING (auth.uid() = user_id);

-- Add trigger for notebook updated_at
CREATE TRIGGER update_notebooks_updated_at
  BEFORE UPDATE ON public.notebooks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();