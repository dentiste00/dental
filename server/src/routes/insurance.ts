import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';

export const router = Router();
router.use(authOptional());

// GET /api/insurance?patientId=...
router.get('/', async (req, res) => {
  try {
    const patientId = req.query.patientId as string | undefined;
    if (!patientId) return res.status(400).json({ error: 'patientId is required' });
    const list = await prisma.insurance.findMany({
      where: { patient_id: patientId },
      take: 10,
      orderBy: { created_at: 'desc' },
    });
    res.json(list);
  } catch (err: any) {
    console.error('[insurance] list failed:', err);
    res.status(500).json({ error: 'Insurance list failed', details: err?.message });
  }
});

const createSchema = z.object({
  patient_id: z.string(),
  provider: z.string(),
  policy_number: z.string().optional().nullable(),
});

// POST /api/insurance
router.post('/', async (req, res) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const created = await prisma.insurance.create({ data: parsed.data });
    res.status(201).json(created);
  } catch (err: any) {
    console.error('[insurance] create failed:', err);
    res.status(500).json({ error: 'Insurance create failed', details: err?.message });
  }
});

// PUT /api/insurance/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const schema = createSchema.omit({ patient_id: true }).extend({
      provider: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const updated = await prisma.insurance.update({ where: { id }, data: parsed.data });
    res.json(updated);
  } catch (err: any) {
    console.error('[insurance] update failed:', err);
    res.status(500).json({ error: 'Insurance update failed', details: err?.message });
  }
});
