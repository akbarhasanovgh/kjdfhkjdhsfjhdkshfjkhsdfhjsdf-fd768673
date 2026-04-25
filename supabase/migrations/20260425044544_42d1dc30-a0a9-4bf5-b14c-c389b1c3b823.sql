-- Remove portfolio view counting feature entirely
DROP FUNCTION IF EXISTS public.increment_portfolio_view(text);
ALTER TABLE public.portfolios DROP COLUMN IF EXISTS view_count;