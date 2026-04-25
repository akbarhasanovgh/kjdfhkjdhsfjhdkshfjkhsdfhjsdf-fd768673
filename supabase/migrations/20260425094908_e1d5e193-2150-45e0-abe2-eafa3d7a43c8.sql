-- 1) vocab_folders: user-owned folders for grouping saved words.
CREATE TABLE IF NOT EXISTS public.vocab_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  color text NOT NULL DEFAULT 'emerald',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vocab_folders_name_not_empty CHECK (length(btrim(name)) > 0),
  CONSTRAINT vocab_folders_unique_name_per_user UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_vocab_folders_user_order
  ON public.vocab_folders (user_id, order_index, created_at);

ALTER TABLE public.vocab_folders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own folders"
  ON public.vocab_folders FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own folders"
  ON public.vocab_folders FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own folders"
  ON public.vocab_folders FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own folders"
  ON public.vocab_folders FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER vocab_folders_set_updated_at
  BEFORE UPDATE ON public.vocab_folders
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2) user_vocab_folder_words: link table between folders and the user's saved words.
CREATE TABLE IF NOT EXISTS public.user_vocab_folder_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  folder_id uuid NOT NULL REFERENCES public.vocab_folders(id) ON DELETE CASCADE,
  user_vocab_word_id uuid NOT NULL REFERENCES public.user_vocab_words(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_vocab_folder_words_unique UNIQUE (folder_id, user_vocab_word_id)
);

CREATE INDEX IF NOT EXISTS idx_uvfw_user ON public.user_vocab_folder_words (user_id);
CREATE INDEX IF NOT EXISTS idx_uvfw_folder ON public.user_vocab_folder_words (folder_id);
CREATE INDEX IF NOT EXISTS idx_uvfw_word ON public.user_vocab_folder_words (user_vocab_word_id);

ALTER TABLE public.user_vocab_folder_words ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own folder words"
  ON public.user_vocab_folder_words FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add own folder words"
  ON public.user_vocab_folder_words FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.vocab_folders f
      WHERE f.id = folder_id AND f.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.user_vocab_words w
      WHERE w.id = user_vocab_word_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can remove own folder words"
  ON public.user_vocab_folder_words FOR DELETE TO authenticated
  USING (auth.uid() = user_id);