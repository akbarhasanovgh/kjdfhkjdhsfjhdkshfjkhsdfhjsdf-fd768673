CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, avatar_url, referral_code)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'avatar_url', ''), '/avatars/newton.png'),
    UPPER(SUBSTRING(MD5(NEW.id::text || random()::text) FROM 1 FOR 8))
  );
  RETURN NEW;
END;
$function$;