import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';

export const router = Router();
router.use(authOptional());

// GET /api/treatments?patientId=...
router.get('/', async (req, res) => {
  const patientId = req.query.patientId as string | undefined;
  if (!patientId) return res.status(400).json({ error: 'patientId is required' });
  const list = await prisma.dental_treatments.findMany({
    where: { patient_id: patientId },
    orderBy: [{ treatment_date: 'desc' }, { created_at: 'desc' }],
    take: 1000,
  });
  res.json(list);
});

const upsertSchema = z.object({
  id: z.string().optional(),
  patient_id: z.string(),
  tooth_number: z.number().int(),
  treatment_type: z.string(),
  treatment_date: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  price: z.coerce.number().nullable().optional(),
  amount_paid: z.coerce.number().nullable().optional(),
  remaining_amount: z.coerce.number().nullable().optional(),
  status: z.string().nullable().optional(),
});

// POST /api/treatments
router.post('/', async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const data = parsed.data as any;
  if (data.id) {
    const upserted = await prisma.dental_treatments.upsert({
      where: { id: data.id },
      create: data,
      update: {
        tooth_number: data.tooth_number,
        treatment_type: data.treatment_type,
        treatment_date: data.treatment_date,
        notes: data.notes,
        price: data.price,
        amount_paid: data.amount_paid,
        remaining_amount: data.remaining_amount,
        status: data.status,
        updated_at: new Date(),
      },
    });
    return res.status(201).json(upserted);
  } else {
    const created = await prisma.dental_treatments.create({ data });
    return res.status(201).json(created);
  }
});

// PUT /api/treatments/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = upsertSchema.omit({ patient_id: true }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const updated = await prisma.dental_treatments.update({ where: { id }, data: parsed.data as any });
  res.json(updated);
});

// DELETE /api/treatments/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.dental_treatments.delete({ where: { id } });
    res.status(204).end();
  } catch (error: any) {
    // Si le traitement n'existe pas (erreur P2025), retourner 204 quand même (idempotence)
    if (error.code === 'P2025') {
      res.status(204).end();
    } else {
      console.error('Erreur lors de la suppression du traitement:', error);
      res.status(500).json({ error: 'Erreur lors de la suppression du traitement' });
    }
  }
});
