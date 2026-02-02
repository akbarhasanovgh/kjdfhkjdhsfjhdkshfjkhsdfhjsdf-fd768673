-- Fix: Restrict battle_sessions SELECT policy to only show sessions where user is host, guest, or it's in waiting status with a room code they have

-- Drop the existing overly permissive SELECT policy
DROP POLICY IF EXISTS "Authenticated users can view battle sessions" ON public.battle_sessions;

-- Create new restrictive SELECT policy
-- Users can only see:
-- 1. Sessions where they are the host
-- 2. Sessions where they are the guest
-- 3. Sessions in 'waiting' status (needed to join via room code lookup, but we'll handle this via a function)
CREATE POLICY "Users can view their own sessions"
ON public.battle_sessions
FOR SELECT
USING (
  auth.uid() = host_id 
  OR auth.uid() = guest_id
);

-- Create a secure function to lookup session by room code (for joining)
-- This allows users to look up a specific room code without exposing all sessions
CREATE OR REPLACE FUNCTION public.lookup_battle_session_by_code(room_code_input text)
RETURNS TABLE (
  id uuid,
  room_code text,
  status text,
  host_id uuid,
  category_id uuid,
  theme_id uuid,
  question_count integer,
  time_per_question integer,
  grade_level text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    id,
    room_code,
    status,
    host_id,
    category_id,
    theme_id,
    question_count,
    time_per_question,
    grade_level
  FROM public.battle_sessions
  WHERE battle_sessions.room_code = room_code_input
    AND battle_sessions.status = 'waiting'
  LIMIT 1;
$$;