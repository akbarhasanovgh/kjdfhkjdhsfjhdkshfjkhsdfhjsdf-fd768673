
-- 1) Extend chess_games with clocks + rematch
ALTER TABLE public.chess_games
  ADD COLUMN IF NOT EXISTS initial_seconds integer NOT NULL DEFAULT 600,
  ADD COLUMN IF NOT EXISTS increment_seconds integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS white_time_ms bigint NOT NULL DEFAULT 600000,
  ADD COLUMN IF NOT EXISTS black_time_ms bigint NOT NULL DEFAULT 600000,
  ADD COLUMN IF NOT EXISTS turn_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS rematch_offer_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rematch_game_id uuid REFERENCES public.chess_games(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS draw_offer_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- 2) Chat messages
CREATE TABLE IF NOT EXISTS public.chess_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.chess_games(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(content) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chess_chat_game ON public.chess_chat_messages(game_id, created_at);

ALTER TABLE public.chess_chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "participants view chat" ON public.chess_chat_messages;
CREATE POLICY "participants view chat"
  ON public.chess_chat_messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chess_games g
      WHERE g.id = chess_chat_messages.game_id
        AND (auth.uid() = g.white_id OR auth.uid() = g.black_id)
    )
  );

DROP POLICY IF EXISTS "participants send chat" ON public.chess_chat_messages;
CREATE POLICY "participants send chat"
  ON public.chess_chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.chess_games g
      WHERE g.id = chess_chat_messages.game_id
        AND (auth.uid() = g.white_id OR auth.uid() = g.black_id)
    )
  );

ALTER PUBLICATION supabase_realtime ADD TABLE public.chess_chat_messages;
