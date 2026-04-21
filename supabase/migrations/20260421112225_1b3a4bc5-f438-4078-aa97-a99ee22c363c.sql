
-- Replace FOR ALL with explicit policies (projects)
DROP POLICY IF EXISTS "Users can manage own projects" ON public.portfolio_projects;
CREATE POLICY "Insert own projects" ON public.portfolio_projects FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Update own projects" ON public.portfolio_projects FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Delete own projects" ON public.portfolio_projects FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));

-- Achievements
DROP POLICY IF EXISTS "Users can manage own achievements" ON public.portfolio_achievements;
CREATE POLICY "Insert own achievements" ON public.portfolio_achievements FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Update own achievements" ON public.portfolio_achievements FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Delete own achievements" ON public.portfolio_achievements FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));

-- Education
DROP POLICY IF EXISTS "Users can manage own education" ON public.portfolio_education;
CREATE POLICY "Insert own education" ON public.portfolio_education FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Update own education" ON public.portfolio_education FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Delete own education" ON public.portfolio_education FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));

-- Skills
DROP POLICY IF EXISTS "Users can manage own skills" ON public.portfolio_skills;
CREATE POLICY "Insert own skills" ON public.portfolio_skills FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Update own skills" ON public.portfolio_skills FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
CREATE POLICY "Delete own skills" ON public.portfolio_skills FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()));
