import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

// GET /api/v1/notifications — own notifications
router.get('/', async (req: AuthRequest, res: Response) => {
  const { page = '1', limit = '30', unread } = req.query as Record<string, string>;
  const where: any = { userId: req.user!.id };
  if (unread === 'true') where.isRead = false;

  const [data, total, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId: req.user!.id, isRead: false } }),
  ]);

  res.json({ success: true, data, meta: { total, unreadCount } });
});

// PATCH /api/v1/notifications/read-all — mark all as read (must be BEFORE /:id/read)
router.patch('/read-all', async (req: AuthRequest, res: Response) => {
  await prisma.notification.updateMany({
    where: { userId: req.user!.id, isRead: false },
    data: { isRead: true },
  });
  res.json({ success: true });
});

// PATCH /api/v1/notifications/:id/read — mark one as read
router.patch('/:id/read', async (req: AuthRequest, res: Response) => {
  const notif = await prisma.notification.findUnique({ where: { id: req.params.id } });
  if (!notif || notif.userId !== req.user!.id) {
    return res.status(404).json({ success: false, message: 'Not found' });
  }
  await prisma.notification.update({ where: { id: req.params.id }, data: { isRead: true } });
  res.json({ success: true });
});

// DELETE /api/v1/notifications/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const notif = await prisma.notification.findUnique({ where: { id: req.params.id } });
  if (!notif || notif.userId !== req.user!.id) {
    return res.status(404).json({ success: false, message: 'Not found' });
  }
  await prisma.notification.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

export default router;
