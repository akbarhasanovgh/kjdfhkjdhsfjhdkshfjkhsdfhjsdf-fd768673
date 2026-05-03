CREATE UNIQUE INDEX IF NOT EXISTS uniq_sat_battles_one_waiting_per_host
ON public.sat_battles (host_id)
WHERE status = 'waiting';