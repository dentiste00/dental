-- ========================================
-- GrinAid Dental Application - RLS Policies
-- ========================================
-- Row Level Security policies for dental management system
-- Execute this script in Supabase SQL Editor AFTER creating tables

-- ========================================
-- ENABLE RLS ON ALL TABLES (if not already enabled)
-- ========================================

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dental_treatments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radiology_images ENABLE ROW LEVEL SECURITY;

-- ========================================
-- PATIENTS TABLE POLICIES
-- ========================================

-- Allow authenticated users to view all patients (for now - can be restricted later)
CREATE POLICY "Allow authenticated users to view patients" ON public.patients
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert new patients
CREATE POLICY "Allow authenticated users to insert patients" ON public.patients
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update patients
CREATE POLICY "Allow authenticated users to update patients" ON public.patients
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete patients
CREATE POLICY "Allow authenticated users to delete patients" ON public.patients
    FOR DELETE USING (auth.role() = 'authenticated');

-- ========================================
-- APPOINTMENTS TABLE POLICIES
-- ========================================

-- Allow authenticated users to view all appointments
CREATE POLICY "Allow authenticated users to view appointments" ON public.appointments
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert new appointments
CREATE POLICY "Allow authenticated users to insert appointments" ON public.appointments
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update appointments
CREATE POLICY "Allow authenticated users to update appointments" ON public.appointments
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete appointments
CREATE POLICY "Allow authenticated users to delete appointments" ON public.appointments
    FOR DELETE USING (auth.role() = 'authenticated');

-- ========================================
-- INSURANCE TABLE POLICIES
-- ========================================

-- Allow authenticated users to view all insurance records
CREATE POLICY "Allow authenticated users to view insurance" ON public.insurance
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert new insurance records
CREATE POLICY "Allow authenticated users to insert insurance" ON public.insurance
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update insurance records
CREATE POLICY "Allow authenticated users to update insurance" ON public.insurance
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete insurance records
CREATE POLICY "Allow authenticated users to delete insurance" ON public.insurance
    FOR DELETE USING (auth.role() = 'authenticated');

-- ========================================
-- PAYMENTS TABLE POLICIES
-- ========================================

-- Allow authenticated users to view all payments
CREATE POLICY "Allow authenticated users to view payments" ON public.payments
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert new payments
CREATE POLICY "Allow authenticated users to insert payments" ON public.payments
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update payments
CREATE POLICY "Allow authenticated users to update payments" ON public.payments
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete payments
CREATE POLICY "Allow authenticated users to delete payments" ON public.payments
    FOR DELETE USING (auth.role() = 'authenticated');

-- ========================================
-- DENTAL TREATMENTS TABLE POLICIES
-- ========================================

-- Allow authenticated users to view all dental treatments
CREATE POLICY "Allow authenticated users to view dental_treatments" ON public.dental_treatments
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert new dental treatments
CREATE POLICY "Allow authenticated users to insert dental_treatments" ON public.dental_treatments
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update dental treatments
CREATE POLICY "Allow authenticated users to update dental_treatments" ON public.dental_treatments
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete dental treatments
CREATE POLICY "Allow authenticated users to delete dental_treatments" ON public.dental_treatments
    FOR DELETE USING (auth.role() = 'authenticated');

-- ========================================
-- DOCUMENTS TABLE POLICIES
-- ========================================

-- Allow authenticated users to view all documents
CREATE POLICY "Allow authenticated users to view documents" ON public.documents
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert new documents
CREATE POLICY "Allow authenticated users to insert documents" ON public.documents
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update documents
CREATE POLICY "Allow authenticated users to update documents" ON public.documents
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete documents
CREATE POLICY "Allow authenticated users to delete documents" ON public.documents
    FOR DELETE USING (auth.role() = 'authenticated');

-- ========================================
-- RADIOLOGY IMAGES TABLE POLICIES
-- ========================================

-- Allow authenticated users to view all radiology images
CREATE POLICY "Allow authenticated users to view radiology_images" ON public.radiology_images
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert new radiology images
CREATE POLICY "Allow authenticated users to insert radiology_images" ON public.radiology_images
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update radiology images
CREATE POLICY "Allow authenticated users to update radiology_images" ON public.radiology_images
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete radiology images
CREATE POLICY "Allow authenticated users to delete radiology_images" ON public.radiology_images
    FOR DELETE USING (auth.role() = 'authenticated');

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

SELECT '🎉 RLS Policies Created Successfully!' as status;

-- ========================================
-- OPTIONAL: VIEW CURRENT POLICIES
-- ========================================

-- Uncomment the following line to see all current policies:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual FROM pg_policies WHERE schemaname = 'public';
