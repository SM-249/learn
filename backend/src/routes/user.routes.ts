import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { validate } from '../middleware/validate';
import bcrypt from 'bcryptjs';

const router = Router();
router.use(authenticate);

const createUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['ADMIN', 'MANAGER', 'STAFF', 'VIEW']).optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'STAFF', 'VIEW']).optional(),
  isActive: z.boolean().optional(),
  avatar: z.string().url('Invalid avatar URL').nullable().optional(),
});

// GET /api/v1/users
router.get('/', authorize('ADMIN', 'MANAGER'), async (_req, res: Response) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, isActive: true, avatar: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: users });
});

// POST /api/v1/users
router.post('/', authorize('ADMIN'), validate(createUserSchema), async (req: AuthRequest, res: Response) => {
  const { name, email, password, role } = req.body;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new AppError('Email already in use', 409);
  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role: role || 'STAFF', emailVerified: true },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });
  res.status(201).json({ success: true, data: user });
});

// PUT /api/v1/users/:id
router.put('/:id', authorize('ADMIN'), validate(updateUserSchema), async (req: AuthRequest, res: Response) => {
  const { name, role, isActive, avatar } = req.body;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { name, role, isActive, avatar },
    select: { id: true, name: true, email: true, role: true, isActive: true, avatar: true },
  });
  res.json({ success: true, data: user });
});

// DELETE /api/v1/users/:id
router.delete('/:id', authorize('ADMIN'), async (req: AuthRequest, res: Response) => {
  await prisma.user.update({ where: { id: req.params.id }, data: { isActive: false } });
  res.json({ success: true, message: 'User deactivated' });
});

export default router;
