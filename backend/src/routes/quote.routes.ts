import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import { generatePDF, buildQuoteHTML } from '../utils/pdfGenerator';
import { sendEmail, invoiceSentEmailHTML } from '../utils/emailService';
import { isUUID } from '../utils/slugify';

const quoteItemSchema = z.object({
  description: z.string().min(1, 'Item description is required').max(500),
  hsn: z.string().max(20).optional().nullable(),
  qty: z.number().positive('Quantity must be positive'),
  unit: z.string().max(20).optional().default('Nos'),
  rate: z.number().nonnegative('Rate must be non-negative'),
  discountPercent: z.number().min(0).max(100).optional().default(0),
  taxPercent: z.number().min(0).max(100).optional().default(18),
  sortOrder: z.number().int().optional().default(0),
});

const createQuoteSchema = z.object({
  title: z.string().min(1, 'Quote title is required').max(300),
  companyId: z.string().uuid().optional().nullable(),
  dealId: z.string().uuid().optional().nullable(),
  validUntil: z.string().datetime({ offset: true }).optional().nullable(),
  items: z.array(quoteItemSchema).optional().default([]),
  discountPercent: z.number().min(0).max(100).optional().default(0),
  taxPercent: z.number().min(0).max(100).optional().default(18),
  notes: z.string().max(2000).optional().nullable(),
  terms: z.string().max(2000).optional().nullable(),
  template: z.string().max(50).optional().default('classic'),
  newClient: z.object({ name: z.string().min(1), email: z.string().email().optional() }).optional().nullable(),
  builderState: z.any().optional(),
});

const router = Router();
router.use(authenticate);

const round2 = (n: number) => Math.round(n * 100) / 100;

async function resolveQuoteId(param: string): Promise<string> {
  if (isUUID(param)) return param;
  const quote = await prisma.quote.findUnique({ where: { quoteNumber: param.toUpperCase() } });
  if (!quote) throw new AppError('Quote not found', 404);
  return quote.id;
}

const fk = (v: any) => (v && v !== 'undefined' ? v : undefined);

/**
 * Calculate quote totals. Item-level discounts are applied first (per-item),
 * then the quote-level discount is applied to the remaining subtotal.
 */
function calcTotals(items: any[], discountPercent: number, taxPercent: number) {
  // Subtotal after item-level discounts
  const subtotal = round2(items.reduce((sum, i) => {
    const lineAmt = i.qty * i.rate;
    const lineDisc = lineAmt * (i.discountPercent || 0) / 100;
    return sum + (lineAmt - lineDisc);
  }, 0));
  const discountAmount = round2((subtotal * discountPercent) / 100);
  const taxable = round2(subtotal - discountAmount);
  const taxAmount = round2((taxable * taxPercent) / 100);
  const total = round2(taxable + taxAmount);
  return { subtotal, discountAmount, taxAmount, total };
}

// GET /api/v1/quotes
router.get('/', async (req: AuthRequest, res: Response) => {
  const { companyId, status, search, page = '1', limit = '20' } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const where: any = {};
  if (companyId) where.companyId = companyId;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { quoteNumber: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { company: { name: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const [quotes, total] = await prisma.$transaction([
    prisma.quote.findMany({
      where, skip: (pageNum - 1) * limitNum, take: limitNum,
      include: { company: { select: { id: true, name: true, email: true, slug: true } }, items: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.quote.count({ where }),
  ]);
  res.json({ success: true, data: quotes, meta: { total } });
});

// POST /api/v1/quotes
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createQuoteSchema), async (req: AuthRequest, res: Response) => {
  const { companyId, dealId, title, validUntil, items = [], discountPercent = 0, taxPercent = 18, notes, terms, template = 'classic', newClient, builderState } = req.body;
  if (!title) throw new AppError('Quote title is required', 400);

  // Auto-create company for first-time / walk-in clients
  let resolvedCompanyId = companyId || undefined;
  if (!resolvedCompanyId && newClient?.name) {
    const created = await prisma.company.create({
      data: {
        name: newClient.name,
        email: newClient.email || null,
        phone: newClient.phone || null,
        address: newClient.address || null,
        gstin: newClient.gstin || null,
      },
    });
    resolvedCompanyId = created.id;
  }

  const settings = await prisma.companySettings.findFirst();
  const { subtotal, discountAmount, taxAmount, total } = calcTotals(items, discountPercent, taxPercent);

  // Wrap count+create in transaction to reduce duplicate-number race condition
  let quote: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      quote = await prisma.$transaction(async (tx) => {
        const count = await tx.quote.count();
        const quoteNumber = `${settings?.quotePrefix || 'QUO'}-${String(count + 1).padStart(4, '0')}`;
        return tx.quote.create({
          data: {
            quoteNumber, companyId: fk(resolvedCompanyId), dealId: fk(dealId), title, status: 'DRAFT',
            validUntil: validUntil ? new Date(validUntil) : undefined,
            subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total,
            notes, terms, template,
            builderState: builderState || null,
            items: {
              create: items.map((item: any, idx: number) => {
                const lineAmt = item.qty * item.rate;
                const lineDisc = lineAmt * (item.discountPercent || 0) / 100;
                const lineAfterDisc = lineAmt - lineDisc;
                const itemTaxPct = parseFloat(item.taxPercent || taxPercent);
                return {
                  description: item.description,
                  hsn: item.hsn,
                  qty: parseFloat(item.qty || 1),
                  unit: item.unit || 'Nos',
                  rate: parseFloat(item.rate || 0),
                  discountPercent: parseFloat(item.discountPercent || 0),
                  taxPercent: itemTaxPct,
                  taxAmount: round2(lineAfterDisc * itemTaxPct / 100),
                  total: round2(lineAfterDisc * (1 + itemTaxPct / 100)),
                  sortOrder: idx,
                };
              }),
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

  res.status(201).json({ success: true, data: quote });
});

// GET /api/v1/quotes/:id  (accepts UUID or quoteNumber e.g. QUO-0001)
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = await resolveQuoteId(req.params.id);
  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } }, deal: true },
  });
  if (!quote) throw new AppError('Quote not found', 404);
  res.json({ success: true, data: quote });
});

// PUT /api/v1/quotes/:id
router.put('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveQuoteId(req.params.id);
  const { title, status, validUntil, items, discountPercent = 0, taxPercent = 18, notes, terms, template, builderState } = req.body;

  let totals = {};
  if (items) {
    const { subtotal, discountAmount, taxAmount, total } = calcTotals(items, discountPercent, taxPercent);
    totals = { subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total };

    await prisma.quoteItem.deleteMany({ where: { quoteId: id } });
    await prisma.quoteItem.createMany({
      data: items.map((item: any, idx: number) => {
        const lineAmt = item.qty * item.rate;
        const lineDisc = lineAmt * (item.discountPercent || 0) / 100;
        const lineAfterDisc = lineAmt - lineDisc;
        const itemTaxPct = parseFloat(item.taxPercent || taxPercent);
        return {
          quoteId: id,
          description: item.description,
          hsn: item.hsn,
          qty: parseFloat(item.qty || 1),
          unit: item.unit || 'Nos',
          rate: parseFloat(item.rate || 0),
          discountPercent: parseFloat(item.discountPercent || 0),
          taxPercent: itemTaxPct,
          taxAmount: round2(lineAfterDisc * itemTaxPct / 100),
          total: round2(lineAfterDisc * (1 + itemTaxPct / 100)),
          sortOrder: idx,
        };
      }),
    });
  }

  const quote = await prisma.quote.update({
    where: { id },
    data: { title, status, validUntil: validUntil ? new Date(validUntil) : undefined, notes, terms, ...(template ? { template } : {}), ...(builderState ? { builderState } : {}), ...totals },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } } },
  });
  res.json({ success: true, data: quote });
});

// DELETE /api/v1/quotes/:id
router.delete('/:id', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveQuoteId(req.params.id);
  try {
    await prisma.quote.delete({ where: { id } });
  } catch (err: any) {
    if (err?.code === 'P2025') throw new AppError('Quote not found', 404);
    throw err;
  }
  res.json({ success: true, message: 'Quote deleted' });
});

// GET /api/v1/quotes/:id/pdf
router.get('/:id/pdf', async (req: AuthRequest, res: Response) => {
  const id = await resolveQuoteId(req.params.id);
  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!quote) throw new AppError('Quote not found', 404);
  const settings = await prisma.companySettings.findFirst();
  const html = buildQuoteHTML(quote, quote.company, settings);
  const pdf = await generatePDF(html);
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${quote.quoteNumber}.pdf"` });
  res.send(pdf);
});

// POST /api/v1/quotes/:id/send — Send by email
router.post('/:id/send', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveQuoteId(req.params.id);
  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { company: true, items: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!quote) throw new AppError('Quote not found', 404);
  const settings = await prisma.companySettings.findFirst();
  const html = buildQuoteHTML(quote, quote.company, settings);
  const pdf = await generatePDF(html);
  const to = req.body.email || quote.company?.email;
  if (!to) throw new AppError('No email address found', 400);

  await sendEmail({
    to,
    subject: `Quotation ${quote.quoteNumber} from ${settings?.name || 'Haftusaar'}`,
    html: invoiceSentEmailHTML(quote.quoteNumber, quote.company?.name || 'Client', quote.total),
    attachments: [{ filename: `${quote.quoteNumber}.pdf`, content: pdf, contentType: 'application/pdf' }],
    sentById: req.user!.id,
  });

  await prisma.quote.update({ where: { id }, data: { status: 'SENT' } });
  res.json({ success: true, message: 'Quote sent successfully' });
});

// POST /api/v1/quotes/:id/convert-to-invoice
router.post('/:id/convert-to-invoice', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const id = await resolveQuoteId(req.params.id);
  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { items: true, invoice: true },
  });
  if (!quote) throw new AppError('Quote not found', 404);
  if (quote.invoice) throw new AppError('Invoice already created for this quote', 409);

  const settings = await prisma.companySettings.findFirst();

  // Wrap count+create in transaction to reduce duplicate-number race condition
  let invoice: any;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      invoice = await prisma.$transaction(async (tx) => {
        const count = await tx.invoice.count();
        const invoiceNumber = `${settings?.invoicePrefix || 'INV'}-${String(count + 1).padStart(4, '0')}`;
        return tx.invoice.create({
          data: {
            invoiceNumber, quoteId: quote.id, companyId: quote.companyId, dealId: quote.dealId,
            title: quote.title, status: 'UNPAID',
            subtotal: quote.subtotal, discountPercent: quote.discountPercent, discountAmount: quote.discountAmount,
            taxPercent: quote.taxPercent, taxAmount: quote.taxAmount, total: quote.total,
            amountPaid: 0, balanceDue: quote.total, notes: quote.notes, terms: quote.terms,
            items: {
              create: quote.items.map((item: any) => ({
                description: item.description, hsn: item.hsn, qty: item.qty,
                unit: item.unit, rate: item.rate, taxPercent: item.taxPercent,
                taxAmount: item.taxAmount, total: item.total, sortOrder: item.sortOrder,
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

  await prisma.quote.update({ where: { id: quote.id }, data: { status: 'ACCEPTED' } });
  res.status(201).json({ success: true, data: invoice });
});

export default router;
