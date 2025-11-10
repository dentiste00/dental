import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';
// no Prisma type imports needed here

export const router = Router();
router.use(authOptional());

// --- History helpers ---
const computeDiff = (before: any, after: any) => {
  const diff: Record<string, { before: any; after: any }> = {};
  const fields = ['price', 'amount_paid', 'remaining_amount', 'status', 'notes', 'treatment_date'];
  for (const field of fields) {
    const beforeVal = before ? (before as any)[field] ?? null : null;
    const afterVal = after ? (after as any)[field] ?? null : null;
    if (JSON.stringify(beforeVal) !== JSON.stringify(afterVal)) {
      diff[field] = { before: beforeVal, after: afterVal };
    }
  }
  return diff;
};

const sanitizeTreatment = (row: any) => {
  if (!row) return null;
  return {
    ...row,
    price: row.price != null ? Number(row.price) : null,
    amount_paid: row.amount_paid != null ? Number(row.amount_paid) : null,
    remaining_amount: row.remaining_amount != null ? Number(row.remaining_amount) : null,
  };
};

const logHistory = async (
  treatmentId: string,
  patientId: string,
  action: 'created' | 'updated' | 'deleted',
  before: any,
  after: any,
) => {
  const payload = {
    before: before ?? null,
    after: after ?? null,
    diff: computeDiff(before, after),
  };

  await prisma.treatment_payment_history.create({
    data: {
      treatment_id: treatmentId,
      patient_id: patientId,
      action,
      changes: payload,
    },
  });
};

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

// GET /api/treatments/:id/history
router.get('/:id/history', async (req, res) => {
  const { id } = req.params;
  const history = await prisma.treatment_payment_history.findMany({
    where: { treatment_id: id },
    orderBy: { created_at: 'desc' },
    take: 200,
  });
  const serialized = history.map((entry: any) => ({
    ...entry,
    created_at: entry.created_at instanceof Date ? entry.created_at.toISOString() : (entry.created_at as any),
  }));
  res.json(serialized);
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
    const existing = await prisma.dental_treatments.findUnique({ where: { id: data.id } });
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
    try {
      await logHistory(
        upserted.id,
        upserted.patient_id,
        existing ? 'updated' : 'created',
        sanitizeTreatment(existing),
        sanitizeTreatment(upserted),
      );
    } catch (e) {
      // best-effort logging
    }
    return res.status(201).json(upserted);
  } else {
    const created = await prisma.dental_treatments.create({ data });
    try {
      await logHistory(created.id, created.patient_id, 'created', null, sanitizeTreatment(created));
    } catch {}
    return res.status(201).json(created);
  }
});

// PUT /api/treatments/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = upsertSchema.omit({ patient_id: true }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const existing = await prisma.dental_treatments.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Treatment not found' });
  const updated = await prisma.dental_treatments.update({ where: { id }, data: parsed.data as any });
  try {
    await logHistory(
      updated.id,
      updated.patient_id,
      'updated',
      sanitizeTreatment(existing),
      sanitizeTreatment(updated),
    );
  } catch {}
  res.json(updated);
});

// DELETE /api/treatments/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.dental_treatments.findUnique({ where: { id } });
    await prisma.dental_treatments.delete({ where: { id } });
    if (existing) {
      try {
        await logHistory(existing.id, existing.patient_id, 'deleted', sanitizeTreatment(existing), null);
      } catch {}
    }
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
