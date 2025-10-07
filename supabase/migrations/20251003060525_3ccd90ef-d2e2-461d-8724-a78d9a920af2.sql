-- Create table for dental treatments
CREATE TABLE IF NOT EXISTS public.dental_treatments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL,
  tooth_number INTEGER NOT NULL CHECK (tooth_number >= 1 AND tooth_number <= 32),
  treatment_type TEXT NOT NULL,
  treatment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.dental_treatments ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Authenticated users can view all dental treatments"
ON public.dental_treatments
FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can insert dental treatments"
ON public.dental_treatments
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Authenticated users can update dental treatments"
ON public.dental_treatments
FOR UPDATE
USING (true);

CREATE POLICY "Authenticated users can delete dental treatments"
ON public.dental_treatments
FOR DELETE
USING (true);

-- Create trigger for updated_at
CREATE TRIGGER update_dental_treatments_updated_at
BEFORE UPDATE ON public.dental_treatments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();