-- Script to remove payments table and related objects
-- Execute this in Supabase SQL Editor

-- Drop triggers related to payments table
DROP TRIGGER IF EXISTS update_payments_updated_at ON public.payments;

-- Drop indexes on payments table
DROP INDEX IF EXISTS idx_payments_patient_id;
DROP INDEX IF EXISTS idx_payments_date;
DROP INDEX IF EXISTS idx_payments_status;
DROP INDEX IF EXISTS idx_payments_type;

-- Drop payments table
DROP TABLE IF EXISTS public.payments;

-- Remove payments from RLS policies
ALTER TABLE public.payments DISABLE ROW LEVEL SECURITY;

-- Success message
SELECT '✅ Payments table and related objects removed successfully!' as status;
