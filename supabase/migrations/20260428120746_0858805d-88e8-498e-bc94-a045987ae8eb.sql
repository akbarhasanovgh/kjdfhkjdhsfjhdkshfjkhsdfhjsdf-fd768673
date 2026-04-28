-- ai_stories: admin-curated AI-generated stories shared with all users
CREATE TABLE public.ai_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE,
  exam_type text NOT NULL CHECK (exam_type IN ('sat', 'ielts', 'general')),
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  vibe text NOT NULL DEFAULT 'cinematic' CHECK (vibe IN ('cinematic', 'memes', 'casual', 'mystery', 'romance', 'sci_fi')),
  cover_image_url text,
  body text NOT NULL,
  -- Glosses: array of { word, definition_en, translation_uz, ipa, example, audio_url, image_url, vocab_word_id }
  glosses jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Optional GIPHY url admin pastes for "memes" vibe
  meme_gif_url text,
  word_count integer NOT NULL DEFAULT 0,
  reading_time_seconds integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  created_by uuid,
  published_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_stories_published ON public.ai_stories(is_published, published_at DESC) WHERE is_published = true;
CREATE INDEX idx_ai_stories_exam ON public.ai_stories(exam_type, difficulty) WHERE is_published = true;

ALTER TABLE public.ai_stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published stories"
  ON public.ai_stories FOR SELECT
  USING (is_published = true OR is_admin());

CREATE POLICY "Admins manage stories"
  ON public.ai_stories FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- Touch updated_at
CREATE TRIGGER ai_stories_set_updated_at
  BEFORE UPDATE ON public.ai_stories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ai_story_views: per-user reading progress (light-weight; no FK to auth.users)
CREATE TABLE public.ai_story_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  story_id uuid NOT NULL REFERENCES public.ai_stories(id) ON DELETE CASCADE,
  words_learned text[] NOT NULL DEFAULT '{}',
  scroll_pct integer NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, story_id)
);

CREATE INDEX idx_ai_story_views_user ON public.ai_story_views(user_id, updated_at DESC);

ALTER TABLE public.ai_story_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own story views"
  ON public.ai_story_views FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own story views"
  ON public.ai_story_views FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own story views"
  ON public.ai_story_views FOR UPDATE
  USING (auth.uid() = user_id);

CREATE TRIGGER ai_story_views_set_updated_at
  BEFORE UPDATE ON public.ai_story_views
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Atomic view-count increment (callable by anyone authenticated, no PII risk)
CREATE OR REPLACE FUNCTION public.increment_story_view(target_story_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.ai_stories
  SET view_count = view_count + 1
  WHERE id = target_story_id AND is_published = true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_story_view(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.increment_story_view(uuid) TO authenticated;