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
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:8080',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
    process.env.FRONTEND_ORIGIN,
    'https://dental-vert-sigma.vercel.app',
    'https://dental-vert-sigma-git-main-itsjustme00s-projects.vercel.app',
    'https://dental-pro-tau.vercel.app',
    'https://dentalppro-production.up.railway.app'
  ].filter(Boolean) as (string | RegExp)[];

  const corsConfig: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isAllowed = allowedOrigins.some((allowed) =>
        typeof allowed === 'string' ? allowed === origin : allowed.test(origin)
      );

      if (isAllowed) {
        callback(null, true);
      } else {
        console.warn('[cors] blocked origin:', origin);
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Skip-Auth-Redirect',
      'x-skip-auth-redirect'
    ],
    optionsSuccessStatus: 204
  };

  app.use(cors(corsConfig));
  app.options('*', cors(corsConfig));
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());
  app.use(pinoHttp());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.get('/', (_req, res) => {
    res.json({ status: 'ok' });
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
