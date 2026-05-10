import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticate);

// GET /api/v1/analytics/overview
// ADMIN/MANAGER: company-wide metrics | STAFF: personal metrics
router.get('/overview', async (req: AuthRequest, res: Response) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const uid = req.user!.id;
  const isStaff = req.user!.role === 'STAFF';

  if (isStaff) {
    // Personal dashboard metrics for STAFF
    const [myLeads, myDeals, myTasks, myClosedDeals, today] = await prisma.$transaction([
      prisma.lead.count({ where: { assignedToId: uid } }),
      prisma.deal.count({ where: { assignedToId: uid, stage: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] } } }),
      prisma.task.count({ where: { assignedToId: uid, status: { not: 'DONE' } } }),
      prisma.deal.count({ where: { assignedToId: uid, stage: 'CLOSED_WON' } }),
      prisma.attendance.findUnique({
        where: {
          userId_date: {
            userId: uid,
            date: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          },
        },
      }),
    ]);

    const myNewLeadsMonth = await prisma.lead.count({
      where: { assignedToId: uid, createdAt: { gte: startOfMonth } },
    });

    return res.json({
      success: true,
      data: {
        isPersonal: true,
        myLeads, myNewLeadsMonth, myDeals, myTasks, myClosedDeals,
        punchedInToday: !!today,
        punchInTime: today?.punchIn || null,
        punchOutTime: today?.punchOut || null,
        hoursToday: today?.hoursWorked || null,
      },
    });
  }

  // Full company-wide analytics for ADMIN/MANAGER
  const [totalLeads, newLeadsMonth, totalDeals, totalRevenue, revenueMonth, outstandingInvoices,
    openTasks, totalClients, closedWonDeals, closedLostDeals] = await prisma.$transaction([
    prisma.lead.count(),
    prisma.lead.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.deal.count(),
    prisma.receipt.aggregate({ _sum: { amount: true } }),
    prisma.receipt.aggregate({ _sum: { amount: true }, where: { paymentDate: { gte: startOfMonth } } }),
    prisma.invoice.aggregate({ _sum: { balanceDue: true }, where: { status: { not: 'PAID' } } }),
    prisma.task.count({ where: { status: { not: 'DONE' } } }),
    prisma.company.count({ where: { isActive: true } }),
    prisma.deal.count({ where: { stage: 'CLOSED_WON' } }),
    prisma.deal.count({ where: { stage: 'CLOSED_LOST' } }),
  ]);

  const winRate = (closedWonDeals + closedLostDeals) > 0
    ? ((closedWonDeals / (closedWonDeals + closedLostDeals)) * 100).toFixed(1)
    : 0;

  res.json({
    success: true,
    data: {
      isPersonal: false,
      totalLeads, newLeadsMonth, totalDeals, totalClients,
      totalRevenue: totalRevenue._sum.amount || 0,
      revenueMonth: revenueMonth._sum.amount || 0,
      outstandingInvoices: outstandingInvoices._sum.balanceDue || 0,
      openTasks, closedWonDeals, closedLostDeals, winRate,
    },
  });
});

// GET /api/v1/analytics/revenue — Monthly revenue chart (admin/manager only)
router.get('/revenue', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const rawYear = req.query.year;
  const parsedYear = parseInt(String(rawYear));
  const currentYear = new Date().getFullYear();
  const year = (!isNaN(parsedYear) && parsedYear >= 2000 && parsedYear <= currentYear + 1)
    ? parsedYear
    : currentYear;
  const data = [];

  for (let month = 0; month < 12; month++) {
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0, 23, 59, 59);
    const result = await prisma.receipt.aggregate({
      _sum: { amount: true },
      where: { paymentDate: { gte: start, lte: end } },
    });
    data.push({ month: month + 1, revenue: result._sum.amount || 0 });
  }

  res.json({ success: true, data });
});

// GET /api/v1/analytics/pipeline (admin/manager)
router.get('/pipeline', authorize('ADMIN', 'MANAGER'), async (_req: AuthRequest, res: Response) => {
  const stages = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST'];
  const data = await Promise.all(stages.map(async (stage) => {
    const result = await prisma.deal.aggregate({
      where: { stage: stage as any },
      _count: { id: true },
      _sum: { value: true },
    });
    return { stage, count: result._count.id, value: result._sum.value || 0 };
  }));
  res.json({ success: true, data });
});

// GET /api/v1/analytics/lead-funnel (admin/manager)
router.get('/lead-funnel', authorize('ADMIN', 'MANAGER'), async (_req: AuthRequest, res: Response) => {
  const statuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'DISQUALIFIED'];
  const data = await Promise.all(statuses.map(async (status) => {
    const count = await prisma.lead.count({ where: { status: status as any } });
    return { status, count };
  }));
  res.json({ success: true, data });
});

// GET /api/v1/analytics/team-performance (admin/manager)
router.get('/team-performance', authorize('ADMIN', 'MANAGER'), async (_req: AuthRequest, res: Response) => {
  const users = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true, role: true },
    orderBy: { name: 'asc' },
  });

  const data = await Promise.all(users.map(async (user) => {
    const [closedDeals, revenue, completedTasks, openLeads] = await prisma.$transaction([
      prisma.deal.count({ where: { assignedToId: user.id, stage: 'CLOSED_WON' } }),
      // Fix: per-user revenue via deals they closed → receipts linked to those invoices
      prisma.receipt.aggregate({
        _sum: { amount: true },
        where: { invoice: { deal: { assignedToId: user.id } } },
      }),
      prisma.task.count({ where: { assignedToId: user.id, status: 'DONE' } }),
      prisma.lead.count({ where: { assignedToId: user.id, status: { notIn: ['DISQUALIFIED'] } } }),
    ]);
    return {
      ...user,
      closedDeals,
      revenue: revenue._sum.amount || 0,
      completedTasks,
      openLeads,
    };
  }));

  res.json({ success: true, data });
});

// GET /api/v1/analytics/email-metrics (admin/manager)
router.get('/email-metrics', authorize('ADMIN', 'MANAGER'), async (_req: AuthRequest, res: Response) => {
  const [total, sent, failed, opened, clicked] = await prisma.$transaction([
    prisma.emailLog.count(),
    prisma.emailLog.count({ where: { status: 'SENT' } }),
    prisma.emailLog.count({ where: { status: 'FAILED' } }),
    prisma.emailLog.count({ where: { opened: true } }),
    prisma.emailLog.count({ where: { clicked: true } }),
  ]);
  res.json({
    success: true,
    data: {
      total, sent, failed, opened, clicked,
      openRate: sent > 0 ? ((opened / sent) * 100).toFixed(1) : 0,
      clickRate: sent > 0 ? ((clicked / sent) * 100).toFixed(1) : 0,
    },
  });
});

// GET /api/v1/analytics/outstanding-report (admin/manager)
router.get('/outstanding-report', authorize('ADMIN', 'MANAGER'), async (_req: AuthRequest, res: Response) => {
  const invoices = await prisma.invoice.findMany({
    where: { status: { not: 'PAID' } },
    include: { company: { select: { id: true, name: true } } },
    orderBy: { dueDate: 'asc' },
  });
  res.json({ success: true, data: invoices });
});

// GET /api/v1/analytics/ltv-report (admin/manager)
router.get('/ltv-report', authorize('ADMIN', 'MANAGER'), async (_req: AuthRequest, res: Response) => {
  const companies = await prisma.company.findMany({
    where: { isActive: true },
    select: { id: true, name: true, totalRevenue: true, healthScore: true },
    orderBy: { totalRevenue: 'desc' },
    take: 20,
  });
  res.json({ success: true, data: companies });
});

// GET /api/v1/analytics/my-performance — personal stats for STAFF
router.get('/my-performance', async (req: AuthRequest, res: Response) => {
  const uid = req.user!.id;
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [myLeads, myDeals, myClosedDeals, myTasks, myDoneTasksMonth, attendance] = await prisma.$transaction([
    prisma.lead.count({ where: { assignedToId: uid } }),
    prisma.deal.count({ where: { assignedToId: uid } }),
    prisma.deal.count({ where: { assignedToId: uid, stage: 'CLOSED_WON' } }),
    prisma.task.count({ where: { assignedToId: uid, status: { not: 'DONE' } } }),
    prisma.task.count({ where: { assignedToId: uid, status: 'DONE', updatedAt: { gte: startOfMonth } } }),
    prisma.attendance.findMany({
      where: { userId: uid, date: { gte: startOfMonth } },
      orderBy: { date: 'desc' },
    }),
  ]);

  const totalHoursMonth = attendance.reduce((s, a) => s + (a.hoursWorked || 0), 0);
  const presentDays = attendance.filter(a => ['PRESENT', 'LATE'].includes(a.status)).length;

  res.json({
    success: true,
    data: {
      myLeads, myDeals, myClosedDeals, myTasks, myDoneTasksMonth,
      attendanceDays: attendance.length,
      presentDays,
      totalHoursMonth: Math.round(totalHoursMonth * 10) / 10,
    },
  });
});

export default router;
