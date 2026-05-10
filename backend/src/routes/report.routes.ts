import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { generatePDF } from '../utils/pdfGenerator';

const router = Router();
router.use(authenticate);

// GET /api/v1/reports/revenue
router.get('/revenue', async (req: AuthRequest, res: Response) => {
  const { startDate, endDate, groupBy = 'month' } = req.query as Record<string, string>;
  const where: any = {};
  if (startDate || endDate) {
    where.paymentDate = {};
    if (startDate) where.paymentDate.gte = new Date(startDate);
    if (endDate) where.paymentDate.lte = new Date(endDate);
  }

  const receipts = await prisma.receipt.findMany({
    where,
    include: { company: { select: { id: true, name: true } } },
    orderBy: { paymentDate: 'asc' },
  });

  res.json({ success: true, data: receipts });
});

// GET /api/v1/reports/deals
router.get('/deals', async (req: AuthRequest, res: Response) => {
  const { startDate, endDate, stage } = req.query as Record<string, string>;
  const where: any = {};
  if (stage) where.stage = stage;
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  const deals = await prisma.deal.findMany({
    where,
    include: {
      company: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: deals });
});

// GET /api/v1/reports/outstanding
router.get('/outstanding', async (_req: AuthRequest, res: Response) => {
  const invoices = await prisma.invoice.findMany({
    where: { status: { not: 'PAID' } },
    include: { company: { select: { id: true, name: true, phone: true, email: true } } },
    orderBy: { dueDate: 'asc' },
  });
  res.json({ success: true, data: invoices });
});

// GET /api/v1/reports/client-health
router.get('/client-health', async (_req: AuthRequest, res: Response) => {
  const companies = await prisma.company.findMany({
    where: { isActive: true },
    select: {
      id: true, name: true, healthScore: true, totalRevenue: true,
      _count: { select: { invoices: true, deals: true } },
    },
    orderBy: { healthScore: 'asc' },
  });

  const healthy = companies.filter(c => c.healthScore >= 70);
  const atRisk = companies.filter(c => c.healthScore >= 40 && c.healthScore < 70);
  const churned = companies.filter(c => c.healthScore < 40);

  res.json({ success: true, data: { healthy, atRisk, churned, all: companies } });
});

export default router;
