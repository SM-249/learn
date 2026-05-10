import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { makeSlug, isUUID } from '../utils/slugify';
import { randomUUID } from 'crypto';

const createProjectSchema = z.object({
  companyId: z.string().uuid('Invalid company ID'),
  name: z.string().min(1, 'Project name is required').max(300),
  description: z.string().max(2000).optional().nullable(),
  startDate: z.string().datetime({ offset: true }).optional().nullable(),
  endDate: z.string().datetime({ offset: true }).optional().nullable(),
});

const updateProjectSchema = createProjectSchema.partial().extend({
  completion: z.number().min(0).max(100).optional(),
  status: z.string().max(50).optional(),
});

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER')); // STAFF cannot access projects

async function resolveProjectId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const project = await prisma.project.findUnique({ where: { slug: param } });
  if (!project) throw new AppError('Project not found', 404);
  return project.id;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  const { companyId } = req.query as Record<string, string>;
  const projects = await prisma.project.findMany({
    where: companyId ? { companyId } : {},
    include: {
      company: { select: { id: true, name: true, slug: true } },
      _count: { select: { tasks: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: projects });
});

router.post('/', authorize('ADMIN', 'MANAGER'), validate(createProjectSchema), async (req: AuthRequest, res: Response) => {
  const { companyId, name, description, startDate, endDate } = req.body;
  const id = randomUUID();
  const slug = makeSlug(name, id);
  const project = await prisma.project.create({
    data: {
      id, slug, companyId, name, description,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    },
  });
  res.status(201).json({ success: true, data: project });
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveProjectId(req.params.id);
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      company: { select: { id: true, name: true, slug: true } },
      tasks: {
        include: {
          assignedTo: { select: { id: true, name: true, avatar: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
      },
    },
  });
  if (!project) throw new AppError('Project not found', 404);
  res.json({ success: true, data: project });
});

router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateProjectSchema), async (req: AuthRequest, res: Response) => {
  const id = await resolveProjectId(req.params.id);
  const data: any = { ...req.body };
  if (req.body.name) data.slug = makeSlug(req.body.name, id);
  if (req.body.startDate) data.startDate = new Date(req.body.startDate);
  if (req.body.endDate) data.endDate = new Date(req.body.endDate);
  const project = await prisma.project.update({ where: { id }, data });
  res.json({ success: true, data: project });
});

router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveProjectId(req.params.id);
  await prisma.project.delete({ where: { id } });
  res.json({ success: true, message: 'Project deleted' });
});

export default router;
