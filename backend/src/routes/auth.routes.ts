import { Router } from 'express';
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { authenticate, AuthRequest } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';
import { sendEmail, welcomeEmailHTML } from '../utils/emailService';

const router = Router();

// ─── Validation schemas ────────────────────────────────────────────────────
const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['ADMIN', 'MANAGER', 'STAFF', 'VIEW']).optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

// ─── Helpers ───────────────────────────────────────────────────────────────
function issueTokens(user: { id: string; role: string; email: string }) {
  const token = jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET!,
    { expiresIn: '15m' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: '7d' }
  );
  return { token, refreshToken };
}

function verificationEmailHTML(name: string, verifyUrl: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;padding:32px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border-top:4px solid #6366f1;">
    <h2 style="color:#6366f1;">Verify your email</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>Click the button below to verify your email address. This link expires in 24 hours.</p>
    <a href="${verifyUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;">Verify Email</a>
    <p style="margin-top:24px;color:#6b7280;font-size:12px;">If you did not create an account, you can safely ignore this email.</p>
  </div>
</body></html>`;
}

function resetPasswordEmailHTML(name: string, resetUrl: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;padding:32px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border-top:4px solid #ef4444;">
    <h2 style="color:#ef4444;">Reset your password</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>You requested a password reset. Click the button below — this link expires in 1 hour.</p>
    <a href="${resetUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#ef4444;color:#fff;border-radius:8px;text-decoration:none;font-weight:700;">Reset Password</a>
    <p style="margin-top:24px;color:#6b7280;font-size:12px;">If you did not request this, you can safely ignore this email.</p>
  </div>
</body></html>`;
}

// ─── POST /api/v1/auth/register ───────────────────────────────────────────
router.post('/register', authLimiter, async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(parsed.error.errors[0].message, 400);

  const { name, email, password, role } = parsed.data;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new AppError('Email already registered', 409);

  const hashed = await bcrypt.hash(password, 12);

  // Generate email verification token
  const emailVerifyToken = crypto.randomBytes(32).toString('hex');
  const emailVerifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      role: role || 'STAFF',
      emailVerifyToken,
      emailVerifyExpiry,
      emailVerified: false,
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  // Send verification email (non-blocking — failure is logged inside sendEmail)
  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${emailVerifyToken}`;
  sendEmail({
    to: email,
    subject: 'Verify your Haftusaar account',
    html: verificationEmailHTML(name, verifyUrl),
    template: 'VERIFY_EMAIL',
  }).catch(() => { /* logged inside sendEmail */ });

  res.status(201).json({
    success: true,
    message: 'Account created. Please check your email to verify your account before logging in.',
    data: { user },
  });
});

// ─── POST /api/v1/auth/verify-email ──────────────────────────────────────
router.post('/verify-email', async (req: Request, res: Response) => {
  const { token } = req.body;
  if (!token) throw new AppError('Verification token is required', 400);

  const user = await prisma.user.findFirst({
    where: {
      emailVerifyToken: token,
      emailVerifyExpiry: { gt: new Date() },
    },
  });
  if (!user) throw new AppError('Invalid or expired verification token', 400);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      emailVerifyToken: null,
      emailVerifyExpiry: null,
    },
  });

  // Send welcome email after verification (non-blocking)
  sendEmail({ to: user.email, subject: 'Welcome to Haftusaar', html: welcomeEmailHTML(user.name), template: 'WELCOME' }).catch(() => { /* logged inside sendEmail */ });

  res.json({ success: true, message: 'Email verified successfully. You can now log in.' });
});

// ─── POST /api/v1/auth/login ──────────────────────────────────────────────
router.post('/login', authLimiter, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(parsed.error.errors[0].message, 400);

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) throw new AppError('Invalid credentials', 401);

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new AppError('Invalid credentials', 401);

  if (!user.emailVerified) {
    throw new AppError('Please verify your email address before logging in. Check your inbox for the verification link.', 403);
  }

  const { token, refreshToken } = issueTokens(user);
  await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    data: {
      token,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
    },
  });
});

// ─── POST /api/v1/auth/refresh ────────────────────────────────────────────
router.post('/refresh', async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new AppError('Refresh token required', 401);

  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as { id: string };
  const user = await prisma.user.findUnique({ where: { id: decoded.id } });
  if (!user || user.refreshToken !== refreshToken) throw new AppError('Invalid refresh token', 401);

  const token = jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET!,
    { expiresIn: '15m' }
  );
  res.json({ success: true, data: { token } });
});

// ─── POST /api/v1/auth/logout ─────────────────────────────────────────────
router.post('/logout', authenticate, async (req: AuthRequest, res: Response) => {
  await prisma.user.update({ where: { id: req.user!.id }, data: { refreshToken: null } });
  res.clearCookie('refreshToken');
  res.json({ success: true, message: 'Logged out successfully' });
});

// ─── GET /api/v1/auth/me ──────────────────────────────────────────────────
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, role: true, avatar: true, createdAt: true, emailVerified: true },
  });
  res.json({ success: true, data: user });
});

// ─── POST /api/v1/auth/forgot-password ───────────────────────────────────
router.post('/forgot-password', authLimiter, async (req: Request, res: Response) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(parsed.error.errors[0].message, 400);

  const { email } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return success to prevent email enumeration attacks
  if (!user || !user.isActive) {
    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
    return;
  }

  const passwordResetToken = crypto.randomBytes(32).toString('hex');
  const passwordResetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordResetToken, passwordResetExpiry },
  });

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${passwordResetToken}`;
  sendEmail({
    to: user.email,
    subject: 'Reset your Haftusaar password',
    html: resetPasswordEmailHTML(user.name, resetUrl),
    template: 'PASSWORD_RESET',
  }).catch(() => { /* logged inside sendEmail */ });

  res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
});

// ─── POST /api/v1/auth/reset-password ────────────────────────────────────
router.post('/reset-password', authLimiter, async (req: Request, res: Response) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(parsed.error.errors[0].message, 400);

  const { token, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: {
      passwordResetToken: token,
      passwordResetExpiry: { gt: new Date() },
    },
  });
  if (!user) throw new AppError('Invalid or expired reset token', 400);

  const hashed = await bcrypt.hash(password, 12);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashed,
      passwordResetToken: null,
      passwordResetExpiry: null,
      // Invalidate all existing sessions
      refreshToken: null,
    },
  });

  res.json({ success: true, message: 'Password reset successfully. Please log in with your new password.' });
});

// ─── POST /api/v1/auth/resend-verification ───────────────────────────────
router.post('/resend-verification', authLimiter, async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) throw new AppError('Email is required', 400);

  const user = await prisma.user.findUnique({ where: { email } });

  // Prevent enumeration — always return success
  if (!user || user.emailVerified) {
    res.json({ success: true, message: 'If that account exists and is unverified, a new link has been sent.' });
    return;
  }

  const emailVerifyToken = crypto.randomBytes(32).toString('hex');
  const emailVerifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifyToken, emailVerifyExpiry },
  });

  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${emailVerifyToken}`;
  sendEmail({
    to: user.email,
    subject: 'Verify your Haftusaar account',
    html: verificationEmailHTML(user.name, verifyUrl),
    template: 'VERIFY_EMAIL',
  }).catch(() => { /* logged inside sendEmail */ });

  res.json({ success: true, message: 'If that account exists and is unverified, a new link has been sent.' });
});

export default router;
