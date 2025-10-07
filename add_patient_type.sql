-- ========================================
-- UPDATE PATIENTS TABLE - Add patient_type field
-- ========================================
-- Add patient_type field to distinguish between adult and child patients

-- Add the patient_type column
ALTER TABLE public.patients
ADD COLUMN IF NOT EXISTS patient_type VARCHAR(20) DEFAULT 'adult' CHECK (patient_type IN ('adult', 'child'));

-- Create an index for better performance
CREATE INDEX IF NOT EXISTS idx_patients_patient_type ON public.patients(patient_type);

-- Update existing patients to 'adult' by default (you can modify this based on age later)
-- UPDATE public.patients SET patient_type = 'adult' WHERE patient_type IS NULL;

COMMENT ON COLUMN public.patients.patient_type IS 'Type of patient: adult or child (affects dental chart numbering)';
