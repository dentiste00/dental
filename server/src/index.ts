import 'dotenv/config';
import type { Express } from 'express';
import { prisma } from './db';
import { createApp } from './app';

const app: Express = createApp();

// Self-ping to prevent sleep (only in production)
if (process.env.NODE_ENV === 'production') {
  const RENDER_URL = process.env.RENDER_EXTERNAL_URL || 'https://your-app.onrender.com';
  
  // Ping every 14 minutes to prevent sleep
  setInterval(async () => {
    try {
      const response = await fetch(RENDER_URL + '/api/health');
      console.log('Self-ping:', response.status === 200 ? 'OK' : 'FAILED');
    } catch (error) {
      console.log('Self-ping failed:', error);
    }
  }, 14 * 60 * 1000); // 14 minutes
}

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const server = app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});

// Keep the DB connection warm to avoid provider closing idle sockets
const KEEPALIVE_MS = Number(process.env.DB_KEEPALIVE_MS || 60_000);
const keepAlive = setInterval(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (e) {
    console.warn('[db] keepalive failed:', (e as any)?.message || e);
  }
}, KEEPALIVE_MS);

async function shutdown(signal: string) {
  console.log(`[server] received ${signal}, shutting down...`);
  clearInterval(keepAlive);
  try {
    await prisma.$disconnect();
  } catch (e) {
    console.warn('[db] disconnect failed:', (e as any)?.message || e);
  }
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
