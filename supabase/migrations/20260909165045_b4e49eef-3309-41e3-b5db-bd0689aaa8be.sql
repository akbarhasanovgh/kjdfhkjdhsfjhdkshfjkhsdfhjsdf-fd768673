ALTER TABLE public.docs
  ADD COLUMN IF NOT EXISTS file_path text,
  ADD COLUMN IF NOT EXISTS summary text,
  ADD COLUMN IF NOT EXISTS quiz jsonb;

CREATE TABLE IF NOT EXISTS public.doc_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id uuid NOT NULL REFERENCES public.docs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  snippet text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.doc_chat_messages TO authenticated;
GRANT ALL ON public.doc_chat_messages TO service_role;

ALTER TABLE public.doc_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own doc chat" ON public.doc_chat_messages
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_doc_chat_messages_doc ON public.doc_chat_messages(doc_id, created_at);