import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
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

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(pinoHttp());

// Health
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Routes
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
app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});
