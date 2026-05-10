import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  const { table, recordId, page = '1', limit = '50' } = req.query as Record<string, string>;
  const where: any = {};
  if (table) where.table = table;
  if (recordId) where.recordId = recordId;

  const [logs, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where, skip: (parseInt(page) - 1) * parseInt(limit), take: parseInt(limit),
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.auditLog.count({ where }),
  ]);
  res.json({ success: true, data: logs, meta: { total } });
});

export default router;
