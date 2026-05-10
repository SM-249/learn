import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { makeSlug, isUUID } from '../utils/slugify';

const companySchema = z.object({
  name: z.string().min(1, 'Company name is required').max(300),
  gstin: z.string().max(20).optional().nullable(),
  pan: z.string().max(15).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  pincode: z.string().max(10).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email('Invalid email').optional().nullable(),
  website: z.string().url('Invalid website URL').optional().nullable(),
  industry: z.string().max(100).optional().nullable(),
  accountManagerId: z.string().uuid().optional().nullable(),
});

const updateCompanySchema = companySchema.partial();

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER')); // STAFF cannot access companies

async function resolveCompanyId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const company = await prisma.company.findUnique({ where: { slug: param } });
  if (!company) throw new AppError('Company not found', 404);
  return company.id;
}

// GET /api/v1/companies
router.get('/', async (req: AuthRequest, res: Response) => {
  const { search, page = '1', limit = '20' } = req.query as Record<string, string>;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const where: any = { isActive: true };
  if (search) where.OR = [
    { name: { contains: search, mode: 'insensitive' } },
    { email: { contains: search, mode: 'insensitive' } },
    { gstin: { contains: search, mode: 'insensitive' } },
  ];

  const [companies, total] = await prisma.$transaction([
    prisma.company.findMany({
      where, skip, take: parseInt(limit),
      include: { contacts: { where: { isPrimary: true }, take: 1 }, _count: { select: { deals: true, invoices: true, projects: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.company.count({ where }),
  ]);
  res.json({ success: true, data: companies, meta: { total } });
});

// POST /api/v1/companies
router.post('/', authorize('ADMIN', 'MANAGER'), validate(companySchema), async (req: AuthRequest, res: Response) => {
  const { name, gstin, pan, address, city, state, pincode, phone, email, website, industry, accountManagerId } = req.body;
  const company = await prisma.company.create({
    data: { name, gstin, pan, address, city, state, pincode, phone, email, website, industry, accountManagerId },
  });
  const slug = makeSlug(name, company.id);
  const updated = await prisma.company.update({ where: { id: company.id }, data: { slug } });
  res.status(201).json({ success: true, data: updated });
});

// GET /api/v1/companies/:id  — 360° profile (accepts UUID or slug)
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveCompanyId(req.params.id);
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      contacts: true,
      deals: { include: { assignedTo: { select: { id: true, name: true } } } },
      projects: true,
      invoices: { orderBy: { createdAt: 'desc' }, take: 10 },
      quotes: { orderBy: { createdAt: 'desc' }, take: 5 },
      receipts: { orderBy: { createdAt: 'desc' }, take: 10 },
      activities: { orderBy: { createdAt: 'desc' }, take: 20 },
    },
  });
  if (!company) throw new AppError('Company not found', 404);

  const totalRevenue = company.receipts.reduce((sum: number, r: any) => sum + r.amount, 0);
  const outstandingInvoices = company.invoices.filter((i: any) => i.status !== 'PAID').reduce((sum: number, i: any) => sum + i.balanceDue, 0);

  res.json({ success: true, data: { ...company, totalRevenue, outstandingInvoices } });
});

// PUT /api/v1/companies/:id
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateCompanySchema), async (req: AuthRequest, res: Response) => {
  const id = await resolveCompanyId(req.params.id);
  const data: any = { ...req.body };
  if (req.body.name) data.slug = makeSlug(req.body.name, id);
  const company = await prisma.company.update({ where: { id }, data });
  res.json({ success: true, data: company });
});

// DELETE /api/v1/companies/:id
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveCompanyId(req.params.id);
  await prisma.company.update({ where: { id }, data: { isActive: false } });
  res.json({ success: true, message: 'Company archived' });
});

export default router;
