import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { generatePDF, buildInvoiceHTML } from '../utils/pdfGenerator';
import { sendEmail, invoiceSentEmailHTML, paymentReminderEmailHTML } from '../utils/emailService';
import { isUUID } from '../utils/slugify';

const invoiceItemSchema = z.object({
  description: z.string().min(1, 'Item description is required').max(500),
  hsn: z.string().max(20).optional().nullable(),
  qty: z.number().positive('Quantity must be positive'),
  unit: z.string().max(20).optional().default('Nos'),
  rate: z.number().nonnegative('Rate must be non-negative'),
  taxPercent: z.number().min(0).max(100).optional().default(18),
  sortOrder: z.number().int().optional().default(0),
});

const createInvoiceSchema = z.object({
  title: z.string().min(1, 'Invoice title is required').max(300),
  companyId: z.string().uuid().optional().nullable(),
  dealId: z.string().uuid().optional().nullable(),
  dueDate: z.string().datetime({ offset: true }).optional().nullable(),
  items: z.array(invoiceItemSchema).optional().default([]),
  discountPercent: z.number().min(0).max(100).optional().default(0),
  taxPercent: z.number().min(0).max(100).optional().default(18),
  notes: z.string().max(2000).optional().nullable(),
  terms: z.string().max(2000).optional().nullable(),
});

const updateInvoiceSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  status: z.enum(['UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE']).optional(),
  dueDate: z.string().datetime({ offset: true }).optional().nullable(),
  items: z.array(invoiceItemSchema).optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  taxPercent: z.number().min(0).max(100).optional(),
  notes: z.string().max(2000).optional().nullable(),
  terms: z.string().max(2000).optional().nullable(),
});

const router = Router();
router.use(authenticate);

const round2 = (n: number) => Math.round(n * 100) / 100;

async function resolveInvoiceId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const invoice = await prisma.invoice.findUnique({ where: { invoiceNumber: param.toUpperCase() } });
  if (!invoice) throw new AppError('Invoice not found', 404);
  return invoice.id;
}

/** Convert empty string / null / "undefined" to undefined so Prisma skips the FK */
const fk = (v: any) => (v && v !== 'undefined' ? v : undefined);

// GET /api/v1/invoices
router.get('/', async (req: AuthRequest, res: Response) => {
  const { companyId, status, page = '1', limit = '20' } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const where: any = {};
  if (companyId) where.companyId = companyId;
  if (status) where.status = status;

  const [invoices, total] = await prisma.$transaction([
    prisma.invoice.findMany({
      where, skip: (pageNum - 1) * limitNum, take: limitNum,
      include: { company: { select: { id: true, name: true } }, _count: { select: { items: true, receipts: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.invoice.count({ where }),
  ]);
  res.json({ success: true, data: invoices, meta: { total } });
});

// POST /api/v1/invoices
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createInvoiceSchema), async (req: AuthRequest, res: Response) => {
  const { companyId, dealId, title, dueDate, items = [], discountPercent = 0, taxPercent = 18, notes, terms } = req.body;
  if (!title) throw new AppError('Invoice title is required', 400);

  const settings = await prisma.companySettings.findFirst();

  const subtotal    = round2(items.reduce((s: number, i: any) => s + i.qty * i.rate, 0));
  const discountAmount = round2((subtotal * discountPercent) / 100);
  const taxable     = round2(subtotal - discountAmount);
  const taxAmount   = round2((taxable * taxPercent) / 100);
  const total       = round2(taxable + taxAmount);

  // Wrap count+create in transaction to reduce duplicate-number race condition
  let invoice: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      invoice = await prisma.$transaction(async (tx) => {
        const count = await tx.invoice.count();
        const invoiceNumber = `${settings?.invoicePrefix || 'INV'}-${String(count + 1).padStart(4, '0')}`;
        return tx.invoice.create({
          data: {
            invoiceNumber, companyId: fk(companyId), dealId: fk(dealId), title, status: 'UNPAID',
            dueDate: dueDate ? new Date(dueDate) : undefined,
            subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total,
            amountPaid: 0, balanceDue: total, notes, terms,
            items: {
              create: items.map((item: any, idx: number) => ({
                description: item.description, hsn: item.hsn,
                qty: parseFloat(item.qty || 1), unit: item.unit || 'Nos', rate: parseFloat(item.rate || 0),
                taxPercent: parseFloat(item.taxPercent || taxPercent),
                taxAmount: round2((item.qty * item.rate * (item.taxPercent || taxPercent)) / 100),
                total: round2(item.qty * item.rate * (1 + (item.taxPercent || taxPercent) / 100)),
                sortOrder: idx,
              })),
            },
          },
          include: { company: true, items: true },
        });
      });
      break;
    } catch (err: any) {
      if (err?.code === 'P2002' && attempt < 2) continue;
      throw err;
    }
  }

  res.status(201).json({ success: true, data: invoice });
});

// GET /api/v1/invoices/:id  (accepts UUID or invoiceNumber e.g. INV-0001)
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveInvoiceId(req.params.id);
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } }, receipts: true, quote: true },
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  res.json({ success: true, data: invoice });
});

// PUT /api/v1/invoices/:id
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateInvoiceSchema), async (req: AuthRequest, res: Response) => {
  const id = await resolveInvoiceId(req.params.id);
  const { title, status, dueDate, items, discountPercent = 0, taxPercent = 18, notes, terms } = req.body;

  let totals = {};
  if (items) {
    const subtotal    = round2(items.reduce((s: number, i: any) => s + i.qty * i.rate, 0));
    const discountAmount = round2((subtotal * discountPercent) / 100);
    const taxable     = round2(subtotal - discountAmount);
    const taxAmount   = round2((taxable * taxPercent) / 100);
    const total       = round2(taxable + taxAmount);
    totals = { subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total, balanceDue: total };

    await prisma.invoiceItem.deleteMany({ where: { invoiceId: id } });
    await prisma.invoiceItem.createMany({
      data: items.map((item: any, idx: number) => ({
        invoiceId: id,
        description: item.description, hsn: item.hsn,
        qty: parseFloat(item.qty || 1), unit: item.unit || 'Nos', rate: parseFloat(item.rate || 0),
        taxPercent: parseFloat(item.taxPercent || taxPercent),
        taxAmount: round2((item.qty * item.rate * (item.taxPercent || taxPercent)) / 100),
        total: round2(item.qty * item.rate * (1 + (item.taxPercent || taxPercent) / 100)),
        sortOrder: idx,
      })),
    });
  }

  const invoice = await prisma.invoice.update({
    where: { id },
    data: { title, status, dueDate: dueDate ? new Date(dueDate) : undefined, notes, terms, ...totals },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } } },
  });
  res.json({ success: true, data: invoice });
});

// DELETE /api/v1/invoices/:id
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveInvoiceId(req.params.id);
  try {
    await prisma.invoice.delete({ where: { id } });
  } catch (err: any) {
    if (err?.code === 'P2025') throw new AppError('Invoice not found', 404);
    throw err;
  }
  res.json({ success: true, message: 'Invoice deleted' });
});

// GET /api/v1/invoices/:id/pdf
router.get('/:id/pdf', async (req: AuthRequest, res: Response) => {
  const id = await resolveInvoiceId(req.params.id);
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  const settings = await prisma.companySettings.findFirst();
  const html = buildInvoiceHTML(invoice, invoice.company, settings);
  const pdf = await generatePDF(html);
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${invoice.invoiceNumber}.pdf"` });
  res.send(pdf);
});

// POST /api/v1/invoices/:id/send
router.post('/:id/send', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveInvoiceId(req.params.id);
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  const settings = await prisma.companySettings.findFirst();
  const html = buildInvoiceHTML(invoice, invoice.company, settings);
  const pdf = await generatePDF(html);
  const to = req.body.email || invoice.company?.email;
  if (!to) throw new AppError('No email address', 400);

  await sendEmail({
    to,
    subject: `Invoice ${invoice.invoiceNumber}`,
    html: invoiceSentEmailHTML(invoice.invoiceNumber, invoice.company?.name || 'Client', invoice.total, invoice.dueDate?.toLocaleDateString('en-IN')),
    attachments: [{ filename: `${invoice.invoiceNumber}.pdf`, content: pdf, contentType: 'application/pdf' }],
    sentById: req.user!.id,
  });
  res.json({ success: true, message: 'Invoice sent' });
});

// POST /api/v1/invoices/:id/reminder
router.post('/:id/reminder', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveInvoiceId(req.params.id);
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { company: true },
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  const to = req.body.email || invoice.company?.email;
  if (!to) throw new AppError('No email address', 400);
  const daysOverdue = invoice.dueDate ? Math.floor((Date.now() - invoice.dueDate.getTime()) / 86400000) : 0;

  await sendEmail({
    to,
    subject: `Payment Reminder: Invoice ${invoice.invoiceNumber}`,
    html: paymentReminderEmailHTML(invoice.invoiceNumber, invoice.company?.name || 'Client', invoice.balanceDue, daysOverdue),
    template: 'PAYMENT_REMINDER',
    sentById: req.user!.id,
  });
  res.json({ success: true, message: 'Reminder sent' });
});

export default router;
