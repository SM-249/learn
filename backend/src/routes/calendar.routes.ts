import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  const { start, end } = req.query as Record<string, string>;
  const where: any = {};

  // STAFF only see their own events
  if (req.user!.role === 'STAFF') {
    where.createdById = req.user!.id;
  }

  if (start || end) {
    where.startDate = {};
    if (start) where.startDate.gte = new Date(start);
    if (end) where.startDate.lte = new Date(end);
  }

  const events = await prisma.calendarEvent.findMany({
    where,
    include: { createdBy: { select: { id: true, name: true } } },
    orderBy: { startDate: 'asc' },
  });
  res.json({ success: true, data: events });
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { title, description, startDate, endDate, allDay, location, companyId, dealId } = req.body;
  const event = await prisma.calendarEvent.create({
    data: {
      title, description,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : undefined,
      allDay: allDay ?? false,
      location,
      companyId: companyId || undefined,
      dealId: dealId || undefined,
      createdById: req.user!.id,
    },
    include: { createdBy: { select: { id: true, name: true } } },
  });
  res.status(201).json({ success: true, data: event });
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  // STAFF can only edit their own events
  if (req.user!.role === 'STAFF') {
    const ev = await prisma.calendarEvent.findUnique({ where: { id: req.params.id } });
    if (!ev || ev.createdById !== req.user!.id) {
      return res.status(403).json({ success: false, message: 'You can only edit your own events' });
    }
  }
  const event = await prisma.calendarEvent.update({
    where: { id: req.params.id },
    data: {
      ...req.body,
      startDate: req.body.startDate ? new Date(req.body.startDate) : undefined,
      endDate: req.body.endDate ? new Date(req.body.endDate) : undefined,
    },
  });
  res.json({ success: true, data: event });
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  // STAFF can only delete their own events
  if (req.user!.role === 'STAFF') {
    const ev = await prisma.calendarEvent.findUnique({ where: { id: req.params.id } });
    if (!ev || ev.createdById !== req.user!.id) {
      return res.status(403).json({ success: false, message: 'You can only delete your own events' });
    }
  }
  await prisma.calendarEvent.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Event deleted' });
});

export default router;
