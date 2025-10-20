import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';

export const router = Router();
router.use(authOptional());

// GET /api/fdi?patientId=...
router.get('/', async (req, res) => {
  try {
    const patientId = req.query.patientId as string | undefined;
    if (!patientId) return res.status(400).json({ error: 'patientId is required' });
    const list = await prisma.fdi_diagnoses.findMany({
      where: { patient_id: patientId },
      orderBy: [{ created_at: 'desc' }],
      take: 1000,
    });
    res.json(list);
  } catch (err: any) {
    console.error('[fdi] list failed:', err);
    res.status(500).json({ error: 'FDI list failed', details: err?.message });
  }
});

const upsertSchema = z.object({
  patient_id: z.string(),
  tooth_number: z.string(),
  tooth_type: z.string(),
  position: z.string(),
  diagnosis: z.string(),
  treatments: z.array(z.string()),
  duration: z.number().int(),
  priority: z.string(),
  cost: z.number().optional().nullable(),
  notes: z.string().optional().nullable(),
  date: z.string().optional().nullable(),
});

// POST /api/fdi
router.post('/', async (req, res) => {
  try {
    const parsed = upsertSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const created = await prisma.fdi_diagnoses.create({ data: parsed.data as any });
    res.status(201).json(created);
  } catch (err: any) {
    console.error('[fdi] create failed:', err);
    res.status(500).json({ error: 'FDI create failed', details: err?.message });
  }
});

// PUT /api/fdi/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const parsed = upsertSchema.omit({ patient_id: true }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const updated = await prisma.fdi_diagnoses.update({ where: { id }, data: parsed.data as any });
    res.json(updated);
  } catch (err: any) {
    console.error('[fdi] update failed:', err);
    res.status(500).json({ error: 'FDI update failed', details: err?.message });
  }
});

// DELETE /api/fdi/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.fdi_diagnoses.delete({ where: { id } });
    res.status(204).end();
  } catch (err: any) {
    // Si le diagnostic n'existe pas (erreur P2025), retourner 204 quand même (idempotence)
    if (err.code === 'P2025') {
      res.status(204).end();
    } else {
      console.error('[fdi] delete failed:', err);
      res.status(500).json({ error: 'FDI delete failed', details: err?.message });
    }
  }
});
