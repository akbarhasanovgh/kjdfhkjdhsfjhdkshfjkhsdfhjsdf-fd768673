-- ─── Productivity: recurrence + tier-based limits ──────────────────────────

-- 1) Recurrence support on todos
ALTER TABLE public.todos
  ADD COLUMN IF NOT EXISTS recurrence text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS series_id uuid;

ALTER TABLE public.todos
  DROP CONSTRAINT IF EXISTS todos_recurrence_check;
ALTER TABLE public.todos
  ADD CONSTRAINT todos_recurrence_check
  CHECK (recurrence IN ('none', 'daily', 'every_other_day', 'weekly'));

CREATE INDEX IF NOT EXISTS idx_todos_user_due ON public.todos(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_todos_series  ON public.todos(series_id);

-- 2) Helper: per-tier limits
CREATE OR REPLACE FUNCTION public.get_productivity_limits(target_user_id uuid)
RETURNS TABLE(max_tasks_per_day integer, max_habits integer)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_tier subscription_tier;
  is_user_admin boolean;
BEGIN
  SELECT public.get_user_tier(target_user_id) INTO user_tier;
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = target_user_id AND role = 'admin'
  ) INTO is_user_admin;

  IF is_user_admin THEN
    max_tasks_per_day := 100;
    max_habits := 50;
  ELSE
    CASE user_tier
      WHEN 'free' THEN
        max_tasks_per_day := 5;
        max_habits := 3;
      WHEN 'premium' THEN
        max_tasks_per_day := 20;
        max_habits := 10;
      WHEN 'elite' THEN
        max_tasks_per_day := 100;
        max_habits := 30;
    END CASE;
  END IF;

  RETURN NEXT;
END;
$$;

-- 3) Trigger: enforce daily task limit (counts NEW row's effective day)
CREATE OR REPLACE FUNCTION public.enforce_todos_daily_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  effective_day date;
  current_count integer;
  daily_limit integer;
BEGIN
  effective_day := COALESCE(NEW.due_date, (NEW.created_at AT TIME ZONE 'UTC')::date);

  SELECT max_tasks_per_day INTO daily_limit
  FROM public.get_productivity_limits(NEW.user_id);

  SELECT COUNT(*) INTO current_count
  FROM public.todos
  WHERE user_id = NEW.user_id
    AND COALESCE(due_date, (created_at AT TIME ZONE 'UTC')::date) = effective_day;

  IF current_count >= daily_limit THEN
    RAISE EXCEPTION 'Bugungi vazifalar limiti tugadi (% ta). Obunangizni yangilang yoki sanani o''zgartiring.', daily_limit
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_todos_daily_limit ON public.todos;
CREATE TRIGGER trg_enforce_todos_daily_limit
  BEFORE INSERT ON public.todos
  FOR EACH ROW EXECUTE FUNCTION public.enforce_todos_daily_limit();

-- 4) Trigger: enforce total habits limit
CREATE OR REPLACE FUNCTION public.enforce_habits_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_count integer;
  habit_limit integer;
BEGIN
  SELECT max_habits INTO habit_limit
  FROM public.get_productivity_limits(NEW.user_id);

  SELECT COUNT(*) INTO current_count
  FROM public.habits
  WHERE user_id = NEW.user_id;

  IF current_count >= habit_limit THEN
    RAISE EXCEPTION 'Odatlar limiti tugadi (% ta). Obunangizni yangilang yoki eski odatlarni o''chiring.', habit_limit
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_habits_limit ON public.habits;
CREATE TRIGGER trg_enforce_habits_limit
  BEFORE INSERT ON public.habits
  FOR EACH ROW EXECUTE FUNCTION public.enforce_habits_limit();