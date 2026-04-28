UPDATE public.ai_stories
SET glosses = (
  SELECT COALESCE(jsonb_agg(g), '[]'::jsonb) FROM (
    SELECT DISTINCT ON (lower(vw.word))
      jsonb_build_object(
        'word', lower(vw.word),
        'definition_en', vw.definition,
        'translation_uz', COALESCE(vw.uzbek_translation, ''),
        'part_of_speech', COALESCE(vw.part_of_speech, ''),
        'pronunciation', COALESCE(vw.pronunciation, ''),
        'example_sentence', COALESCE(vw.example_sentence, '')
      ) AS g
    FROM public.vocab_words vw
    WHERE lower(vw.word) IN (
      SELECT DISTINCT lower(t)
      FROM regexp_split_to_table(
        (SELECT body FROM public.ai_stories WHERE slug = 'the-screenshot-at-3-am'),
        '[^a-zA-Z]+'
      ) AS t
      WHERE length(t) > 0
    )
    ORDER BY lower(vw.word)
  ) sub
),
updated_at = now()
WHERE slug = 'the-screenshot-at-3-am';