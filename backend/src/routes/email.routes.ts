import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { sendEmail } from '../utils/emailService';
import { isUUID } from '../utils/slugify';

const router = Router();
router.use(authenticate);

/** Normalize DB record → frontend shape (adds `type` alias for `trigger`) */
function toFE(t: any) { return { ...t, type: t.trigger }; }

// GET /api/v1/email/templates
router.get('/templates', async (_req, res: Response) => {
  const templates = await prisma.emailTemplate.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ success: true, data: templates.map(toFE) });
});

// GET /api/v1/email/templates/:id  (accepts UUID or template name)
router.get('/templates/:id', async (req, res: Response) => {
  const where = isUUID(req.params.id) ? { id: req.params.id } : { name: req.params.id };
  const template = await prisma.emailTemplate.findUnique({ where });
  if (!template) throw new AppError('Template not found', 404);
  res.json({ success: true, data: toFE(template) });
});

// POST /api/v1/email/templates
router.post('/templates', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const { name, subject, body, blocksJson } = req.body;
  const trigger: string = req.body.trigger || req.body.type || 'CUSTOM';
  if (!name || !subject || !body) throw new AppError('name, subject, and body are required', 400);

  try {
    const template = await prisma.emailTemplate.create({
      data: { name, subject, body, trigger, blocksJson: blocksJson || null },
    });
    res.status(201).json({ success: true, data: toFE(template) });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      throw new AppError(`A template named "${name}" already exists. Use a different name.`, 409);
    }
    throw err;
  }
});

// PUT /api/v1/email/templates/:id
router.put('/templates/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const where = isUUID(req.params.id) ? { id: req.params.id } : { name: req.params.id };
  const { name, subject, body, blocksJson, isActive } = req.body;
  const trigger: string | undefined = req.body.trigger || req.body.type;
  const data: any = {};
  if (name       !== undefined) data.name       = name;
  if (subject    !== undefined) data.subject     = subject;
  if (body       !== undefined) data.body        = body;
  if (trigger    !== undefined) data.trigger     = trigger;
  if (blocksJson !== undefined) data.blocksJson  = blocksJson;
  if (isActive   !== undefined) data.isActive    = isActive;

  try {
    const template = await prisma.emailTemplate.update({ where, data });
    res.json({ success: true, data: toFE(template) });
  } catch (err: any) {
    if (err?.code === 'P2025') throw new AppError('Template not found', 404);
    throw err;
  }
});

// DELETE /api/v1/email/templates/:id
router.delete('/templates/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const where = isUUID(req.params.id) ? { id: req.params.id } : { name: req.params.id };
  try {
    await prisma.emailTemplate.delete({ where });
  } catch (err: any) {
    if (err?.code === 'P2025') throw new AppError('Template not found', 404);
    throw err;
  }
  res.json({ success: true, message: 'Template deleted' });
});

// GET /api/v1/email/logs
router.get('/logs', async (req: AuthRequest, res: Response) => {
  const { status, page = '1', limit = '50' } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 50));
  const where: any = {};
  if (status) where.status = status;

  const [logs, total] = await prisma.$transaction([
    prisma.emailLog.findMany({
      where, skip: (pageNum - 1) * limitNum, take: limitNum,
      include: { sentBy: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.emailLog.count({ where }),
  ]);
  res.json({ success: true, data: logs, meta: { total } });
});

// POST /api/v1/email/send — Custom email
router.post('/send', async (req: AuthRequest, res: Response) => {
  const { to, subject, html } = req.body;
  const sent = await sendEmail({ to, subject, html, sentById: req.user!.id });
  res.json({ success: sent, message: sent ? 'Email sent' : 'Failed to send email' });
});

export default router;
