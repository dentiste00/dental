import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { prisma } from './db';
import { router as patientsRouter } from './routes/patients';
import { router as appointmentsRouter } from './routes/appointments';
import { router as documentsRouter } from './routes/documents';
import { router as uploadsRouter } from './routes/uploads';
import { router as treatmentsRouter } from './routes/treatments';
import { router as paymentsRouter } from './routes/payments';
import { router as fdiRouter } from './routes/fdi';
import { router as insuranceRouter } from './routes/insurance';
import { router as globalPlanRouter } from './routes/globalPlan';
import { router as authRouter } from './routes/auth';

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use(pinoHttp());

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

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

// Routes
app.use('/api/auth', authRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/treatments', treatmentsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/fdi', fdiRouter);
app.use('/api/insurance', insuranceRouter);
app.use('/api/global-plan', globalPlanRouter);

// Not found
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.path });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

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
