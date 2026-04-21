
-- ============ PORTFOLIOS ============
CREATE TABLE public.portfolios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  display_name text NOT NULL DEFAULT '',
  headline text DEFAULT '',
  bio text DEFAULT '',
  location text DEFAULT '',
  avatar_url text,
  cover_image_url text,
  theme_color text DEFAULT 'indigo',
  target_universities text[] DEFAULT '{}',
  intended_major text DEFAULT '',
  graduation_year integer,
  sat_score integer,
  ielts_score numeric,
  toefl_score integer,
  email_public text,
  linkedin_url text,
  github_url text,
  telegram_url text,
  website_url text,
  is_published boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_portfolios_username ON public.portfolios(username);
CREATE INDEX idx_portfolios_published ON public.portfolios(is_published) WHERE is_published = true;

ALTER TABLE public.portfolios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published portfolios are viewable by everyone"
  ON public.portfolios FOR SELECT
  USING (is_published = true OR auth.uid() = user_id);

CREATE POLICY "Users can insert own portfolio"
  ON public.portfolios FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own portfolio"
  ON public.portfolios FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own portfolio"
  ON public.portfolios FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER portfolios_updated_at
  BEFORE UPDATE ON public.portfolios
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============ PROJECTS ============
CREATE TABLE public.portfolio_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id uuid NOT NULL REFERENCES public.portfolios(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  role text DEFAULT '',
  impact_metrics text DEFAULT '',
  image_url text,
  project_url text,
  github_url text,
  tags text[] DEFAULT '{}',
  start_date date,
  end_date date,
  is_ongoing boolean DEFAULT false,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_portfolio ON public.portfolio_projects(portfolio_id, order_index);

ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Projects of published portfolios are viewable"
  ON public.portfolio_projects FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND (p.is_published = true OR p.user_id = auth.uid()))
  );

CREATE POLICY "Users can manage own projects"
  ON public.portfolio_projects FOR ALL
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));

CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON public.portfolio_projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============ ACHIEVEMENTS ============
CREATE TABLE public.portfolio_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id uuid NOT NULL REFERENCES public.portfolios(id) ON DELETE CASCADE,
  title text NOT NULL,
  organization text DEFAULT '',
  date_received date,
  description text DEFAULT '',
  certificate_url text,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_achievements_portfolio ON public.portfolio_achievements(portfolio_id, order_index);

ALTER TABLE public.portfolio_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Achievements of published portfolios are viewable"
  ON public.portfolio_achievements FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND (p.is_published = true OR p.user_id = auth.uid()))
  );

CREATE POLICY "Users can manage own achievements"
  ON public.portfolio_achievements FOR ALL
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));

-- ============ EDUCATION ============
CREATE TABLE public.portfolio_education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id uuid NOT NULL REFERENCES public.portfolios(id) ON DELETE CASCADE,
  school_name text NOT NULL,
  degree text DEFAULT '',
  field text DEFAULT '',
  start_year integer,
  end_year integer,
  is_current boolean DEFAULT false,
  gpa text DEFAULT '',
  achievements text DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_education_portfolio ON public.portfolio_education(portfolio_id, order_index);

ALTER TABLE public.portfolio_education ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Education of published portfolios are viewable"
  ON public.portfolio_education FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND (p.is_published = true OR p.user_id = auth.uid()))
  );

CREATE POLICY "Users can manage own education"
  ON public.portfolio_education FOR ALL
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));

-- ============ SKILLS ============
CREATE TABLE public.portfolio_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id uuid NOT NULL REFERENCES public.portfolios(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'technical' CHECK (category IN ('technical','language','soft','certificate')),
  proficiency text DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_skills_portfolio ON public.portfolio_skills(portfolio_id, order_index);

ALTER TABLE public.portfolio_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Skills of published portfolios are viewable"
  ON public.portfolio_skills FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND (p.is_published = true OR p.user_id = auth.uid()))
  );

CREATE POLICY "Users can manage own skills"
  ON public.portfolio_skills FOR ALL
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));

-- ============ STORAGE BUCKET ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-media', 'portfolio-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Portfolio media is publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio-media');

CREATE POLICY "Users can upload to own portfolio folder"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'portfolio-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update own portfolio media"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'portfolio-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own portfolio media"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'portfolio-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============ INCREMENT VIEW COUNT RPC ============
CREATE OR REPLACE FUNCTION public.increment_portfolio_view(portfolio_username text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.portfolios
  SET view_count = view_count + 1
  WHERE username = lower(portfolio_username) AND is_published = true;
END;
$$;
