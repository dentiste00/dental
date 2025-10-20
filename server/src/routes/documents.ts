import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';

const bucket = process.env.S3_BUCKET as string;
const s3 = new S3Client({ region: process.env.AWS_REGION || 'eu-west-1' });

export const router = Router();
router.use(authOptional());

// GET /api/documents?patientId=...
router.get('/', async (req, res) => {
  const patientId = req.query.patientId as string | undefined;
  if (!patientId) return res.status(400).json({ error: 'patientId is required' });
  const docs = await prisma.documents.findMany({
    where: { patient_id: patientId },
    orderBy: { date: 'desc' },
    take: 500,
  });
  res.json(docs);
});

const createSchema = z.object({
  patient_id: z.string(),
  document_name: z.string(),
  date: z.string(),
  document_type: z.string().nullable().optional(),
  document_url: z.string().url().optional(),
});

// POST /api/documents (after successful S3 upload)
router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const created = await prisma.documents.create({ data: parsed.data });
  res.status(201).json(created);
});

// DELETE /api/documents/:id?key=... (optional key to delete from S3)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const key = req.query.key as string | undefined;
  try {
    if (key && bucket) {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }
  } catch (e) {
    // Log but continue to remove DB row
    console.warn('[documents] S3 delete failed:', e);
  }
  
  try {
    await prisma.documents.delete({ where: { id } });
    res.status(204).end();
  } catch (error: any) {
    // Si le document n'existe pas (erreur P2025), retourner 204 quand même (idempotence)
    if (error.code === 'P2025') {
      res.status(204).end();
    } else {
      console.error('Erreur lors de la suppression du document:', error);
      res.status(500).json({ error: 'Erreur lors de la suppression du document' });
    }
  }
});
