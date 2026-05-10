import nodemailer from 'nodemailer';
import { logger } from './logger';
import { prisma } from '../lib/prisma';
import { decrypt, isEncrypted } from '../lib/crypto';

// ─── Provider helpers ───────────────────────────────────────────────────────

/** Strip HTML tags to produce a plain-text fallback (avoids spam filters that penalise HTML-only mail) */
function htmlToText(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function sendViaSmtp(
  s: any,
  from: string,
  replyTo: string | undefined,
  to: string | string[],
  subject: string,
  html: string,
  attachments?: SendEmailOptions['attachments'],
) {
  const host = s?.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = s?.smtpPort || parseInt(process.env.SMTP_PORT || '587');
  const user = s?.smtpUser || process.env.SMTP_USER;
  const rawPass = s?.smtpPass || process.env.SMTP_PASS || '';
  // Decrypt if stored as encrypted blob; otherwise use as-is (env var is plaintext)
  const pass = rawPass && isEncrypted(rawPass) ? decrypt(rawPass) : rawPass;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
  });

  await transporter.sendMail({
    from,
    replyTo,
    to,
    subject,
    // Plain-text version improves deliverability — spam filters flag HTML-only emails
    text: htmlToText(html),
    html,
    attachments,
    headers: {
      // Prevent auto-reply loops
      'X-Auto-Response-Suppress': 'OOF, AutoReply',
      // Proper Message-ID with real domain (malformed IDs increase spam score)
      'Message-ID': `<${Date.now()}.${Math.random().toString(36).slice(2)}@haftusaar.com>`,
      // Identify the mailer
      'X-Mailer': 'Haftusaar CRM',
      // List-Unsubscribe helps inbox placement with Gmail/Yahoo (required for bulk senders)
      'List-Unsubscribe': `<mailto:unsubscribe@haftusaar.com>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  });
}

async function sendViaResend(apiKey: string, from: string, to: string | string[], subject: string, html: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend API error (${res.status}): ${body}`);
  }
}

async function sendViaSendGrid(apiKey: string, from: string, to: string | string[], subject: string, html: string) {
  const toArr = Array.isArray(to) ? to : [to];
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: { email: from },
      personalizations: [{ to: toArr.map(email => ({ email })) }],
      subject,
      content: [{ type: 'text/html', value: html }],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`SendGrid API error (${res.status}): ${body}`);
  }
}

async function sendViaMailgun(apiKey: string, from: string, to: string | string[], subject: string, html: string) {
  // Mailgun domain must be embedded in apiKey as "domain|key"
  const [domain, key] = apiKey.split('|');
  if (!domain || !key) throw new Error('Mailgun apiKey must be formatted as "yourdomain.com|your-api-key"');
  const toStr = Array.isArray(to) ? to.join(',') : to;
  const body = new URLSearchParams({ from, to: toStr, subject, html });
  const res = await fetch(`https://api.mailgun.net/v3/${domain}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`api:${key}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mailgun API error (${res.status}): ${text}`);
  }
}

// ─── Public interface ───────────────────────────────────────────────────────

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType: string;
  }>;
  template?: string;
  sentById?: string;
}

export async function sendEmail(opts: SendEmailOptions): Promise<boolean> {
  const logEntry = await prisma.emailLog.create({
    data: {
      to: Array.isArray(opts.to) ? opts.to.join(',') : opts.to,
      subject: opts.subject,
      template: opts.template,
      status: 'PENDING',
      sentById: opts.sentById,
    },
  });

  try {
    const s = await prisma.companySettings.findFirst() as any;
    const provider: string = s?.mailerProvider || process.env.MAILER_PROVIDER || 'smtp';
    const from = s?.smtpFrom || process.env.SMTP_FROM || 'Haftusaar <noreply@haftusaar.com>';

    switch (provider) {
      case 'resend': {
        const rawKey = s?.mailerApiKey || process.env.MAILER_API_KEY || '';
        const apiKey = rawKey && isEncrypted(rawKey) ? decrypt(rawKey) : rawKey;
        const apiFrom = s?.mailerApiFrom || process.env.MAILER_API_FROM || from;
        await sendViaResend(apiKey, apiFrom, opts.to, opts.subject, opts.html);
        break;
      }
      case 'sendgrid': {
        const rawKey = s?.mailerApiKey || process.env.MAILER_API_KEY || '';
        const apiKey = rawKey && isEncrypted(rawKey) ? decrypt(rawKey) : rawKey;
        const apiFrom = s?.mailerApiFrom || process.env.MAILER_API_FROM || from;
        await sendViaSendGrid(apiKey, apiFrom, opts.to, opts.subject, opts.html);
        break;
      }
      case 'mailgun': {
        const rawKey = s?.mailerApiKey || process.env.MAILER_API_KEY || '';
        const apiKey = rawKey && isEncrypted(rawKey) ? decrypt(rawKey) : rawKey;
        const apiFrom = s?.mailerApiFrom || process.env.MAILER_API_FROM || from;
        await sendViaMailgun(apiKey, apiFrom, opts.to, opts.subject, opts.html);
        break;
      }
      default: {
        const replyTo = s?.smtpReplyTo || process.env.SMTP_REPLY_TO;
        await sendViaSmtp(s, from, replyTo, opts.to, opts.subject, opts.html, opts.attachments);
      }
    }

    await prisma.emailLog.update({
      where: { id: logEntry.id },
      data: { status: 'SENT', sentAt: new Date() },
    });

    logger.info(`Email sent to ${opts.to} via ${provider} — ${opts.subject}`);
    return true;
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    await prisma.emailLog.update({
      where: { id: logEntry.id },
      data: { status: 'FAILED', error },
    });
    logger.error('Email send failed:', err);
    return false;
  }
}

// ─── Standard Email Templates ──────────────────────────────────────────────
export function welcomeEmailHTML(name: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;padding:32px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border-top:4px solid #6366f1;">
    <h2 style="color:#6366f1;">Welcome to Haftusaar 👋</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>Your account has been created. You can now access Haftusaar and manage your leads, deals, clients, and more.</p>
    <a href="${process.env.FRONTEND_URL}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;">Login to Haftusaar</a>
    <p style="margin-top:24px;color:#6b7280;font-size:12px;">Haftusaar Team</p>
  </div>
</body></html>`;
}

export function invoiceSentEmailHTML(invoiceNumber: string, clientName: string, amount: number, dueDate?: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;padding:32px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border-top:4px solid #6366f1;">
    <h2 style="color:#6366f1;">Invoice ${invoiceNumber}</h2>
    <p>Dear <strong>${clientName}</strong>,</p>
    <p>Please find the attached invoice for <strong>₹${amount.toFixed(2)}</strong>.</p>
    ${dueDate ? `<p>Payment is due by <strong>${dueDate}</strong>.</p>` : ''}
    <p style="margin-top:24px;color:#6b7280;font-size:12px;">Haftusaar Team</p>
  </div>
</body></html>`;
}

export function paymentReminderEmailHTML(invoiceNumber: string, clientName: string, amount: number, daysOverdue: number): string {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;padding:32px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border-top:4px solid #ef4444;">
    <h2 style="color:#ef4444;">Payment Reminder</h2>
    <p>Dear <strong>${clientName}</strong>,</p>
    <p>This is a reminder that Invoice <strong>${invoiceNumber}</strong> for <strong>₹${amount.toFixed(2)}</strong> is <strong>${daysOverdue} days overdue</strong>.</p>
    <p>Please make your payment at the earliest to avoid any late fees.</p>
    <p style="margin-top:24px;color:#6b7280;font-size:12px;">Haftusaar Team</p>
  </div>
</body></html>`;
}

export function paymentReceivedEmailHTML(receiptNumber: string, clientName: string, amount: number): string {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;padding:32px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border-top:4px solid #16a34a;">
    <h2 style="color:#16a34a;">Payment Received ✓</h2>
    <p>Dear <strong>${clientName}</strong>,</p>
    <p>We have received your payment of <strong>₹${amount.toFixed(2)}</strong>. Receipt Number: <strong>${receiptNumber}</strong>.</p>
    <p>Thank you for your prompt payment!</p>
    <p style="margin-top:24px;color:#6b7280;font-size:12px;">Haftusaar Team</p>
  </div>
</body></html>`;
}
