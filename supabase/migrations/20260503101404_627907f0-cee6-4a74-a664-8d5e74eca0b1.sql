-- Chess online play: room codes + matchmaking queue + games
CREATE TABLE IF NOT EXISTS public.chess_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text UNIQUE,
  white_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  black_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  white_name text,
  black_name text,
  fen text NOT NULL DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  moves jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'waiting', -- waiting | active | finished | aborted
  result text, -- '1-0' | '0-1' | '1/2-1/2' | null
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_move_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chess_games_room ON public.chess_games(room_code) WHERE room_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_chess_games_status ON public.chess_games(status);
CREATE INDEX IF NOT EXISTS idx_chess_games_public_waiting ON public.chess_games(created_at DESC) WHERE status = 'waiting' AND is_public = true;

ALTER TABLE public.chess_games ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can see games they're in OR public waiting games
CREATE POLICY "view own or public waiting games" ON public.chess_games
  FOR SELECT TO authenticated
  USING (
    auth.uid() = white_id
    OR auth.uid() = black_id
    OR (status = 'waiting' AND is_public = true)
    OR (status = 'waiting' AND room_code IS NOT NULL) -- joinable by code
  );

-- Authenticated users can create games (must be white)
CREATE POLICY "create own game" ON public.chess_games
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = white_id);

-- Players in the game can update it
CREATE POLICY "players update game" ON public.chess_games
  FOR UPDATE TO authenticated
  USING (auth.uid() = white_id OR auth.uid() = black_id OR (status = 'waiting' AND black_id IS NULL))
  WITH CHECK (auth.uid() = white_id OR auth.uid() = black_id);

-- updated_at trigger
CREATE TRIGGER chess_games_updated_at
  BEFORE UPDATE ON public.chess_games
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.chess_games;
ALTER TABLE public.chess_games REPLICA IDENTITY FULL;

-- Cleanup function: purge stale waiting/abandoned games (>24h)
CREATE OR REPLACE FUNCTION public.cleanup_stale_chess_games()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM public.chess_games
  WHERE (status = 'waiting' AND created_at < now() - interval '1 hour')
     OR (status = 'active' AND last_move_at < now() - interval '24 hours')
     OR (status IN ('finished','aborted') AND updated_at < now() - interval '7 days');
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;
REVOKE ALL ON FUNCTION public.cleanup_stale_chess_games() FROM PUBLIC;