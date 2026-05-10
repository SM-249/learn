import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { sendEmail } from '../utils/emailService';
import { encrypt, decrypt, isEncrypted } from '../lib/crypto';

const router = Router();
router.use(authenticate);

// GET /api/v1/settings
router.get('/', async (_req, res: Response) => {
  const settings = await prisma.companySettings.findFirst() as any;
  // Never expose the raw SMTP password — mask it in the response
  if (settings?.smtpPass) {
    settings.smtpPass = '••••••••';
  }
  if (settings?.mailerApiKey) {
    settings.mailerApiKey = '••••••••';
  }
  res.json({ success: true, data: settings });
});

// POST /api/v1/settings — Create or update (upsert)
router.post('/', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  // Only pick fields that exist in the CompanySettings schema
  const {
    name, logo, signature, gstin, pan, address, city, state, pincode,
    phone, email, website, currency, invoicePrefix, quotePrefix, receiptPrefix,
    paymentTerms, footerNote, bankName, bankAccount, bankIfsc, bankBranch, upiId,
    smtpHost, smtpPort, smtpUser, smtpPass, smtpFrom, smtpReplyTo,
    mailerProvider, mailerApiKey, mailerApiFrom,
  } = req.body;

  const data: any = {
    name, logo, signature, gstin, pan, address, city, state, pincode,
    phone, email, website, currency, invoicePrefix, quotePrefix, receiptPrefix,
    paymentTerms, footerNote, bankName, bankAccount, bankIfsc, bankBranch, upiId,
    smtpHost, smtpUser, smtpPass, smtpFrom, smtpReplyTo,
    mailerProvider, mailerApiKey, mailerApiFrom,
  };
  if (smtpPort !== undefined) data.smtpPort = smtpPort ? parseInt(smtpPort) : null;

  // Encrypt SMTP password before storing — only if it's a new plaintext value (not the masked "••••••••")
  if (data.smtpPass && data.smtpPass !== '••••••••' && !isEncrypted(data.smtpPass)) {
    data.smtpPass = encrypt(data.smtpPass);
  } else if (data.smtpPass === '••••••••') {
    // Client sent back the masked value — keep the existing encrypted value
    delete data.smtpPass;
  }

  // Same for mailerApiKey
  if (data.mailerApiKey && data.mailerApiKey !== '••••••••' && !isEncrypted(data.mailerApiKey)) {
    data.mailerApiKey = encrypt(data.mailerApiKey);
  } else if (data.mailerApiKey === '••••••••') {
    delete data.mailerApiKey;
  }

  // Remove undefined keys so existing values aren't wiped
  Object.keys(data).forEach(k => data[k] === undefined && delete data[k]);

  const existing = await prisma.companySettings.findFirst();
  const settings = existing
    ? await prisma.companySettings.update({ where: { id: existing.id }, data })
    : await prisma.companySettings.create({ data: { ...data, name: name || 'My Company' } });
  res.json({ success: true, data: settings });
});

// GET /api/v1/settings/lead-sources
router.get('/lead-sources', async (_req, res: Response) => {
  const sources = await prisma.leadSource.findMany({ orderBy: { name: 'asc' } });
  res.json({ success: true, data: sources });
});

router.post('/lead-sources', authorize('ADMIN', 'MANAGER'), async (req: AuthRequest, res: Response) => {
  const source = await prisma.leadSource.create({ data: req.body });
  res.status(201).json({ success: true, data: source });
});

router.delete('/lead-sources/:id', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  await prisma.leadSource.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Lead source deleted' });
});

// GET /api/v1/settings/notification-rules
router.get('/notification-rules', async (_req, res: Response) => {
  const rules = await prisma.notificationRule.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ success: true, data: rules });
});

router.post('/notification-rules', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const rule = await prisma.notificationRule.create({ data: req.body });
  res.status(201).json({ success: true, data: rule });
});

router.put('/notification-rules/:id', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const rule = await prisma.notificationRule.update({ where: { id: req.params.id }, data: req.body });
  res.json({ success: true, data: rule });
});

router.delete('/notification-rules/:id', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  await prisma.notificationRule.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Rule deleted' });
});

// POST /api/v1/settings/test-email — Send a test email with current mailer config
router.post('/test-email', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { to } = req.body;
  if (!to) {
    res.status(400).json({ success: false, message: 'Recipient email (to) is required' });
    return;
  }
  const sent = await sendEmail({
    to,
    subject: 'Haftusaar — Test Email',
    html: `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;padding:32px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border-top:4px solid #6366f1;">
    <h2 style="color:#6366f1;">Test Email ✓</h2>
    <p>Your Haftusaar mailer is configured correctly and working.</p>
    <p style="margin-top:24px;color:#6b7280;font-size:12px;">Sent from Haftusaar Mail Setup</p>
  </div>
</body></html>`,
    sentById: req.user!.id,
  });
  res.json({ success: sent, message: sent ? 'Test email sent successfully' : 'Failed to send test email — check your mailer settings' });
});

export default router;
