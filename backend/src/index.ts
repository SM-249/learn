import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'path';
import { config } from 'dotenv';

config({ path: path.resolve(__dirname, '../../.env') });

import { validateEnv } from './lib/validateEnv';
validateEnv();

import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { rateLimiter } from './middleware/rateLimiter';
import { logger } from './utils/logger';

// Route imports
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import leadRoutes from './routes/lead.routes';
import dealRoutes from './routes/deal.routes';
import companyRoutes from './routes/company.routes';
import contactRoutes from './routes/contact.routes';
import projectRoutes from './routes/project.routes';
import quoteRoutes from './routes/quote.routes';
import invoiceRoutes from './routes/invoice.routes';
import receiptRoutes from './routes/receipt.routes';
import taskRoutes from './routes/task.routes';
import calendarRoutes from './routes/calendar.routes';
import emailRoutes from './routes/email.routes';
import analyticsRoutes from './routes/analytics.routes';
import settingsRoutes from './routes/settings.routes';
import pipelineRoutes from './routes/pipeline.routes';
import auditRoutes from './routes/audit.routes';
import activityRoutes from './routes/activity.routes';
import uploadRoutes from './routes/upload.routes';
import reportRoutes from './routes/report.routes';
import attendanceRoutes from './routes/attendance.routes';
import leaveRoutes from './routes/leave.routes';
import notificationRoutes from './routes/notification.routes';
import iconRoutes from './routes/icon.routes';

const app = express();

// ─── Security Middleware ───────────────────────
app.use(helmet({ crossOriginEmbedderPolicy: false }));

// Build allowed origins from FRONTEND_URL (supports comma-separated list)
const allowedOrigins = new Set<string>(
  (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
);
// Always allow localhost in development
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:3000');
  allowedOrigins.add('http://localhost:3001');
}

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(rateLimiter);

// ─── Body Parsing ──────────────────────────────
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());
app.use(compression());

// ─── Logging ──────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) }
}));

app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(path.join(process.cwd(), 'uploads')));

// ─── Health Check ─────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'OK',
    app: 'Haftusaar',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ───────────────────────────────
const api = '/api/v1';

app.use(`${api}/auth`, authRoutes);
app.use(`${api}/users`, userRoutes);
app.use(`${api}/leads`, leadRoutes);
app.use(`${api}/deals`, dealRoutes);
app.use(`${api}/companies`, companyRoutes);
app.use(`${api}/contacts`, contactRoutes);
app.use(`${api}/projects`, projectRoutes);
app.use(`${api}/quotes`, quoteRoutes);
app.use(`${api}/invoices`, invoiceRoutes);
app.use(`${api}/receipts`, receiptRoutes);
app.use(`${api}/tasks`, taskRoutes);
app.use(`${api}/calendar`, calendarRoutes);
app.use(`${api}/email`, emailRoutes);
app.use(`${api}/analytics`, analyticsRoutes);
app.use(`${api}/settings`, settingsRoutes);
app.use(`${api}/pipeline`, pipelineRoutes);
app.use(`${api}/audit`, auditRoutes);
app.use(`${api}/activities`, activityRoutes);
app.use(`${api}/upload`, uploadRoutes);
app.use(`${api}/reports`, reportRoutes);
app.use(`${api}/attendance`, attendanceRoutes);
app.use(`${api}/leaves`, leaveRoutes);
app.use(`${api}/notifications`, notificationRoutes);
// Public — no auth required (used in email <img> tags)
app.use(`${api}/icons`, iconRoutes);

// ─── Error Handling ───────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ─────────────────────────────
const PORT = parseInt(process.env.PORT || '5000', 10);
app.listen(PORT, () => {
  logger.info(`🚀 Haftusaar API running on http://localhost:${PORT}`);
  logger.info(`📊 Environment: ${process.env.NODE_ENV}`);
});

export default app;
