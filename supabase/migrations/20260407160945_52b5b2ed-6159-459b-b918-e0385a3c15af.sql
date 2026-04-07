
-- Board cloud storage table
CREATE TABLE public.board_cloud_data (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  board_id text NOT NULL,
  title text NOT NULL DEFAULT 'Untitled',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Unique constraint: one cloud record per user per board
CREATE UNIQUE INDEX idx_board_cloud_data_user_board ON public.board_cloud_data (user_id, board_id);

-- Index for fast user lookups
CREATE INDEX idx_board_cloud_data_user ON public.board_cloud_data (user_id);

-- Enable RLS
ALTER TABLE public.board_cloud_data ENABLE ROW LEVEL SECURITY;

-- Users can only see their own boards
CREATE POLICY "Users can view own board data"
  ON public.board_cloud_data FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own board data"
  ON public.board_cloud_data FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own board data"
  ON public.board_cloud_data FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own board data"
  ON public.board_cloud_data FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-update timestamp trigger
CREATE TRIGGER update_board_cloud_data_updated_at
  BEFORE UPDATE ON public.board_cloud_data
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
