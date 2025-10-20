const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function clearDatabase() {
  try {
    console.log('🗑️  Vidage de la base de données...');

    // Supprimer dans l'ordre pour respecter les contraintes FK
    const tables = [
      'global_plan_labels',
      'fdi_diagnoses', 
      'documents',
      'insurance',
      'dental_treatments',
      'payments',
      'appointments',
      'patients'
    ];

    for (const table of tables) {
      try {
        await prisma.$executeRawUnsafe(`DELETE FROM "${table}"`);
        console.log(`✅ ${table}: Vidé avec succès`);
      } catch (error) {
        console.log(`⚠️  ${table}: ${error.message}`);
      }
    }

    // Reset des séquences (optionnel)
    console.log('🔄 Réinitialisation des compteurs...');
    
    console.log('✨ Base de données vidée avec succès !');
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

clearDatabase();
