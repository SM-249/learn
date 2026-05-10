import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  const { entity, entityId, companyId, page = '1', limit = '50' } = req.query as Record<string, string>;
  const where: any = {};
  if (entity) where.entity = entity;
  if (entityId) where.entityId = entityId;
  if (companyId) where.companyId = companyId;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 50));
  const activities = await prisma.activityLog.findMany({
    where, skip: (pageNum - 1) * limitNum, take: limitNum,
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: activities });
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { entity, entityId, action, details, companyId } = req.body;
  const activity = await prisma.activityLog.create({
    data: {
      entity, entityId, action, details, companyId,
      userId: req.user!.id,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    },
  });
  res.status(201).json({ success: true, data: activity });
});

export default router;
