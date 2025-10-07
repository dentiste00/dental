#!/usr/bin/env python3
import os
import sys
from supabase import create_client, Client
from dotenv import load_dotenv

# Charger les variables d'environnement
load_dotenv()

# Configuration Supabase
SUPABASE_URL = os.getenv('NEXT_PUBLIC_SUPABASE_URL')
SUPABASE_SERVICE_ROLE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    print("Erreur: Variables d'environnement manquantes")
    print("Assurez-vous d'avoir NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans votre .env")
    sys.exit(1)

# Créer le client Supabase
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

def create_fdi_diagnoses_table():
    """Créer la table fdi_diagnoses"""
    sql = """
    CREATE TABLE IF NOT EXISTS fdi_diagnoses (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
        tooth_number TEXT NOT NULL,
        tooth_type TEXT NOT NULL,
        position TEXT NOT NULL,
        diagnosis TEXT NOT NULL,
        treatments TEXT[] NOT NULL,
        duration INTEGER NOT NULL,
        priority TEXT NOT NULL,
        cost DECIMAL NOT NULL,
        notes TEXT,
        date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    """

    try:
        # Exécuter le SQL
        result = supabase.rpc('execute_sql', {'sql': sql})
        print("Table fdi_diagnoses créée avec succès!")
        return True
    except Exception as e:
        print(f"Erreur lors de la création de la table: {e}")
        return False

def enable_rls():
    """Activer RLS sur la table"""
    sql = """
    ALTER TABLE fdi_diagnoses ENABLE ROW LEVEL SECURITY;
    """

    try:
        result = supabase.rpc('execute_sql', {'sql': sql})
        print("RLS activé sur la table fdi_diagnoses!")
        return True
    except Exception as e:
        print(f"Erreur lors de l'activation de RLS: {e}")
        return False

def create_policies():
    """Créer les politiques RLS"""
    policies = [
        """
        CREATE POLICY "Users can view own fdi diagnoses" ON fdi_diagnoses
        FOR SELECT USING (
            patient_id IN (
                SELECT id FROM patients WHERE user_id = auth.uid()
            )
        );
        """,
        """
        CREATE POLICY "Users can insert own fdi diagnoses" ON fdi_diagnoses
        FOR INSERT WITH CHECK (
            patient_id IN (
                SELECT id FROM patients WHERE user_id = auth.uid()
            )
        );
        """,
        """
        CREATE POLICY "Users can update own fdi diagnoses" ON fdi_diagnoses
        FOR UPDATE USING (
            patient_id IN (
                SELECT id FROM patients WHERE user_id = auth.uid()
            )
        );
        """,
        """
        CREATE POLICY "Users can delete own fdi diagnoses" ON fdi_diagnoses
        FOR DELETE USING (
            patient_id IN (
                SELECT id FROM patients WHERE user_id = auth.uid()
            )
        );
        """
    ]

    for i, policy in enumerate(policies, 1):
        try:
            result = supabase.rpc('execute_sql', {'sql': policy})
            print(f"Politique RLS {i} créée avec succès!")
        except Exception as e:
            print(f"Erreur lors de la création de la politique RLS {i}: {e}")
            return False

    return True

if __name__ == "__main__":
    print("Création de la table fdi_diagnoses...")

    if create_fdi_diagnoses_table():
        print("✓ Table créée")

        if enable_rls():
            print("✓ RLS activé")

            if create_policies():
                print("✓ Politiques RLS créées")
                print("Configuration terminée avec succès!")
            else:
                print("✗ Échec de la création des politiques RLS")
        else:
            print("✗ Échec de l'activation de RLS")
    else:
        print("✗ Échec de la création de la table")
