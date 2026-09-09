ALTER TABLE public.doc_blocks
  ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS data jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.doc_blocks ALTER COLUMN content SET DEFAULT '';

DROP TRIGGER IF EXISTS doc_blocks_updated_at ON public.doc_blocks;
CREATE TRIGGER doc_blocks_updated_at
  BEFORE UPDATE ON public.doc_blocks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.doc_notes
  ADD COLUMN IF NOT EXISTS level smallint NOT NULL DEFAULT 1;

DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.doc_notes'::regclass AND contype = 'u'
  LOOP
    EXECUTE format('ALTER TABLE public.doc_notes DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

DROP INDEX IF EXISTS public.doc_notes_block_kind_uniq;
CREATE UNIQUE INDEX IF NOT EXISTS doc_notes_block_kind_level_uniq
  ON public.doc_notes (block_id, kind, level);