import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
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

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());
  app.use(pinoHttp());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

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

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found', path: req.path });
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(err?.status || 500).json({ error: err?.message || 'Internal Server Error' });
  });

  return app;
}

export type AppInstance = ReturnType<typeof createApp>;
