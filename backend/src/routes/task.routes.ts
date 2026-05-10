import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { makeSlug, isUUID } from '../utils/slugify';
import { randomUUID } from 'crypto';

const router = Router();
router.use(authenticate);

const VALID_TASK_STATUSES = ['TO_DO', 'IN_PROGRESS', 'DONE', 'OVERDUE'];

async function resolveTaskId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const task = await prisma.task.findUnique({ where: { slug: param } });
  if (!task) throw new AppError('Task not found', 404);
  return task.id;
}

// GET /api/v1/tasks
router.get('/', async (req: AuthRequest, res: Response) => {
  const { status, priority, assignedToId, companyId, projectId, page = '1', limit = '20' } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const where: any = {};

  // STAFF can only see tasks assigned to them
  if (req.user!.role === 'STAFF') {
    where.assignedToId = req.user!.id;
  } else {
    if (assignedToId) where.assignedToId = assignedToId;
  }

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (companyId) where.companyId = companyId;
  if (projectId) where.projectId = projectId;

  const [tasks, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
      include: {
        assignedTo: { select: { id: true, name: true, avatar: true } },
        createdBy: { select: { id: true, name: true } },
        project: { select: { id: true, name: true, slug: true } },
      },
      orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
    }),
    prisma.task.count({ where }),
  ]);
  res.json({ success: true, data: tasks, meta: { total } });
});

// POST /api/v1/tasks
router.post('/', async (req: AuthRequest, res: Response) => {
  const { title, description, priority, dueDate, companyId, projectId, dealId, assignedToId } = req.body;
  if (!title) throw new AppError('Task title is required', 400);

  // STAFF can only assign tasks to themselves
  const effectiveAssignee = req.user!.role === 'STAFF'
    ? req.user!.id
    : (assignedToId || req.user!.id);

  // Pre-generate ID so slug can be set in a single create call
  const id = randomUUID();
  const slug = makeSlug(title, id);

  const task = await prisma.task.create({
    data: {
      id, title, description, priority, slug,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      companyId: companyId || undefined,
      projectId: projectId || undefined,
      dealId: dealId || undefined,
      assignedToId: effectiveAssignee,
      createdById: req.user!.id,
    },
    include: {
      assignedTo: { select: { id: true, name: true, avatar: true } },
      createdBy: { select: { id: true, name: true } },
      project: { select: { id: true, name: true, slug: true } },
    },
  });
  res.status(201).json({ success: true, data: task });
});

// GET /api/v1/tasks/:id  (accepts UUID or slug)
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveTaskId(req.params.id);
  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true, avatar: true } },
      createdBy: { select: { id: true, name: true } },
      project: { select: { id: true, name: true, slug: true } },
    },
  });
  if (!task) throw new AppError('Task not found', 404);

  // STAFF can only view tasks assigned to them
  if (req.user!.role === 'STAFF' && task.assignedToId !== req.user!.id) {
    throw new AppError('Forbidden', 403);
  }

  res.json({ success: true, data: task });
});

// PUT /api/v1/tasks/:id
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveTaskId(req.params.id);
  // STAFF can only update their own tasks
  if (req.user!.role === 'STAFF') {
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task || task.assignedToId !== req.user!.id) {
      return res.status(403).json({ success: false, message: 'You can only edit your own tasks' });
    }
  }
  const data: any = { ...req.body };
  if (req.body.title) data.slug = makeSlug(req.body.title, id);
  if (req.body.dueDate) data.dueDate = new Date(req.body.dueDate);
  const task = await prisma.task.update({
    where: { id },
    data,
    include: {
      assignedTo: { select: { id: true, name: true, avatar: true } },
      createdBy: { select: { id: true, name: true } },
      project: { select: { id: true, name: true, slug: true } },
    },
  });
  res.json({ success: true, data: task });
});

// PATCH /api/v1/tasks/:id/status
router.patch('/:id/status', async (req: AuthRequest, res: Response) => {
  const id = await resolveTaskId(req.params.id);
  const { status } = req.body;

  if (!status || !VALID_TASK_STATUSES.includes(status)) {
    throw new AppError(`Invalid status. Must be one of: ${VALID_TASK_STATUSES.join(', ')}`, 400);
  }

  // STAFF can only update status of their own tasks
  if (req.user!.role === 'STAFF') {
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task || task.assignedToId !== req.user!.id) {
      return res.status(403).json({ success: false, message: 'You can only update your own tasks' });
    }
  }
  const task = await prisma.task.update({
    where: { id },
    data: { status },
  });
  res.json({ success: true, data: task });
});

// DELETE /api/v1/tasks/:id — only admin/manager can delete tasks
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveTaskId(req.params.id);
  try {
    await prisma.task.delete({ where: { id } });
  } catch (err: any) {
    if (err?.code === 'P2025') throw new AppError('Task not found', 404);
    throw err;
  }
  res.json({ success: true, message: 'Task deleted' });
});

export default router;
