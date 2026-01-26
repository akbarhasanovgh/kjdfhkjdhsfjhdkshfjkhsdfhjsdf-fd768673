CREATE TABLE public.device_fingerprints (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    fingerprint_hash TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_device_fingerprints_hash ON public.device_fingerprints(fingerprint_hash);
CREATE INDEX idx_device_fingerprints_ip ON public.device_fingerprints(ip_address);
CREATE INDEX idx_device_fingerprints_user ON public.device_fingerprints(user_id);

ALTER TABLE public.device_fingerprints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only see their own fingerprints" 
ON public.device_fingerprints 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all fingerprints" 
ON public.device_fingerprints 
FOR ALL 
TO service_role
USING (true)
WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.check_device_abuse(fingerprint TEXT, ip TEXT)
RETURNS TABLE(is_suspicious BOOLEAN, account_count INTEGER) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    fp_count INTEGER;
    ip_count INTEGER;
BEGIN
    SELECT COUNT(DISTINCT user_id) INTO fp_count
    FROM device_fingerprints
    WHERE fingerprint_hash = fingerprint
    AND created_at > now() - interval '30 days';
    
    SELECT COUNT(DISTINCT user_id) INTO ip_count
    FROM device_fingerprints
    WHERE ip_address = ip
    AND created_at > now() - interval '30 days';
    
    RETURN QUERY SELECT 
        (fp_count >= 3 OR ip_count >= 5) AS is_suspicious,
        GREATEST(fp_count, ip_count) AS account_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.register_device_fingerprint(target_user_id UUID, fingerprint TEXT, ip TEXT, ua TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO device_fingerprints (user_id, fingerprint_hash, ip_address, user_agent)
    VALUES (target_user_id, fingerprint, ip, ua)
    ON CONFLICT DO NOTHING;
END;
$$;