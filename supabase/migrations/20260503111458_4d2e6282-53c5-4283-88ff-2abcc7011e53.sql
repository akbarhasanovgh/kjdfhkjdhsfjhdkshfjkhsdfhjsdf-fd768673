-- SAT Battle: 1v1 head-to-head SAT race.
-- Host picks section + (optional) domain + question count + time limit.
-- Both players see THE SAME questions (question_ids snapshotted at create time).
-- Score = number correct; ties broken by total time.

CREATE TABLE public.sat_battles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT NOT NULL UNIQUE,
  host_id UUID NOT NULL,
  host_name TEXT,
  opponent_id UUID,
  opponent_name TEXT,
  section TEXT NOT NULL CHECK (section IN ('ENGLISH','MATH')),
  domain TEXT,                          -- nullable = "any domain"
  num_questions INT NOT NULL DEFAULT 10 CHECK (num_questions BETWEEN 3 AND 30),
  time_limit_seconds INT NOT NULL DEFAULT 300 CHECK (time_limit_seconds BETWEEN 60 AND 1800),
  question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,   -- snapshot of question ids in fixed order
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','active','finished','aborted')),
  is_public BOOLEAN NOT NULL DEFAULT false,           -- true = visible in random matchmaking pool
  winner_id UUID,
  result TEXT,                          -- 'host_won' | 'opponent_won' | 'draw' | 'aborted'
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sat_battles_status_public ON public.sat_battles (status, is_public, section, created_at DESC);
CREATE INDEX idx_sat_battles_host ON public.sat_battles (host_id);
CREATE INDEX idx_sat_battles_opponent ON public.sat_battles (opponent_id);

-- Per-question answer log (drives live scoreboard)
CREATE TABLE public.sat_battle_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  battle_id UUID NOT NULL REFERENCES public.sat_battles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  question_index INT NOT NULL,
  selected_index INT,                   -- nullable = unanswered (timed out)
  is_correct BOOLEAN NOT NULL DEFAULT false,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (battle_id, user_id, question_index)
);

CREATE INDEX idx_sat_battle_answers_battle ON public.sat_battle_answers (battle_id);

-- updated_at trigger
CREATE TRIGGER sat_battles_touch_updated_at
BEFORE UPDATE ON public.sat_battles
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- RLS
ALTER TABLE public.sat_battles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sat_battle_answers ENABLE ROW LEVEL SECURITY;

-- Battles: any logged-in user can SEE waiting public rooms (for random match) OR rooms they participate in.
CREATE POLICY "View battles I'm part of or waiting public"
  ON public.sat_battles FOR SELECT
  USING (
    auth.uid() = host_id
    OR auth.uid() = opponent_id
    OR (status = 'waiting' AND is_public = true AND opponent_id IS NULL)
  );

-- Anyone authed can create as host
CREATE POLICY "Create as host"
  ON public.sat_battles FOR INSERT
  WITH CHECK (auth.uid() = host_id);

-- Host or current opponent can update; also someone joining a waiting room can set themselves as opponent
CREATE POLICY "Participants can update"
  ON public.sat_battles FOR UPDATE
  USING (
    auth.uid() = host_id
    OR auth.uid() = opponent_id
    OR (status = 'waiting' AND opponent_id IS NULL)
  )
  WITH CHECK (
    auth.uid() = host_id
    OR auth.uid() = opponent_id
    OR (status = 'waiting')
  );

-- Battle answers: participants only
CREATE POLICY "View answers from my battles"
  ON public.sat_battle_answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.sat_battles b
      WHERE b.id = battle_id
        AND (auth.uid() = b.host_id OR auth.uid() = b.opponent_id)
    )
  );

CREATE POLICY "Insert my own answers"
  ON public.sat_battle_answers FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.sat_battles b
      WHERE b.id = battle_id
        AND b.status = 'active'
        AND (auth.uid() = b.host_id OR auth.uid() = b.opponent_id)
    )
  );

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.sat_battles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sat_battle_answers;
ALTER TABLE public.sat_battles REPLICA IDENTITY FULL;
ALTER TABLE public.sat_battle_answers REPLICA IDENTITY FULL;

-- Cleanup helper (mirrors chess pattern)
CREATE OR REPLACE FUNCTION public.cleanup_stale_sat_battles()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM public.sat_battles
  WHERE (status = 'waiting' AND created_at < now() - interval '1 hour')
     OR (status = 'active'  AND started_at < now() - interval '3 hours')
     OR (status IN ('finished','aborted') AND updated_at < now() - interval '7 days');
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;