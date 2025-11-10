import { Router } from 'express';
import { prisma } from '../db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { authMiddleware, authOptional } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const TOKEN_TTL = 60 * 60 * 24 * 7; // 7 days

const envMode = (process.env.NODE_ENV || '').toLowerCase();
const isDevMode = envMode === 'development';

const cookieSameSite = (() => {
  const raw = (process.env.COOKIE_SAMESITE || '').toLowerCase();
  if (['lax', 'strict', 'none'].includes(raw)) return raw as 'lax' | 'strict' | 'none';
  // En dev local (proxy Vite) on peut rester en Lax, sinon None pour autoriser Netlify -> Koyeb.
  return isDevMode ? 'lax' : 'none';
})();

const cookieSecure = (() => {
  const raw = process.env.COOKIE_SECURE;
  if (typeof raw === 'string') {
    const normalized = raw.toLowerCase();
    return ['1', 'true', 'yes', 'on'].includes(normalized);
  }
  return !isDevMode;
})();

const cookieDomain = process.env.COOKIE_DOMAIN || undefined;

const buildCookieOptions = (withMaxAge = false) => {
  const base = {
    httpOnly: true,
    sameSite: cookieSameSite,
    secure: cookieSecure,
    path: '/',
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  } as const;
  return withMaxAge ? { ...base, maxAge: TOKEN_TTL * 1000 } : base;
};

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Champs invalides' });
  const inputUsername = String(parsed.data.username || '').trim();
  const inputPassword = String(parsed.data.password || '');

  const isEmail = inputUsername.includes('@');
  const user = await prisma.users.findFirst({
    where: isEmail
      ? { email: inputUsername.toLowerCase() }
      : { username: inputUsername }
  });
  if (!user) {
    return res.status(401).json({ error: 'Identifiants incorrects' });
  }

  const ok = await bcrypt.compare(inputPassword, user.password);
  if (!ok) {
    return res.status(401).json({ error: 'Identifiants incorrects' });
  }

  res.clearCookie('token', buildCookieOptions(false));
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_TTL });
  res.cookie('token', token, buildCookieOptions(true));
  res.json({ id: user.id, username: user.username, role: user.role });
});

router.post('/logout', (_req, res) => {
  const cookieOptions = buildCookieOptions(false);
  res.clearCookie('token', cookieOptions);
  res.cookie('token', '', { ...cookieOptions, maxAge: 0 });
  res.status(204).end();
});

router.get('/me', authMiddleware(), async (req, res) => {
  const u = (req as any).user as { id?: string; username?: string; role?: string } | undefined;
  if (!u || !u.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const payload = { id: String(u.id), username: String(u.username || ''), role: String(u.role || '') };
  return res.status(200).json(payload);
});

router.get('/session', authOptional(), async (req, res) => {
  const u = (req as any).user as { id?: string; username?: string; role?: string } | undefined;
  if (!u?.id) {
    return res.status(200).json({ id: null });
  }
  return res.status(200).json({ id: String(u.id), username: u.username, role: u.role });
});

// POST /api/auth/change-password
const changePasswordSchema = z.object({ oldPassword: z.string().min(1), newPassword: z.string().min(6) });
router.post('/change-password', authMiddleware(), async (req, res) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Champs invalides' });
    const { oldPassword, newPassword } = parsed.data;
    const u = (req as any).user as { id?: string } | undefined;
    if (!u?.id) return res.status(401).json({ error: 'Unauthorized' });

    const user = await prisma.users.findUnique({ where: { id: String(u.id) } });
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
    const ok = await bcrypt.compare(oldPassword, user.password);
    if (!ok) return res.status(401).json({ error: 'Ancien mot de passe invalide' });

    const hash = await bcrypt.hash(newPassword, 10);
    await prisma.users.update({ where: { id: user.id }, data: { password: hash } });
    return res.status(204).end();
  } catch (e: any) {
    console.error('[auth] change-password failed:', e);
    return res.status(500).json({ error: 'Change password failed' });
  }
});

// POST /api/auth/update-profile
const updateProfileSchema = z.object({ newUsername: z.string().min(3) });
router.post('/update-profile', authMiddleware(), async (req, res) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Champs invalides' });
    const { newUsername } = parsed.data;
    const u = (req as any).user as { id?: string } | undefined;
    if (!u?.id) return res.status(401).json({ error: 'Unauthorized' });

    // Vérifier l'unicité
    const exists = await prisma.users.findFirst({ where: { username: newUsername } });
    if (exists) return res.status(409).json({ error: 'Identifiant déjà utilisé' });

    const updated = await prisma.users.update({ where: { id: String(u.id) }, data: { username: newUsername } });
    return res.json({ id: updated.id, username: updated.username });
  } catch (e: any) {
    console.error('[auth] update-profile failed:', e);
    return res.status(500).json({ error: 'Update profile failed' });
  }
});

// Seed helper: create doctor and assistant users if missing
router.post('/seed', async (_req, res) => {
  const doctorUsername = 'ikram';
  const assistantUsername = 'assistante';

  const ensure = async (username: string, email: string, password: string, role: string) => {
    const existing = await prisma.users.findFirst({ where: { OR: [{ username }, { email }] } });
    if (existing) return existing;
    const hash = await bcrypt.hash(password, 10);
    return prisma.users.create({ data: { username, email, password: hash, role } });
  };

  const doctor = await ensure(doctorUsername, 'ikram@cabinet.com', 'jaddi95', 'doctor');
  const assistant = await ensure(assistantUsername, 'assistante@cabinet.com', 'assistante', 'assistant');

  res.json({ doctor: { id: doctor.id, username: doctor.username }, assistant: { id: assistant.id, username: assistant.username } });
});

export { router };
