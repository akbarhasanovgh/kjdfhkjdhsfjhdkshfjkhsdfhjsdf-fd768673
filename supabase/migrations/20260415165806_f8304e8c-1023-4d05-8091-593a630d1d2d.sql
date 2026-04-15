
-- =============================================
-- 1. USER-FACING TABLES: Indexes on user_id
-- =============================================

-- user_activity (heaviest table — grows fastest)
CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON public.user_activity (user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_created_at ON public.user_activity (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_user_type ON public.user_activity (user_id, activity_type);

-- user_vocab_words
CREATE INDEX IF NOT EXISTS idx_user_vocab_words_user_id ON public.user_vocab_words (user_id);
CREATE INDEX IF NOT EXISTS idx_user_vocab_words_user_word ON public.user_vocab_words (user_id, word);

-- user_vocab_progress
CREATE INDEX IF NOT EXISTS idx_user_vocab_progress_user_id ON public.user_vocab_progress (user_id);
CREATE INDEX IF NOT EXISTS idx_user_vocab_progress_next_review ON public.user_vocab_progress (user_id, next_review_at);

-- mock_test_results
CREATE INDEX IF NOT EXISTS idx_mock_test_results_user_id ON public.mock_test_results (user_id);
CREATE INDEX IF NOT EXISTS idx_mock_test_results_user_created ON public.mock_test_results (user_id, created_at DESC);

-- board_cloud_data
CREATE INDEX IF NOT EXISTS idx_board_cloud_data_user_id ON public.board_cloud_data (user_id);
CREATE INDEX IF NOT EXISTS idx_board_cloud_data_user_board ON public.board_cloud_data (user_id, board_id);

-- notebooks
CREATE INDEX IF NOT EXISTS idx_notebooks_user_id ON public.notebooks (user_id);

-- habits & habit_logs
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON public.habits (user_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_user_id ON public.habit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_id ON public.habit_logs (habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_completed ON public.habit_logs (user_id, completed_at DESC);

-- todos
CREATE INDEX IF NOT EXISTS idx_todos_user_id ON public.todos (user_id);

-- learning_progress
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id ON public.learning_progress (user_id);
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_course ON public.learning_progress (user_id, course_id);

-- learning_notes
CREATE INDEX IF NOT EXISTS idx_learning_notes_user_id ON public.learning_notes (user_id);
CREATE INDEX IF NOT EXISTS idx_learning_notes_user_course ON public.learning_notes (user_id, course_id);

-- prep_user_progress
CREATE INDEX IF NOT EXISTS idx_prep_user_progress_user_id ON public.prep_user_progress (user_id);
CREATE INDEX IF NOT EXISTS idx_prep_user_progress_user_lesson ON public.prep_user_progress (user_id, lesson_id);

-- promocode_activations
CREATE INDEX IF NOT EXISTS idx_promocode_activations_user_id ON public.promocode_activations (user_id);
CREATE INDEX IF NOT EXISTS idx_promocode_activations_promo_id ON public.promocode_activations (promocode_id);

-- profiles
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (email);
CREATE INDEX IF NOT EXISTS idx_profiles_referral_code ON public.profiles (referral_code);

-- referrals
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_id ON public.referrals (referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred_user_id ON public.referrals (referred_user_id);

-- ielts_test_attempts
CREATE INDEX IF NOT EXISTS idx_ielts_test_attempts_user_id ON public.ielts_test_attempts (user_id);

-- user_subscriptions
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON public.user_subscriptions (user_id);

-- user_usage
CREATE INDEX IF NOT EXISTS idx_user_usage_user_type ON public.user_usage (user_id, usage_type);

-- user_badges
CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON public.user_badges (user_id);

-- user_roles
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles (user_id);

-- =============================================
-- 2. CONTENT TABLES: Indexes on foreign keys
-- =============================================

-- exam_questions -> passage_id
CREATE INDEX IF NOT EXISTS idx_exam_questions_passage_id ON public.exam_questions (passage_id);

-- vocab_words -> set_id
CREATE INDEX IF NOT EXISTS idx_vocab_words_set_id ON public.vocab_words (set_id);

-- =============================================
-- 3. CLEANUP FUNCTION for user_activity
-- =============================================

CREATE OR REPLACE FUNCTION public.cleanup_old_activity_logs(retention_days integer DEFAULT 90)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  deleted_count integer;
BEGIN
  DELETE FROM public.user_activity
  WHERE created_at < now() - (retention_days || ' days')::interval;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;
