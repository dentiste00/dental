import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand, type ListObjectsV2CommandOutput } from '@aws-sdk/client-s3';

export const router = Router();

// All routes require auth
router.use(authOptional());

// S3 cleanup helpers
const S3_BUCKET = process.env.S3_BUCKET as string | undefined;
const AWS_REGION = process.env.AWS_REGION || 'eu-west-1';
const s3 = new S3Client({ region: AWS_REGION });

async function deleteAllS3ObjectsWithPrefix(prefix: string) {
  if (!S3_BUCKET) return;
  let continuationToken: string | undefined = undefined;
  do {
    const listRes: ListObjectsV2CommandOutput = await s3.send(new ListObjectsV2Command({
      Bucket: S3_BUCKET,
      Prefix: prefix,
      ContinuationToken: continuationToken,
    }));
    const contents = listRes.Contents ?? [];
    const keys: string[] = contents
      .map((obj) => obj.Key)
      .filter((k): k is string => Boolean(k));
    if (keys.length > 0) {
      // Delete in batches of 1000 (S3 limit)
      for (let i = 0; i < keys.length; i += 1000) {
        const batch = keys.slice(i, i + 1000);
        await s3.send(new DeleteObjectsCommand({
          Bucket: S3_BUCKET,
          Delete: { Objects: batch.map((k) => ({ Key: k })), Quiet: true },
        }));
      }
    }
    continuationToken = listRes.IsTruncated ? listRes.NextContinuationToken : undefined;
  } while (continuationToken);
}

// GET /api/patients?search=
router.get('/', async (req, res) => {
  try {
    const search = (req.query.search as string) || '';
    const patients = await prisma.patients.findMany({
      where: search
        ? {
            OR: [
              { first_name: { contains: search, mode: 'insensitive' } },
              { last_name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { created_at: 'desc' },
      take: 100,
    });
    res.json(patients);
  } catch (err: any) {
    console.error('[patients] list failed:', err);
    res.status(500).json({ error: 'Patients query failed', details: err?.message });
  }
});

// GET /api/patients/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const patient = await prisma.patients.findUnique({ where: { id }, include: { insurance: true } });
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    res.json(patient);
  } catch (err: any) {
    console.error('[patients] get by id failed:', err);
    res.status(500).json({ error: 'Patients get failed', details: err?.message });
  }
});

const upsertSchema = z.object({
  // Rendre les noms optionnels côté API et définir des valeurs par défaut côté serveur
  first_name: z.string().optional().nullable(),
  last_name: z.string().optional().nullable(),
  // Assouplir la validation email: accepter n'importe quelle chaîne ou null
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  cin: z.string().nullable().optional(),
  date_of_birth: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  blood_type: z.string().nullable().optional(),
  allergies: z.string().nullable().optional(),
  medical_history: z.string().nullable().optional(),
  emergency_contact: z.string().nullable().optional(),
  emergency_phone: z.string().nullable().optional(),
});

// POST /api/patients
router.post('/', async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const data = parsed.data as any;
  const firstName = (data.first_name ?? '').toString().trim();
  const lastName = (data.last_name ?? '').toString().trim();
  const safeData = {
    ...data,
    first_name: firstName || 'Patient',
    last_name: lastName || 'Inconnu',
  };

  const created = await prisma.patients.create({ data: safeData });
  res.status(201).json(created);
});

// PUT /api/patients/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const incoming = parsed.data as any;
  const updateData: any = { ...incoming };

  if ('first_name' in updateData) {
    const v = (updateData.first_name ?? '').toString().trim();
    updateData.first_name = v || 'Patient';
  }
  if ('last_name' in updateData) {
    const v = (updateData.last_name ?? '').toString().trim();
    updateData.last_name = v || 'Inconnu';
  }

  const updated = await prisma.patients.update({ where: { id }, data: updateData });
  res.json(updated);
});

// DELETE /api/patients/:id (hard delete; consider soft delete later)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    // 1) Try to remove all S3 objects for this patient (best-effort)
    try {
      // Our upload keys are shaped like `${patientId}/timestamp_filename.ext`
      await deleteAllS3ObjectsWithPrefix(`${id}/`);
    } catch (e) {
      console.warn('[patients] Failed to purge S3 objects for patient', id, e);
    }

    // 2) Delete the patient row. Prisma relations use onDelete: Cascade to remove dependents
    await prisma.patients.delete({ where: { id } });
    res.status(204).end();
  } catch (error: any) {
    // Si le patient n'existe pas (erreur P2025), retourner 204 quand même (idempotence)
    if (error.code === 'P2025') {
      console.log(`[patients] Patient ${id} already deleted or not found`);
      res.status(204).end();
    } else {
      console.error('[patients] Delete failed:', {
        patientId: id,
        errorCode: error.code,
        errorMessage: error.message,
        error: error
      });
      
      // Retourner un message d'erreur détaillé
      const errorMessage = error.code === 'P2003' 
        ? 'Impossible de supprimer le patient: des enregistrements liés existent encore'
        : error.message || 'Erreur lors de la suppression du patient';
      
      res.status(500).json({ 
        error: errorMessage,
        code: error.code,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
});
