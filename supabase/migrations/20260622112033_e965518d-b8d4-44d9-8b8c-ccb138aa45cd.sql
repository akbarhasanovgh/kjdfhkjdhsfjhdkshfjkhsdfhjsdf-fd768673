CREATE INDEX IF NOT EXISTS idx_universities_ranking ON public.universities(ranking);
CREATE INDEX IF NOT EXISTS idx_vocab_words_word_lower ON public.vocab_words(lower(word));
CREATE INDEX IF NOT EXISTS idx_learning_videos_created_at ON public.learning_videos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_videos_course_id ON public.learning_videos(course_id);
CREATE INDEX IF NOT EXISTS idx_ai_stories_published ON public.ai_stories(published_at DESC NULLS LAST) WHERE is_published = true;
CREATE INDEX IF NOT EXISTS idx_cb_cached_test_domain ON public.cb_cached_questions(test, domain_cd);
CREATE INDEX IF NOT EXISTS idx_platform_texts_page ON public.platform_texts(page, text_key);