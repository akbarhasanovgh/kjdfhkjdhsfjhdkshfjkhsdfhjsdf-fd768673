-- Performance indexes for high-traffic queries

-- User-related queries (most common pattern)
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON public.user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON public.user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_user_id_created ON public.user_activity(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);

-- Mock tests (frequently filtered by user and type)
CREATE INDEX IF NOT EXISTS idx_mock_test_results_user_id ON public.mock_test_results(user_id);
CREATE INDEX IF NOT EXISTS idx_mock_test_results_user_type ON public.mock_test_results(user_id, test_type);
CREATE INDEX IF NOT EXISTS idx_custom_test_questions_test_id ON public.custom_test_questions(test_id);
CREATE INDEX IF NOT EXISTS idx_custom_tests_type_active ON public.custom_tests(test_type, is_active);

-- Learning progress and courses
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_course ON public.learning_progress(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_learning_notes_user_course ON public.learning_notes(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_learning_videos_course_order ON public.learning_videos(course_id, order_index);

-- Universities, scholarships, majors (browse pages)
CREATE INDEX IF NOT EXISTS idx_universities_country ON public.universities(country);
CREATE INDEX IF NOT EXISTS idx_universities_ranking ON public.universities(ranking) WHERE ranking IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_scholarships_deadline ON public.scholarships(deadline) WHERE deadline IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_majors_category ON public.majors(category);

-- Saved items
CREATE INDEX IF NOT EXISTS idx_saved_scholarships_user ON public.saved_scholarships(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_internships_user ON public.saved_internships(user_id);

-- Battle system
CREATE INDEX IF NOT EXISTS idx_battle_sessions_status ON public.battle_sessions(status);
CREATE INDEX IF NOT EXISTS idx_battle_sessions_room_code ON public.battle_sessions(room_code);
CREATE INDEX IF NOT EXISTS idx_battle_participants_session ON public.battle_participants(session_id);
CREATE INDEX IF NOT EXISTS idx_battle_questions_theme ON public.battle_questions(theme_id);

-- Productivity
CREATE INDEX IF NOT EXISTS idx_todos_user_completed ON public.todos(user_id, is_completed);
CREATE INDEX IF NOT EXISTS idx_habits_user ON public.habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON public.habit_logs(habit_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_notebooks_user ON public.notebooks(user_id);

-- Podcasts and books
CREATE INDEX IF NOT EXISTS idx_podcast_episodes_series ON public.podcast_episodes(series_id, order_index);
CREATE INDEX IF NOT EXISTS idx_reading_progress_user ON public.reading_progress(user_id);

-- Blog posts
CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON public.blog_posts(category);
CREATE INDEX IF NOT EXISTS idx_blog_posts_created ON public.blog_posts(created_at DESC);

-- Page views analytics
CREATE INDEX IF NOT EXISTS idx_page_views_created ON public.page_views(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_path ON public.page_views(page_path);