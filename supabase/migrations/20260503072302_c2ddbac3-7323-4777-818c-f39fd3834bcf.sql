
REVOKE EXECUTE ON FUNCTION public.increment_reel_view(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.increment_wiki_article_view(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_reel_view(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_wiki_article_view(uuid) TO authenticated;
