ALTER TABLE public.page_previews ALTER COLUMN max_width_px SET DEFAULT 992;
UPDATE public.page_previews SET max_width_px = 992 WHERE max_width_px = 640;