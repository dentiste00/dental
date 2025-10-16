import { Router } from 'express';
import { prisma } from '../db';
import { authOptional } from '../middleware/auth';
import { z } from 'zod';

export const router = Router();

// All routes require auth
router.use(authOptional());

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
  const { id } = req.params;
  const patient = await prisma.patients.findUnique({ where: { id }, include: { insurance: true } });
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  res.json(patient);
});

const upsertSchema = z.object({
  first_name: z.string(),
  last_name: z.string(),
  email: z.string().email().nullable().optional(),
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
  const created = await prisma.patients.create({ data: parsed.data });
  res.status(201).json(created);
});

// PUT /api/patients/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const updated = await prisma.patients.update({ where: { id }, data: parsed.data });
  res.json(updated);
});

// DELETE /api/patients/:id (hard delete; consider soft delete later)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  await prisma.patients.delete({ where: { id } });
  res.status(204).end();
});
