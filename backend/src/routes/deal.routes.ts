import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { makeSlug, isUUID } from '../utils/slugify';
import { randomUUID } from 'crypto';

const createDealSchema = z.object({
  title: z.string().min(1, 'Deal title is required').max(300),
  value: z.number().nonnegative().optional().default(0),
  probability: z.number().min(0).max(100).optional().default(0),
  closeDate: z.string().datetime({ offset: true }).optional().nullable(),
  stage: z.enum(['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST']).optional(),
  stageId: z.string().uuid().optional().nullable(),
  companyId: z.string().uuid().optional().nullable(),
  assignedToId: z.string().uuid().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});

const updateDealSchema = createDealSchema.partial();

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER')); // STAFF cannot access deals

const fk = (v: any) => (v && v !== 'undefined' ? v : undefined);

async function resolveDealId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const deal = await prisma.deal.findUnique({ where: { slug: param } });
  if (!deal) throw new AppError('Deal not found', 404);
  return deal.id;
}

const VALID_DEAL_STAGES = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST'];

// GET /api/v1/deals
router.get('/', async (req: AuthRequest, res: Response) => {
  const { stage, assignedToId, companyId, search, page = '1', limit = '50' } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit) || 50));
  const skip = (pageNum - 1) * limitNum;
  const where: any = {};
  if (stage) where.stage = stage;
  if (assignedToId) where.assignedToId = assignedToId;
  if (companyId) where.companyId = companyId;
  if (search) where.title = { contains: search, mode: 'insensitive' };

  const [deals, total] = await prisma.$transaction([
    prisma.deal.findMany({
      where, skip, take: limitNum,
      include: {
        company: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
        pipelineStage: true,
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.deal.count({ where }),
  ]);

  res.json({ success: true, data: deals, meta: { total, page: pageNum, limit: limitNum } });
});

// GET /api/v1/deals/board — Kanban board grouped by stage
router.get('/board', async (_req: AuthRequest, res: Response) => {
  const stages = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST'];
  const board: Record<string, any[]> = {};

  for (const stage of stages) {
    board[stage] = await prisma.deal.findMany({
      where: { stage: stage as any },
      include: {
        company: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  res.json({ success: true, data: board });
});

// POST /api/v1/deals
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createDealSchema), async (req: AuthRequest, res: Response) => {
  const { title, value, probability, closeDate, stage, stageId, companyId, assignedToId, notes } = req.body;

  const id = randomUUID();
  const slug = makeSlug(title, id);
  const deal = await prisma.deal.create({
    data: {
      id, slug, title, value: value ?? 0, probability: probability ?? 0,
      closeDate: closeDate ? new Date(closeDate) : undefined,
      stage, stageId: fk(stageId), companyId: fk(companyId), assignedToId: fk(assignedToId) || req.user!.id, notes,
    },
    include: { company: { select: { id: true, name: true } }, assignedTo: { select: { id: true, name: true } } },
  });
  res.status(201).json({ success: true, data: deal });
});

// GET /api/v1/deals/:id  (accepts UUID or slug)
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveDealId(req.params.id);
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      company: true, assignedTo: { select: { id: true, name: true } },
      lead: true, quotes: true, invoices: true, pipelineStage: true,
    },
  });
  if (!deal) throw new AppError('Deal not found', 404);
  res.json({ success: true, data: deal });
});

// PUT /api/v1/deals/:id
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateDealSchema), async (req: AuthRequest, res: Response) => {
  const id = await resolveDealId(req.params.id);
  const { title, value, probability, closeDate, stage, stageId, companyId, assignedToId, notes } = req.body;
  const data: any = {
    title, value: value !== undefined ? parseFloat(value) : undefined,
    probability: probability !== undefined ? parseFloat(probability) : undefined,
    closeDate: closeDate ? new Date(closeDate) : undefined,
    stage, stageId: fk(stageId), companyId: fk(companyId), assignedToId: fk(assignedToId), notes,
  };
  if (title) data.slug = makeSlug(title, id);
  const deal = await prisma.deal.update({
    where: { id },
    data,
    include: { company: { select: { id: true, name: true } }, assignedTo: { select: { id: true, name: true } } },
  });
  res.json({ success: true, data: deal });
});

// PATCH /api/v1/deals/:id/stage — Move to stage (Kanban drag)
router.patch('/:id/stage', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveDealId(req.params.id);
  const { stage } = req.body;
  if (!stage || !VALID_DEAL_STAGES.includes(stage)) {
    throw new AppError(`Invalid stage. Must be one of: ${VALID_DEAL_STAGES.join(', ')}`, 400);
  }
  const deal = await prisma.deal.update({ where: { id }, data: { stage } });
  res.json({ success: true, data: deal });
});

// DELETE /api/v1/deals/:id
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveDealId(req.params.id);
  try {
    await prisma.deal.delete({ where: { id } });
  } catch (err: any) {
    if (err?.code === 'P2025') throw new AppError('Deal not found', 404);
    throw err;
  }
  res.json({ success: true, message: 'Deal deleted' });
});

export default router;
