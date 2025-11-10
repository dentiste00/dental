import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';

export const router = Router();
router.use(authOptional());

// GET /api/appointments?patientId=... (list by patient)
router.get('/', async (req, res) => {
  try {
    const patientId = req.query.patientId as string | undefined;
    const date = req.query.date as string | undefined;
    const statusesRaw = (req.query.statuses as string | undefined) || '';
    const statuses = statusesRaw
      ? statusesRaw.split(',').map(s => s.trim()).filter(Boolean)
      : undefined;

    const where: any = {};
    if (patientId) where.patient_id = patientId;
    if (date) where.date = date;
    if (statuses && statuses.length) where.status = { in: statuses };
    const list = await prisma.appointments.findMany({
      where: Object.keys(where).length ? where : undefined,
      orderBy: [{ date: 'desc' }, { time: 'desc' }],
      include: {
        lateness_records: { orderBy: { recorded_at: 'desc' } }
      },
      take: 1000,
    });
    res.json(list);
  } catch (err: any) {
    console.error('[appointments] list failed:', err);
    res.status(500).json({ error: 'Appointments query failed', details: err?.message });
  }
});

const upsertSchema = z.object({
  patient_id: z.string(),
  date: z.string(),
  time: z.string(),
  type: z.string(),
  status: z.string(),
  notes: z.string().nullable().optional(),
});

// POST /api/appointments
router.post('/', async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const created = await prisma.appointments.create({ data: parsed.data });
  res.status(201).json(created);
});

// POST /api/appointments/:id/lateness
const latenessSchema = z.object({ minutes: z.number().int().min(1).max(240), notes: z.string().optional() });
router.post('/:id/lateness', async (req, res) => {
  const { id } = req.params;
  const parsed = latenessSchema.safeParse({
    minutes: typeof req.body?.minutes === 'string' ? Number(req.body.minutes) : req.body?.minutes,
    notes: req.body?.notes,
  });
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload' });
  try {
    const appt = await prisma.appointments.findUnique({ where: { id } });
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    const record = await prisma.lateness_records.create({
      data: {
        patient_id: appt.patient_id,
        appointment_id: appt.id,
        minutes: parsed.data.minutes,
        notes: parsed.data.notes || null,
      }
    });
    res.status(201).json(record);
  } catch (e: any) {
    console.error('[appointments] lateness create failed:', e);
    res.status(500).json({ error: 'Failed to record lateness' });
  }
});

// PUT /api/appointments/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = upsertSchema.omit({ patient_id: true }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const updated = await prisma.appointments.update({ where: { id }, data: parsed.data });
  res.json(updated);
});

// DELETE /api/appointments/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.appointments.delete({ where: { id } });
    res.status(204).end();
  } catch (error: any) {
    // Si le rendez-vous n'existe pas (erreur P2025), retourner 204 quand même (idempotence)
    if (error.code === 'P2025') {
      res.status(204).end();
    } else {
      console.error('Erreur lors de la suppression du rendez-vous:', error);
      res.status(500).json({ error: 'Erreur lors de la suppression du rendez-vous' });
    }
  }
});
