import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { makeSlug, isUUID } from '../utils/slugify';

const createLeadSchema = z.object({
  name: z.string().min(1, 'Lead name is required').max(200),
  email: z.string().email('Invalid email').optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  company: z.string().max(200).optional().nullable(),
  serviceInterest: z.string().max(500).optional().nullable(),
  estimatedValue: z.number().nonnegative().optional().nullable(),
  sourceId: z.string().uuid().optional().nullable(),
  assignedToId: z.string().uuid().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});

const updateLeadSchema = createLeadSchema.partial().extend({
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'DISQUALIFIED']).optional(),
});

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER')); // STAFF cannot access leads

const fk = (v: any) => (v && v !== 'undefined' ? v : undefined);

async function resolveLeadId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const lead = await prisma.lead.findUnique({ where: { slug: param } });
  if (!lead) throw new AppError('Lead not found', 404);
  return lead.id;
}

// GET /api/v1/leads
router.get('/', async (req: AuthRequest, res: Response) => {
  const { status, assignedToId, search, page = '1', limit = '20' } = req.query as Record<string, string>;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where: any = {};
  if (status) where.status = status;
  if (assignedToId) where.assignedToId = assignedToId;
  if (search) where.OR = [
    { name: { contains: search, mode: 'insensitive' } },
    { email: { contains: search, mode: 'insensitive' } },
    { company: { contains: search, mode: 'insensitive' } },
  ];

  const [leads, total] = await prisma.$transaction([
    prisma.lead.findMany({
      where, skip, take: parseInt(limit),
      include: { assignedTo: { select: { id: true, name: true } }, source: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.lead.count({ where }),
  ]);

  res.json({ success: true, data: leads, meta: { total, page: parseInt(page), limit: parseInt(limit) } });
});

// POST /api/v1/leads
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createLeadSchema), async (req: AuthRequest, res: Response) => {
  const { name, email, phone, company, serviceInterest, estimatedValue, sourceId, assignedToId, notes } = req.body;

  const lead = await prisma.lead.create({
    data: { name, email, phone, company, serviceInterest, estimatedValue: estimatedValue ?? null, sourceId: fk(sourceId), assignedToId: fk(assignedToId) || req.user!.id, notes },
    include: { assignedTo: { select: { id: true, name: true } }, source: true },
  });
  const slug = makeSlug(name, lead.id);
  const updated = await prisma.lead.update({ where: { id: lead.id }, data: { slug }, include: { assignedTo: { select: { id: true, name: true } }, source: true } });
  res.status(201).json({ success: true, data: updated });
});

// GET /api/v1/leads/:id  (accepts UUID or slug)
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveLeadId(req.params.id);
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: { assignedTo: { select: { id: true, name: true } }, source: true, deal: true },
  });
  if (!lead) throw new AppError('Lead not found', 404);
  res.json({ success: true, data: lead });
});

// PUT /api/v1/leads/:id
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateLeadSchema), async (req: AuthRequest, res: Response) => {
  const id = await resolveLeadId(req.params.id);
  const { name, email, phone, company, serviceInterest, estimatedValue, status, sourceId, assignedToId, notes } = req.body;
  const data: any = {
    name, email: email || null, phone: phone || null,
    company: company || null, serviceInterest: serviceInterest || null,
    estimatedValue: estimatedValue !== '' && estimatedValue != null ? parseFloat(estimatedValue) : null,
    status,
    sourceId: sourceId || null,
    assignedToId: assignedToId || null,
    notes: notes || null,
  };
  if (name) data.slug = makeSlug(name, id);
  const lead = await prisma.lead.update({
    where: { id },
    data,
    include: { assignedTo: { select: { id: true, name: true } }, source: true },
  });
  res.json({ success: true, data: lead });
});

// DELETE /api/v1/leads/:id
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveLeadId(req.params.id);
  await prisma.lead.delete({ where: { id } });
  res.json({ success: true, message: 'Lead deleted' });
});

// POST /api/v1/leads/:id/convert — Convert lead to client/deal
router.post('/:id/convert', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveLeadId(req.params.id);
  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) throw new AppError('Lead not found', 404);

  const { companyName, dealTitle, dealValue } = req.body;

  const company = await prisma.company.create({
    data: {
      name: companyName || lead.company || lead.name,
      email: lead.email || undefined,
      phone: lead.phone || undefined,
      accountManagerId: lead.assignedToId || undefined,
    },
  });
  const companySlug = makeSlug(company.name, company.id);
  await prisma.company.update({ where: { id: company.id }, data: { slug: companySlug } });

  const dealTitleStr = dealTitle || `Deal – ${lead.name}`;
  const deal = await prisma.deal.create({
    data: {
      title: dealTitleStr,
      value: dealValue || lead.estimatedValue || 0,
      leadId: lead.id,
      companyId: company.id,
      assignedToId: lead.assignedToId || undefined,
    },
  });
  const dealSlug = makeSlug(dealTitleStr, deal.id);
  await prisma.deal.update({ where: { id: deal.id }, data: { slug: dealSlug } });

  await prisma.lead.update({ where: { id: lead.id }, data: { status: 'QUALIFIED' } });

  res.json({ success: true, data: { company: { ...company, slug: companySlug }, deal: { ...deal, slug: dealSlug } } });
});

export default router;
