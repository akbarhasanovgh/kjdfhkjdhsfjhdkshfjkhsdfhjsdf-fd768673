CREATE INDEX IF NOT EXISTS idx_user_vocab_progress_vocab_word_id ON public.user_vocab_progress(vocab_word_id);
CREATE INDEX IF NOT EXISTS idx_chess_chat_messages_user_id ON public.chess_chat_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_question_reports_user_id ON public.question_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_research_collections_user_id ON public.research_collections(user_id);