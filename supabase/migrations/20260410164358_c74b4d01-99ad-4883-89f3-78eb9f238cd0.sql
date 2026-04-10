CREATE OR REPLACE FUNCTION public.cleanup_old_board_documents()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  deleted_count integer := 0;
  obj_record record;
BEGIN
  FOR obj_record IN
    SELECT name FROM storage.objects 
    WHERE bucket_id = 'board-documents' 
    AND created_at < now() - interval '1 year'
  LOOP
    DELETE FROM storage.objects WHERE bucket_id = 'board-documents' AND name = obj_record.name;
    deleted_count := deleted_count + 1;
  END LOOP;
  
  RETURN deleted_count;
END;
$function$;