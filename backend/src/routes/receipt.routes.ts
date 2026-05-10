import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { generatePDF, buildReceiptHTML } from '../utils/pdfGenerator';
import { sendEmail, paymentReceivedEmailHTML } from '../utils/emailService';

const createReceiptSchema = z.object({
  invoiceId: z.string().uuid('Invalid invoice ID'),
  amount: z.number().positive('Amount must be positive'),
  paymentMethod: z.enum(['UPI', 'NEFT', 'CASH', 'CARD', 'CHEQUE', 'BANK_TRANSFER']),
  transactionRef: z.string().max(200).optional().nullable(),
  paymentDate: z.string().datetime({ offset: true }).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

const round2 = (n: number) => Math.round(n * 100) / 100;

const router = Router();
router.use(authenticate);

// GET /api/v1/receipts
router.get('/', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const { companyId, invoiceId, page = '1', limit = '20' } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const where: any = {};
  if (companyId) where.companyId = companyId;
  if (invoiceId) where.invoiceId = invoiceId;

  const [receipts, total] = await prisma.$transaction([
    prisma.receipt.findMany({
      where, skip: (pageNum - 1) * limitNum, take: limitNum,
      include: { company: { select: { id: true, name: true } }, invoice: { select: { id: true, invoiceNumber: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.receipt.count({ where }),
  ]);
  res.json({ success: true, data: receipts, meta: { total } });
});

// POST /api/v1/receipts — Record payment
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createReceiptSchema), async (req: AuthRequest, res: Response) => {
  const { invoiceId, amount, paymentMethod, transactionRef, paymentDate, notes } = req.body;

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { company: true } });
  if (!invoice) throw new AppError('Invoice not found', 404);

  const settings = await prisma.companySettings.findFirst();

  // Wrap count+create in transaction to reduce duplicate-number race condition
  let receipt: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      receipt = await prisma.$transaction(async (tx) => {
        const count = await tx.receipt.count();
        const receiptNumber = `${settings?.receiptPrefix || 'RCP'}-${String(count + 1).padStart(4, '0')}`;
        return tx.receipt.create({
          data: {
            receiptNumber, invoiceId, companyId: invoice.companyId,
            amount, paymentMethod, transactionRef,
            paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
            notes,
          },
          include: { invoice: true, company: true },
        });
      });
      break;
    } catch (err: any) {
      if (err?.code === 'P2002' && attempt < 2) continue;
      throw err;
    }
  }

  // Update invoice paid amount
  const newAmountPaid = round2(invoice.amountPaid + amount);
  const newBalanceDue = round2(invoice.total - newAmountPaid);
  const newStatus = newBalanceDue <= 0 ? 'PAID' : newAmountPaid > 0 ? 'PARTIALLY_PAID' : 'UNPAID';

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { amountPaid: newAmountPaid, balanceDue: Math.max(0, newBalanceDue), status: newStatus as any },
  });

  // Update company revenue only when companyId is set
  if (invoice.companyId) {
    await prisma.company.update({
      where: { id: invoice.companyId },
      data: { totalRevenue: { increment: amount } },
    });
  }

  // Send payment received email (non-blocking)
  if (invoice.company?.email) {
    sendEmail({
      to: invoice.company.email,
      subject: `Payment Receipt ${receipt.receiptNumber}`,
      html: paymentReceivedEmailHTML(receipt.receiptNumber, invoice.company.name, amount),
      template: 'PAYMENT_RECEIVED',
      sentById: req.user!.id,
    }).catch(() => { /* logged inside sendEmail */ });
  }

  res.status(201).json({ success: true, data: receipt });
});

// GET /api/v1/receipts/:id
router.get('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const receipt = await prisma.receipt.findUnique({
    where: { id: req.params.id },
    include: { invoice: true, company: true },
  });
  if (!receipt) throw new AppError('Receipt not found', 404);
  res.json({ success: true, data: receipt });
});

// PATCH /api/v1/receipts/:id/verify
router.patch('/:id/verify', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const receipt = await prisma.receipt.update({
    where: { id: req.params.id },
    data: { verifiedByStaff: true, verifiedAt: new Date() },
  });
  res.json({ success: true, data: receipt });
});

// GET /api/v1/receipts/:id/pdf
router.get('/:id/pdf', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const receipt = await prisma.receipt.findUnique({
    where: { id: req.params.id },
    include: { invoice: true, company: true },
  });
  if (!receipt) throw new AppError('Receipt not found', 404);
  const settings = await prisma.companySettings.findFirst();
  const html = buildReceiptHTML(receipt, receipt.invoice, receipt.company, settings);
  const pdf = await generatePDF(html);
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${receipt.receiptNumber}.pdf"` });
  res.send(pdf);
});

// POST /api/v1/receipts/:id/send
router.post('/:id/send', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const receipt = await prisma.receipt.findUnique({
    where: { id: req.params.id },
    include: { invoice: true, company: true },
  });
  if (!receipt) throw new AppError('Receipt not found', 404);
  const settings = await prisma.companySettings.findFirst();
  const html = buildReceiptHTML(receipt, receipt.invoice, receipt.company, settings);
  const pdf = await generatePDF(html);
  const to = req.body.email || receipt.company?.email;
  if (!to) throw new AppError('No email address', 400);

  await sendEmail({
    to,
    subject: `Payment Receipt ${receipt.receiptNumber}`,
    html: paymentReceivedEmailHTML(receipt.receiptNumber, receipt.company?.name || 'Client', receipt.amount),
    attachments: [{ filename: `${receipt.receiptNumber}.pdf`, content: pdf, contentType: 'application/pdf' }],
    sentById: req.user!.id,
  });
  res.json({ success: true, message: 'Receipt sent' });
});

export default router;
