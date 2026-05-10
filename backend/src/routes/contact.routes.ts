import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { makeSlug, isUUID } from '../utils/slugify';

const contactSchema = z.object({
  companyId: z.string().uuid('Invalid company ID'),
  name: z.string().min(1, 'Contact name is required').max(200),
  email: z.string().email('Invalid email').optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  role: z.string().max(100).optional().nullable(),
  isPrimary: z.boolean().optional().default(false),
});

const updateContactSchema = contactSchema.partial();

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER')); // STAFF cannot access contacts

async function resolveContactId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const contact = await prisma.contact.findUnique({ where: { slug: param } });
  if (!contact) throw new AppError('Contact not found', 404);
  return contact.id;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  const { companyId } = req.query as Record<string, string>;
  const where: any = {};
  if (companyId) where.companyId = companyId;
  const contacts = await prisma.contact.findMany({
    where,
    include: { company: { select: { id: true, name: true, slug: true } } },
    orderBy: { isPrimary: 'desc' },
  });
  res.json({ success: true, data: contacts });
});

router.post('/', authorize('ADMIN', 'MANAGER'), validate(contactSchema), async (req: AuthRequest, res: Response) => {
  const { companyId, name, email, phone, role, isPrimary } = req.body;
  const contact = await prisma.contact.create({
    data: { companyId, name, email, phone, role, isPrimary },
    include: { company: { select: { id: true, name: true, slug: true } } },
  });
  const slug = makeSlug(name, contact.id);
  const updated = await prisma.contact.update({
    where: { id: contact.id },
    data: { slug },
    include: { company: { select: { id: true, name: true, slug: true } } },
  });
  res.status(201).json({ success: true, data: updated });
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveContactId(req.params.id);
  const contact = await prisma.contact.findUnique({
    where: { id },
    include: { company: { select: { id: true, name: true, slug: true } } },
  });
  if (!contact) throw new AppError('Contact not found', 404);
  res.json({ success: true, data: contact });
});

router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateContactSchema), async (req: AuthRequest, res: Response) => {
  const id = await resolveContactId(req.params.id);
  const data: any = { ...req.body };
  if (req.body.name) data.slug = makeSlug(req.body.name, id);
  const contact = await prisma.contact.update({
    where: { id },
    data,
    include: { company: { select: { id: true, name: true, slug: true } } },
  });
  res.json({ success: true, data: contact });
});

router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveContactId(req.params.id);
  await prisma.contact.delete({ where: { id } });
  res.json({ success: true, message: 'Contact deleted' });
});

export default router;
