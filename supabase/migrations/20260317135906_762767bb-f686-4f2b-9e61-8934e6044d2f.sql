
-- Allow admins to update referrals (for approve/reject)
CREATE POLICY "Admins can update referrals"
ON public.referrals
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());
