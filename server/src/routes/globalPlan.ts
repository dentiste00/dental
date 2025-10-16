import { Router } from 'express';
import { prisma } from '../db';
import { z } from 'zod';

export const router = Router();

// GET /api/global-plan?patientId=...
router.get('/', async (req, res) => {
  try {
    const patientId = req.query.patientId as string | undefined;
    if (!patientId) return res.status(400).json({ error: 'patientId is required' });
    const row = await prisma.global_plan_labels.findUnique({ where: { patient_id: patientId } });
    res.json({ label: row?.label ?? null, patient_id: patientId, updated_at: row?.updated_at ?? null });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || 'Failed to load global plan label' });
  }
});

const upsertSchema = z.object({
  patient_id: z.string(),
  label: z.string().trim().min(1),
});

// PUT /api/global-plan  { patient_id, label }
router.put('/', async (req, res) => {
  try {
    const parsed = upsertSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { patient_id, label } = parsed.data;
    const row = await prisma.global_plan_labels.upsert({
      where: { patient_id },
      update: { label },
      create: { patient_id, label },
    });
    res.json(row);
  } catch (e: any) {
    res.status(500).json({ error: e?.message || 'Failed to save global plan label' });
  }
});
