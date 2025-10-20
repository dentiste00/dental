-- Script pour vider toute la base de données DentalPro
-- ⚠️  ATTENTION: Ceci supprimera TOUTES les données !

-- Désactiver temporairement les contraintes FK
SET session_replication_role = replica;

-- Vider toutes les tables dans l'ordre
TRUNCATE TABLE global_plan_labels CASCADE;
TRUNCATE TABLE fdi_diagnoses CASCADE;
TRUNCATE TABLE documents CASCADE;
TRUNCATE TABLE insurance CASCADE;
TRUNCATE TABLE dental_treatments CASCADE;
TRUNCATE TABLE payments CASCADE;
TRUNCATE TABLE appointments CASCADE;
TRUNCATE TABLE patients CASCADE;

-- Réactiver les contraintes FK
SET session_replication_role = DEFAULT;

-- Message de confirmation
SELECT 'Base de données vidée avec succès !' as message;
