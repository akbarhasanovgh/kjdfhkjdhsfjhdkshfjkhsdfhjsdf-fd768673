ALTER TABLE public.doc_notes
  ADD COLUMN IF NOT EXISTS snippet text;

ALTER TABLE public.doc_notes
  ADD COLUMN IF NOT EXISTS snippet_key text
  GENERATED ALWAYS AS (md5(coalesce(snippet, ''))) STORED;

DROP INDEX IF EXISTS public.doc_notes_block_kind_level_uniq;
CREATE UNIQUE INDEX IF NOT EXISTS doc_notes_block_kind_level_snippet_uniq
  ON public.doc_notes (block_id, kind, level, snippet_key);