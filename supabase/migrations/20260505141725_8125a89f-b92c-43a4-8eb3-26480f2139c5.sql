
CREATE TABLE public.video_notes (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id text NOT NULL,
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 3000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);

ALTER TABLE public.video_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_select" ON public.video_notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_insert" ON public.video_notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_update" ON public.video_notes FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_delete" ON public.video_notes FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER video_notes_updated_at
  BEFORE UPDATE ON public.video_notes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
