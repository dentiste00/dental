-- ========================================
-- FIX DATABASE CONSTRAINTS
-- ========================================
-- Fix constraints that don't match the application logic

-- Fix dental_treatments table constraints
ALTER TABLE public.dental_treatments
DROP CONSTRAINT IF EXISTS dental_treatments_valid_tooth;

ALTER TABLE public.dental_treatments
ADD CONSTRAINT dental_treatments_valid_tooth CHECK (
    tooth_number IS NULL OR
    (tooth_number >= 1 AND tooth_number <= 99) OR -- Allow adult teeth (11-48) and child teeth (51-99)
    tooth_number = 1 -- Allow global plans
);

-- Fix appointments table - allow empty status or fix the constraint
ALTER TABLE public.appointments
DROP CONSTRAINT IF EXISTS appointments_status_valid;

ALTER TABLE public.appointments
ADD CONSTRAINT appointments_status_valid CHECK (
    status IS NULL OR
    status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'no-show')
);

-- Fix appointments date constraint - allow past dates for historical appointments
ALTER TABLE public.appointments
DROP CONSTRAINT IF EXISTS appointments_date_future;

COMMENT ON COLUMN public.dental_treatments.tooth_number IS 'Tooth number: 1=global plan, 11-48=adult permanent (FDI), 51-99=child deciduous (FDI)';
