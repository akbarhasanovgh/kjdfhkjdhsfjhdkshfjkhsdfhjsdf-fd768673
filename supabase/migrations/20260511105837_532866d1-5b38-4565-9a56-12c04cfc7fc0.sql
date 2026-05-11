
-- 1. New table: drawings (BookDrawingPane whiteboard per item)
CREATE TABLE IF NOT EXISTS public.study_drawings (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id text NOT NULL,
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);

ALTER TABLE public.study_drawings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "study_drawings_own_select" ON public.study_drawings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "study_drawings_own_insert" ON public.study_drawings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "study_drawings_own_update" ON public.study_drawings
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "study_drawings_own_delete" ON public.study_drawings
  FOR DELETE USING (auth.uid() = user_id);

-- Size cap (512 KB) to control storage cost
CREATE OR REPLACE FUNCTION public.enforce_study_drawing_size()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.data IS NOT NULL AND octet_length(NEW.data::text) > 524288 THEN
    RAISE EXCEPTION 'Doska hajmi juda katta (max 512KB).' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER study_drawings_size_check
  BEFORE INSERT OR UPDATE ON public.study_drawings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_study_drawing_size();

CREATE TRIGGER study_drawings_updated_at
  BEFORE UPDATE ON public.study_drawings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. New table: user_kv (small key/value for misc per-user state)
CREATE TABLE IF NOT EXISTS public.user_kv (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key text NOT NULL,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

ALTER TABLE public.user_kv ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_kv_own_select" ON public.user_kv
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_kv_own_insert" ON public.user_kv
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_kv_own_update" ON public.user_kv
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_kv_own_delete" ON public.user_kv
  FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.enforce_user_kv_size()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.value IS NOT NULL AND octet_length(NEW.value::text) > 4096 THEN
    RAISE EXCEPTION 'Holat hajmi juda katta (max 4KB).' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER user_kv_size_check
  BEFORE INSERT OR UPDATE ON public.user_kv
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_kv_size();

CREATE TRIGGER user_kv_updated_at
  BEFORE UPDATE ON public.user_kv
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. Bump video_notes content cap (rich HTML overhead)
ALTER TABLE public.video_notes DROP CONSTRAINT IF EXISTS video_notes_content_check;
ALTER TABLE public.video_notes ADD CONSTRAINT video_notes_content_check
  CHECK (char_length(content) <= 20000);
