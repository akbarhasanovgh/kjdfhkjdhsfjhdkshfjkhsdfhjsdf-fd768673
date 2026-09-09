CREATE TABLE public.docs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Nomsiz hujjat',
  source_type TEXT NOT NULL DEFAULT 'text',
  file_path TEXT,
  page_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.doc_blocks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  doc_id UUID NOT NULL REFERENCES public.docs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  page INTEGER NOT NULL DEFAULT 1,
  position INTEGER NOT NULL DEFAULT 0,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.doc_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  doc_id UUID NOT NULL REFERENCES public.docs(id) ON DELETE CASCADE,
  block_id UUID NOT NULL REFERENCES public.doc_blocks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  kind TEXT NOT NULL,
  content TEXT,
  graph JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_docs_user_updated ON public.docs(user_id, updated_at DESC);
CREATE INDEX idx_doc_blocks_doc ON public.doc_blocks(doc_id, position);
CREATE INDEX idx_doc_notes_block ON public.doc_notes(block_id);
CREATE UNIQUE INDEX idx_doc_notes_block_kind ON public.doc_notes(block_id, kind);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.docs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doc_blocks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doc_notes TO authenticated;
GRANT ALL ON public.docs TO service_role;
GRANT ALL ON public.doc_blocks TO service_role;
GRANT ALL ON public.doc_notes TO service_role;

ALTER TABLE public.docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own docs" ON public.docs FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own doc blocks" ON public.doc_blocks FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own doc notes" ON public.doc_notes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER docs_updated_at BEFORE UPDATE ON public.docs FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();