CREATE OR REPLACE FUNCTION public.import_ai_stories(stories jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s jsonb;
  v_title text;
  v_body text;
  v_slug text;
  v_base_slug text;
  v_exam text;
  v_difficulty text;
  v_vibe text;
  v_published boolean;
  v_cover text;
  v_word_count int;
  v_reading int;
  v_glosses jsonb;
  v_id uuid;
  v_suffix int;
  inserted int := 0;
  skipped int := 0;
  results jsonb := '[]'::jsonb;
BEGIN
  -- Admin only
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can import stories';
  END IF;

  IF jsonb_typeof(stories) <> 'array' THEN
    RAISE EXCEPTION 'stories must be a JSON array';
  END IF;

  FOR s IN SELECT * FROM jsonb_array_elements(stories)
  LOOP
    v_title := trim(coalesce(s->>'title', ''));
    v_body  := coalesce(s->>'body', '');
    IF length(v_title) = 0 OR length(v_body) < 50 THEN
      results := results || jsonb_build_object('title', v_title, 'status', 'skipped_invalid');
      skipped := skipped + 1;
      CONTINUE;
    END IF;

    v_exam       := coalesce(s->>'exam_type', 'general');
    v_difficulty := coalesce(s->>'difficulty', 'hard');
    v_vibe       := coalesce(s->>'vibe', 'cinematic');
    v_published  := coalesce((s->>'is_published')::boolean, true);
    v_cover      := nullif(s->>'cover_image_url', '');

    -- Slug: lowercase, strip diacritics, keep [a-z0-9-]
    v_base_slug := regexp_replace(
                     lower(unaccent_safe(v_title)),
                     '[^a-z0-9]+', '-', 'g'
                   );
    v_base_slug := trim(both '-' from v_base_slug);
    IF length(v_base_slug) = 0 THEN
      v_base_slug := 'story-' || substr(md5(v_title || clock_timestamp()::text), 1, 8);
    END IF;
    v_slug := v_base_slug;
    v_suffix := 1;
    WHILE EXISTS (SELECT 1 FROM public.ai_stories WHERE slug = v_slug) LOOP
      v_suffix := v_suffix + 1;
      v_slug := v_base_slug || '-' || v_suffix;
      IF v_suffix > 50 THEN EXIT; END IF;
    END LOOP;

    -- Word + reading time (≈200 wpm, min 60s)
    v_word_count := array_length(regexp_split_to_array(trim(v_body), '\s+'), 1);
    v_reading    := greatest(60, (v_word_count * 60 / 200));

    -- Build glosses by matching tokens against vocab_words
    SELECT COALESCE(jsonb_agg(DISTINCT jsonb_build_object(
             'word', lower(vw.word),
             'definition_en', vw.definition,
             'translation_uz', vw.uzbek_translation,
             'ipa', COALESCE(vw.pronunciation, ''),
             'example', COALESCE(vw.example_sentence, ''),
             'vocab_word_id', vw.id
           )), '[]'::jsonb)
      INTO v_glosses
      FROM public.vocab_words vw
     WHERE lower(vw.word) IN (
        SELECT DISTINCT lower(t)
          FROM regexp_split_to_table(v_body, '[^a-zA-Z'']+') AS t
         WHERE length(t) > 2
     );

    INSERT INTO public.ai_stories
      (title, slug, exam_type, difficulty, vibe, body, word_count,
       reading_time_seconds, cover_image_url, is_published, published_at, glosses)
    VALUES
      (v_title, v_slug, v_exam, v_difficulty, v_vibe, v_body, v_word_count,
       v_reading, v_cover, v_published,
       CASE WHEN v_published THEN now() ELSE NULL END,
       v_glosses)
    RETURNING id INTO v_id;

    inserted := inserted + 1;
    results := results || jsonb_build_object(
      'id', v_id, 'slug', v_slug, 'title', v_title,
      'word_count', v_word_count,
      'gloss_count', jsonb_array_length(v_glosses),
      'status', 'inserted'
    );
  END LOOP;

  RETURN jsonb_build_object(
    'inserted', inserted,
    'skipped', skipped,
    'items', results
  );
END;
$$;

-- Helper: best-effort unaccent that doesn't require the unaccent extension
CREATE OR REPLACE FUNCTION public.unaccent_safe(s text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT translate(
    coalesce(s, ''),
    'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÑñÇçÝýÿ''‘’“”–—…',
    'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuNnCcYyy''''""--..'
  );
$$;

REVOKE ALL ON FUNCTION public.import_ai_stories(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.import_ai_stories(jsonb) TO authenticated;