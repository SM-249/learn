import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

/* ═══════════════════════════════════════
   LEAVE REQUESTS
═══════════════════════════════════════ */

// GET /api/v1/leaves — own (STAFF) or all (ADMIN/MANAGER)
router.get('/', async (req: AuthRequest, res: Response) => {
  const { status, userId: qUserId, page = '1', limit = '20' } = req.query as Record<string, string>;
  const where: any = {};

  if (req.user!.role === 'STAFF') {
    where.userId = req.user!.id;
  } else if (qUserId) {
    where.userId = qUserId;
  }
  if (status) where.status = status;

  const [data, total] = await prisma.$transaction([
    prisma.leaveRequest.findMany({
      where,
      include: {
        user:     { select: { id: true, name: true, role: true } },
        reviewer: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
    prisma.leaveRequest.count({ where }),
  ]);

  res.json({ success: true, data, meta: { total } });
});

// POST /api/v1/leaves — create (any authenticated user)
router.post('/', async (req: AuthRequest, res: Response) => {
  const { type, fromDate, toDate, days, reason } = req.body;

  // Check for overlapping pending/approved leave
  const overlap = await prisma.leaveRequest.findFirst({
    where: {
      userId: req.user!.id,
      status: { in: ['PENDING', 'APPROVED'] },
      OR: [
        { fromDate: { lte: new Date(toDate) }, toDate: { gte: new Date(fromDate) } },
      ],
    },
  });
  if (overlap) {
    return res.status(400).json({ success: false, message: 'You already have a leave request overlapping these dates' });
  }

  const leave = await prisma.leaveRequest.create({
    data: {
      userId:   req.user!.id,
      type,
      fromDate: new Date(fromDate),
      toDate:   new Date(toDate),
      days:     parseFloat(days),
      reason,
    },
    include: { user: { select: { id: true, name: true } } },
  });

  res.status(201).json({ success: true, data: leave });
});

// PATCH /api/v1/leaves/:id/review — approve or reject (admin/manager only)
router.patch('/:id/review', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const { status, reviewNote } = req.body;
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED' });
  }

  const leave = await prisma.leaveRequest.update({
    where: { id: req.params.id },
    data: {
      status,
      reviewedBy: req.user!.id,
      reviewNote: reviewNote || null,
      reviewedAt: new Date(),
    },
    include: {
      user:     { select: { id: true, name: true } },
      reviewer: { select: { id: true, name: true } },
    },
  });

  const leaveTypeLabel = leave.type.charAt(0) + leave.type.slice(1).toLowerCase().replace(/_/g, ' ');
  const fromStr = leave.fromDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const toStr   = leave.toDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const reviewerName = req.user!.name;

  await prisma.notification.create({
    data: {
      userId: leave.userId,
      type:   status === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
      title:  status === 'APPROVED' ? 'Leave Approved' : 'Leave Rejected',
      body:   status === 'APPROVED'
        ? `Your ${leaveTypeLabel} leave (${fromStr} – ${toStr}, ${leave.days} day${leave.days !== 1 ? 's' : ''}) has been approved by ${reviewerName}.${reviewNote ? ` Note: ${reviewNote}` : ''}`
        : `Your ${leaveTypeLabel} leave (${fromStr} – ${toStr}) has been rejected by ${reviewerName}.${reviewNote ? ` Reason: ${reviewNote}` : ''}`,
    },
  });

  res.json({ success: true, data: leave });
});

// DELETE /api/v1/leaves/:id — cancel own pending request
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const leave = await prisma.leaveRequest.findUnique({ where: { id: req.params.id } });
  if (!leave) return res.status(404).json({ success: false, message: 'Not found' });

  if (req.user!.role === 'STAFF' && leave.userId !== req.user!.id) {
    return res.status(403).json({ success: false, message: 'Not allowed' });
  }
  if (leave.status !== 'PENDING') {
    return res.status(400).json({ success: false, message: 'Only pending requests can be cancelled' });
  }

  await prisma.leaveRequest.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Leave request cancelled' });
});

/* ═══════════════════════════════════════
   PERMISSION REQUESTS
═══════════════════════════════════════ */

// GET /api/v1/leaves/permissions
router.get('/permissions', async (req: AuthRequest, res: Response) => {
  const { status, userId: qUserId, page = '1', limit = '20' } = req.query as Record<string, string>;
  const where: any = {};

  if (req.user!.role === 'STAFF') {
    where.userId = req.user!.id;
  } else if (qUserId) {
    where.userId = qUserId;
  }
  if (status) where.status = status;

  const [data, total] = await prisma.$transaction([
    prisma.permissionRequest.findMany({
      where,
      include: {
        user:     { select: { id: true, name: true, role: true } },
        reviewer: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
    prisma.permissionRequest.count({ where }),
  ]);

  res.json({ success: true, data, meta: { total } });
});

// POST /api/v1/leaves/permissions
router.post('/permissions', async (req: AuthRequest, res: Response) => {
  const { date, fromTime, toTime, reason } = req.body;

  const perm = await prisma.permissionRequest.create({
    data: {
      userId:   req.user!.id,
      date:     new Date(date),
      fromTime,
      toTime,
      reason,
    },
    include: { user: { select: { id: true, name: true } } },
  });

  res.status(201).json({ success: true, data: perm });
});

// PATCH /api/v1/leaves/permissions/:id/review
router.patch('/permissions/:id/review', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const { status, reviewNote } = req.body;
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED' });
  }

  const perm = await prisma.permissionRequest.update({
    where: { id: req.params.id },
    data: {
      status,
      reviewedBy: req.user!.id,
      reviewNote: reviewNote || null,
      reviewedAt: new Date(),
    },
    include: {
      user:     { select: { id: true, name: true } },
      reviewer: { select: { id: true, name: true } },
    },
  });

  const dateStr = perm.date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  await prisma.notification.create({
    data: {
      userId: perm.userId,
      type:   status === 'APPROVED' ? 'PERMISSION_APPROVED' : 'PERMISSION_REJECTED',
      title:  status === 'APPROVED' ? 'Permission Approved' : 'Permission Rejected',
      body:   status === 'APPROVED'
        ? `Your permission request for ${dateStr} (${perm.fromTime}–${perm.toTime}) has been approved by ${req.user!.name}.${reviewNote ? ` Note: ${reviewNote}` : ''}`
        : `Your permission request for ${dateStr} (${perm.fromTime}–${perm.toTime}) has been rejected by ${req.user!.name}.${reviewNote ? ` Reason: ${reviewNote}` : ''}`,
    },
  });

  res.json({ success: true, data: perm });
});

// DELETE /api/v1/leaves/permissions/:id
router.delete('/permissions/:id', async (req: AuthRequest, res: Response) => {
  const perm = await prisma.permissionRequest.findUnique({ where: { id: req.params.id } });
  if (!perm) return res.status(404).json({ success: false, message: 'Not found' });

  if (req.user!.role === 'STAFF' && perm.userId !== req.user!.id) {
    return res.status(403).json({ success: false, message: 'Not allowed' });
  }
  if (perm.status !== 'PENDING') {
    return res.status(400).json({ success: false, message: 'Only pending requests can be cancelled' });
  }

  await prisma.permissionRequest.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Permission request cancelled' });
});

export default router;
