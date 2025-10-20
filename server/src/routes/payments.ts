import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';

export const router = Router();
router.use(authOptional());

// GET /api/payments?patientId=...
router.get('/', async (req, res) => {
  const patientId = req.query.patientId as string | undefined;
  const where = patientId ? { patient_id: patientId } : undefined;
  const list = await prisma.payments.findMany({
    where,
    orderBy: { date: 'desc' },
    take: 1000,
  });
  res.json(list);
});

const upsertSchema = z.object({
  patient_id: z.string(),
  date: z.string(),
  total_amount: z.coerce.number(),
  paid_amount: z.coerce.number(),
  remaining_amount: z.coerce.number().nullable().optional(),
  method: z.string().nullable().optional(),
  type: z.string(),
  status: z.string(),
  notes: z.string().nullable().optional(),
});

// POST /api/payments
router.post('/', async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const created = await prisma.payments.create({ data: parsed.data as any });
  res.status(201).json(created);
});

// PUT /api/payments/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = upsertSchema.omit({ patient_id: true }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const updated = await prisma.payments.update({ where: { id }, data: parsed.data as any });
  res.json(updated);
});

// DELETE /api/payments/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.payments.delete({ where: { id } });
    res.status(204).end();
  } catch (error: any) {
    // Si le paiement n'existe pas (erreur P2025), retourner 204 quand même (idempotence)
    if (error.code === 'P2025') {
      res.status(204).end();
    } else {
      console.error('Erreur lors de la suppression du paiement:', error);
      res.status(500).json({ error: 'Erreur lors de la suppression du paiement' });
    }
  }
});
