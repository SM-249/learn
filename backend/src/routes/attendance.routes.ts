import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

/* helper — strip time from date for day-level uniqueness */
function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// POST /api/v1/attendance/punch-in
router.post('/punch-in', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.socket?.remoteAddress
    || 'unknown';

  const today = startOfDay(new Date());

  const existing = await prisma.attendance.findUnique({
    where: { userId_date: { userId, date: today } },
  });

  if (existing) {
    if (!existing.punchOut) {
      return res.status(400).json({ success: false, message: 'Already punched in today' });
    }
    return res.status(400).json({ success: false, message: 'Attendance already completed for today' });
  }

  const now = new Date();
  // After 10:00 AM = LATE
  const isLate = now.getHours() > 10 || (now.getHours() === 10 && now.getMinutes() > 0);

  const attendance = await prisma.attendance.create({
    data: {
      userId,
      date: today,
      punchIn: now,
      punchInIp: ip,
      status: isLate ? 'LATE' : 'PRESENT',
    },
    include: { user: { select: { id: true, name: true } } },
  });

  res.status(201).json({ success: true, data: attendance });
});

// POST /api/v1/attendance/punch-out
router.post('/punch-out', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.socket?.remoteAddress
    || 'unknown';

  const today = startOfDay(new Date());

  const attendance = await prisma.attendance.findUnique({
    where: { userId_date: { userId, date: today } },
  });

  if (!attendance) {
    return res.status(400).json({ success: false, message: 'You have not punched in today' });
  }
  if (attendance.punchOut) {
    return res.status(400).json({ success: false, message: 'Already punched out' });
  }

  const now = new Date();
  const hoursWorked = (now.getTime() - attendance.punchIn.getTime()) / 1000 / 3600;
  const roundedHours = Math.round(hoursWorked * 100) / 100;

  // Determine final status
  let status = attendance.status;
  if (hoursWorked < 4) status = 'HALF_DAY';

  const updated = await prisma.attendance.update({
    where: { id: attendance.id },
    data: { punchOut: now, punchOutIp: ip, hoursWorked: roundedHours, status },
    include: { user: { select: { id: true, name: true } } },
  });

  res.json({ success: true, data: updated });
});

// GET /api/v1/attendance/today — current user's today record
router.get('/today', async (req: AuthRequest, res: Response) => {
  const today = startOfDay(new Date());
  const attendance = await prisma.attendance.findUnique({
    where: { userId_date: { userId: req.user!.id, date: today } },
  });
  res.json({ success: true, data: attendance });
});

// GET /api/v1/attendance/my — current user's full history
router.get('/my', async (req: AuthRequest, res: Response) => {
  const { month, year, page = '1', limit = '30' } = req.query as Record<string, string>;
  const where: any = { userId: req.user!.id };

  if (month && year) {
    const start = new Date(parseInt(year), parseInt(month) - 1, 1);
    const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
    where.date = { gte: start, lte: end };
  }

  const [records, total] = await prisma.$transaction([
    prisma.attendance.findMany({
      where,
      orderBy: { date: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
    prisma.attendance.count({ where }),
  ]);

  res.json({ success: true, data: records, meta: { total } });
});

// GET /api/v1/attendance — team history (admin/manager), own for staff
router.get('/', async (req: AuthRequest, res: Response) => {
  const { userId: queryUserId, month, year, page = '1', limit = '30' } = req.query as Record<string, string>;
  const where: any = {};

  if (req.user!.role === 'STAFF') {
    where.userId = req.user!.id;
  } else if (queryUserId) {
    where.userId = queryUserId;
  }

  if (month && year) {
    const start = new Date(parseInt(year), parseInt(month) - 1, 1);
    const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
    where.date = { gte: start, lte: end };
  }

  const [records, total] = await prisma.$transaction([
    prisma.attendance.findMany({
      where,
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: { date: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
    prisma.attendance.count({ where }),
  ]);

  res.json({ success: true, data: records, meta: { total } });
});

// GET /api/v1/attendance/report — monthly team report (admin/manager)
router.get('/report', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const m = parseInt((req.query.month as string) || String(new Date().getMonth() + 1));
  const y = parseInt((req.query.year as string) || String(new Date().getFullYear()));

  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0, 23, 59, 59);

  const [users, records] = await prisma.$transaction([
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, role: true, email: true },
      orderBy: { name: 'asc' },
    }),
    prisma.attendance.findMany({
      where: { date: { gte: start, lte: end } },
      include: { user: { select: { id: true, name: true } } },
      orderBy: [{ date: 'asc' }, { user: { name: 'asc' } }],
    }),
  ]);

  // Compute per-user summary
  const summary = users.map(u => {
    const userRecords = records.filter(r => r.userId === u.id);
    const present = userRecords.filter(r => r.status === 'PRESENT').length;
    const late = userRecords.filter(r => r.status === 'LATE').length;
    const halfDay = userRecords.filter(r => r.status === 'HALF_DAY').length;
    const totalHours = userRecords.reduce((s, r) => s + (r.hoursWorked || 0), 0);
    return { ...u, present, late, halfDay, totalDays: userRecords.length, totalHours: Math.round(totalHours * 10) / 10 };
  });

  res.json({ success: true, data: { summary, records, month: m, year: y } });
});

export default router;
