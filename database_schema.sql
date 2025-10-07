-- ========================================
-- GrinAid Dental Application - Database Schema
-- ========================================
-- Complete SQL script to create all tables for the dental management system
-- Execute this script in Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- PATIENTS TABLE
-- ========================================
-- Stores patient information and medical history
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    emergency_contact VARCHAR(255),
    emergency_phone VARCHAR(20),
    blood_type VARCHAR(5), -- A+, B-, O+, etc.
    allergies TEXT, -- JSON array or comma-separated
    medical_history TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT patients_email_unique UNIQUE(email),
    CONSTRAINT patients_phone_format CHECK (phone ~ '^\+?[\d\s\-\(\)]+$'),
    CONSTRAINT patients_first_name_length CHECK (char_length(first_name) >= 1),
    CONSTRAINT patients_last_name_length CHECK (char_length(last_name) >= 1)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_patients_email ON public.patients(email);
CREATE INDEX IF NOT EXISTS idx_patients_phone ON public.patients(phone);
CREATE INDEX IF NOT EXISTS idx_patients_full_name ON public.patients(first_name, last_name);
CREATE INDEX IF NOT EXISTS idx_patients_created_at ON public.patients(created_at);

-- ========================================
-- APPOINTMENTS TABLE
-- ========================================
-- Stores appointment information linked to patients
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    time TIME NOT NULL,
    type VARCHAR(100) NOT NULL, -- Consultation, Cleaning, Surgery, etc.
    status VARCHAR(50) DEFAULT 'scheduled', -- scheduled, confirmed, completed, cancelled, no-show
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT appointments_status_valid CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'no-show')),
    CONSTRAINT appointments_date_future CHECK (date >= CURRENT_DATE),
    CONSTRAINT appointments_time_format CHECK (time >= '08:00' AND time <= '18:00')
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON public.appointments(date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_date_time ON public.appointments(date, time);

-- ========================================
-- INSURANCE TABLE
-- ========================================
-- Stores insurance information for patients
CREATE TABLE IF NOT EXISTS public.insurance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    provider VARCHAR(255) NOT NULL, -- Insurance company name
    policy_number VARCHAR(100) NOT NULL,
    coverage_percentage DECIMAL(5,2) CHECK (coverage_percentage >= 0 AND coverage_percentage <= 100),
    expiry_date DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT insurance_policy_unique UNIQUE(patient_id, policy_number),
    CONSTRAINT insurance_coverage_valid CHECK (coverage_percentage IS NULL OR (coverage_percentage >= 0 AND coverage_percentage <= 100))
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_insurance_patient_id ON public.insurance(patient_id);
CREATE INDEX IF NOT EXISTS idx_insurance_provider ON public.insurance(provider);
CREATE INDEX IF NOT EXISTS idx_insurance_policy_number ON public.insurance(policy_number);
CREATE INDEX IF NOT EXISTS idx_insurance_expiry_date ON public.insurance(expiry_date);

-- ========================================
-- PAYMENTS TABLE
-- ========================================
-- Stores payment records for patients
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    type VARCHAR(100) NOT NULL, -- Consultation, Treatment, Surgery, etc.
    total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
    paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    remaining_amount DECIMAL(10,2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
    status VARCHAR(50) DEFAULT 'pending', -- pending, paid, overdue, cancelled
    method VARCHAR(50), -- cash, card, insurance, bank_transfer
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT payments_status_valid CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
    CONSTRAINT payments_amounts_positive CHECK (total_amount > 0),
    CONSTRAINT payments_paid_not_exceed_total CHECK (paid_amount <= total_amount)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_payments_patient_id ON public.payments(patient_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments(date);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_type ON public.payments(type);

-- ========================================
-- DENTAL TREATMENTS TABLE
-- ========================================
-- Stores dental treatment records for patients
CREATE TABLE IF NOT EXISTS public.dental_treatments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    tooth_number INTEGER CHECK (tooth_number >= 11 AND tooth_number <= 48), -- Universal tooth numbering system
    treatment_type VARCHAR(255) NOT NULL, -- Filling, Crown, Root Canal, Extraction, etc.
    treatment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT dental_treatments_valid_tooth CHECK (
        tooth_number IS NULL OR
        (tooth_number >= 11 AND tooth_number <= 18) OR -- Upper right
        (tooth_number >= 21 AND tooth_number <= 28) OR -- Upper left
        (tooth_number >= 31 AND tooth_number <= 38) OR -- Lower left
        (tooth_number >= 41 AND tooth_number <= 48)    -- Lower right
    )
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_dental_treatments_patient_id ON public.dental_treatments(patient_id);
CREATE INDEX IF NOT EXISTS idx_dental_treatments_tooth_number ON public.dental_treatments(tooth_number);
CREATE INDEX IF NOT EXISTS idx_dental_treatments_date ON public.dental_treatments(treatment_date);
CREATE INDEX IF NOT EXISTS idx_dental_treatments_type ON public.dental_treatments(treatment_type);

-- ========================================
-- DOCUMENTS TABLE
-- ========================================
-- Stores document references for patients (contracts, consents, etc.)
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    document_name VARCHAR(255) NOT NULL,
    document_type VARCHAR(100), -- Contract, Consent, Report, etc.
    document_url TEXT NOT NULL, -- URL to stored document
    date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT documents_url_valid CHECK (document_url ~ '^https?://'),
    CONSTRAINT documents_name_length CHECK (char_length(document_name) >= 1)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_documents_patient_id ON public.documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_documents_type ON public.documents(document_type);
CREATE INDEX IF NOT EXISTS idx_documents_date ON public.documents(date);

-- ========================================
-- RADIOLOGY IMAGES TABLE
-- ========================================
-- Stores radiology image references for patients
CREATE TABLE IF NOT EXISTS public.radiology_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL, -- URL to stored image
    image_type VARCHAR(100), -- X-Ray, Panoramic, CBCT, etc.
    description TEXT,
    date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT radiology_images_url_valid CHECK (image_url ~ '^https?://')
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_radiology_images_patient_id ON public.radiology_images(patient_id);
CREATE INDEX IF NOT EXISTS idx_radiology_images_type ON public.radiology_images(image_type);
CREATE INDEX IF NOT EXISTS idx_radiology_images_date ON public.radiology_images(date);

-- ========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================
-- Enable RLS on all tables
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dental_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radiology_images ENABLE ROW LEVEL SECURITY;

-- ========================================
-- SAMPLE DATA (Optional)
-- ========================================
-- Uncomment the following section if you want to add sample data for testing

/*
-- Sample patient
INSERT INTO public.patients (first_name, last_name, email, phone, date_of_birth) VALUES
('Jean', 'Dupont', 'jean.dupont@email.com', '+33123456789', '1985-03-15');

-- Sample appointment
INSERT INTO public.appointments (patient_id, date, time, type, status)
SELECT p.id, CURRENT_DATE + INTERVAL '7 days', '14:30', 'Consultation', 'scheduled'
FROM public.patients p WHERE p.email = 'jean.dupont@email.com';

-- Sample payment
INSERT INTO public.payments (patient_id, type, total_amount, paid_amount, status)
SELECT p.id, 'Consultation', 85.00, 85.00, 'paid'
FROM public.patients p WHERE p.email = 'jean.dupont@email.com';
*/

-- ========================================
-- FUNCTIONS AND TRIGGERS
-- ========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON public.patients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_insurance_updated_at BEFORE UPDATE ON public.insurance FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_dental_treatments_updated_at BEFORE UPDATE ON public.dental_treatments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- COMMENTS FOR DOCUMENTATION
-- ========================================

COMMENT ON TABLE public.patients IS 'Stores patient demographic and medical information';
COMMENT ON TABLE public.appointments IS 'Manages patient appointments and scheduling';
COMMENT ON TABLE public.insurance IS 'Tracks patient insurance information and coverage';
COMMENT ON TABLE public.payments IS 'Records financial transactions and payment status';
COMMENT ON TABLE public.dental_treatments IS 'Documents dental treatments and procedures performed';
COMMENT ON TABLE public.documents IS 'Stores references to patient documents and files';
COMMENT ON TABLE public.radiology_images IS 'Manages radiology images and diagnostic records';

-- ========================================
-- SUCCESS MESSAGE
-- ========================================
-- If you see this message, all tables have been created successfully!
SELECT '🎉 GrinAid Database Schema Created Successfully!' as status;
