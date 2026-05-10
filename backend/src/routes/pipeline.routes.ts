import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

router.get('/', async (_req, res: Response) => {
  const stages = await prisma.pipelineStage.findMany({ orderBy: { order: 'asc' } });
  res.json({ success: true, data: stages });
});

router.post('/', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const stage = await prisma.pipelineStage.create({ data: req.body });
  res.status(201).json({ success: true, data: stage });
});

router.put('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const stage = await prisma.pipelineStage.update({ where: { id: req.params.id }, data: req.body });
  res.json({ success: true, data: stage });
});

router.delete('/:id', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  await prisma.pipelineStage.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Stage deleted' });
});

export default router;
