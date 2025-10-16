import { Router } from 'express';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';
import { createPresignedPutUrl } from '../storage/s3';

export const router = Router();
router.use(authOptional());

const presignSchema = z.object({
  patientId: z.string().min(1),
  filename: z.string().min(1),
  contentType: z.string().min(1).optional(),
});

// GET /api/uploads/presign?patientId=...&filename=...&contentType=image/png
router.get('/presign', async (req, res) => {
  const parsed = presignSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { patientId, filename, contentType } = parsed.data;
  const timestamp = Date.now();
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `${patientId}/${timestamp}_${safeName}`;

  const url = await createPresignedPutUrl({ key, contentType });

  const publicBase = process.env.S3_PUBLIC_BASE;
  const publicUrl = publicBase ? `${publicBase}/${key}` : undefined;

  res.json({ url, key, publicUrl });
});
