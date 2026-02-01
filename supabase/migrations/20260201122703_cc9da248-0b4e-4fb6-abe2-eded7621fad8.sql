-- Add column to track if custom test question should be used in battles
ALTER TABLE public.custom_test_questions ADD COLUMN IF NOT EXISTS use_in_battle BOOLEAN DEFAULT false;

-- Add column to reference the battle theme this question is synced to
ALTER TABLE public.custom_test_questions ADD COLUMN IF NOT EXISTS battle_theme_id UUID REFERENCES public.battle_themes(id) ON DELETE SET NULL;

-- Add column to track the synced battle question id
ALTER TABLE public.custom_test_questions ADD COLUMN IF NOT EXISTS synced_battle_question_id UUID REFERENCES public.battle_questions(id) ON DELETE SET NULL;