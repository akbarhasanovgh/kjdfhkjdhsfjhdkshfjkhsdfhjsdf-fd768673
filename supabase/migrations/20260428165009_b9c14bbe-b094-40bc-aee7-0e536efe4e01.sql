
CREATE OR REPLACE FUNCTION public._decode_html_entities(t text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN t IS NULL THEN NULL ELSE
    regexp_replace(
      replace(replace(replace(replace(replace(replace(t,
        '&#39;', ''''),
        '&apos;', ''''),
        '&quot;', '"'),
        '&amp;', '&'),
        '&lt;', '<'),
        '&gt;', '>'),
      '&nbsp;', ' ', 'g')
  END
$$;

UPDATE public.user_vocab_words
SET
  uzbek_translation = public._decode_html_entities(uzbek_translation),
  definition = public._decode_html_entities(definition),
  example_sentence = public._decode_html_entities(example_sentence)
WHERE uzbek_translation ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);'
   OR definition ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);'
   OR example_sentence ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);';

UPDATE public.vocab_words
SET
  uzbek_translation = public._decode_html_entities(uzbek_translation),
  definition = public._decode_html_entities(definition),
  example_sentence = public._decode_html_entities(example_sentence)
WHERE uzbek_translation ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);'
   OR definition ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);'
   OR example_sentence ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);';

UPDATE public.dictionary_cache
SET
  uzbek_translation = public._decode_html_entities(uzbek_translation),
  definition = public._decode_html_entities(definition),
  example = public._decode_html_entities(example)
WHERE uzbek_translation ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);'
   OR definition ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);'
   OR example ~ '&(#\d+|amp|lt|gt|quot|apos|nbsp);';

DROP FUNCTION public._decode_html_entities(text);
