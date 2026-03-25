import { RequestHandler } from 'express';
import prisma from '../../lib/prisma';
import { signJwt, signRefreshToken } from '../../lib/jwt';
import { createAuditLog } from '../../services/audit.service';
import { redis } from '../../lib/redis';
import bcrypt from 'bcrypt';

// GET /api/v1/admin/users/:id
export const getUser: RequestHandler = async (req, res) => {
  const userId = parseInt(req.params.id, 10);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      planId: true,
      buildCredits: true,
      createdAt: true,
      emailVerifiedAt: true,
      plan: { select: { name: true } },
      _count: { select: { projects: true } },
    },
  });

  if (!user) {
    res.status(404).json({ error: { code: 'user/not_found', message: 'User not found' } });
    return;
  }

  res.json({ data: { ...user, buildCredits: user.buildCredits.toString() } });
};

// GET /api/v1/admin/users
export const listUsers: RequestHandler = async (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const perPage = parseInt(req.query.perPage as string) || 10;
  const search = req.query.search as string;
  const role = req.query.role as string;
  const status = req.query.status as string;
  const planId = req.query.planId as string;

  const where: any = {
    id: { not: req.user!.id }, // exclude the logged-in admin from results
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (role) where.role = role;
  if (status && ['active', 'suspended'].includes(status)) where.status = status;
  if (planId) where.planId = parseInt(planId, 10);

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        planId: true,
        buildCredits: true,
        createdAt: true,
        plan: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  res.json({
    data: users.map(u => ({ ...u, buildCredits: u.buildCredits.toString() })),
    meta: { page, perPage, total },
  });
};

// POST /api/v1/admin/users
export const createUser: RequestHandler = async (req, res) => {
  const { name, email, password, role, planId } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: role || 'user',
      planId: planId ? parseInt(planId, 10) : null,
      emailVerifiedAt: new Date(), // Bypass verification
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      planId: true,
      buildCredits: true,
      createdAt: true,
    },
  });

  res.json({ data: { ...user, buildCredits: user.buildCredits.toString() } });
};

// PUT /api/v1/admin/users/:id
export const updateUser: RequestHandler = async (req, res) => {
  const userId = parseInt(req.params.id, 10);

  if (userId === req.user!.id) {
    res.status(403).json({ error: { code: 'admin/cannot_modify_self', message: 'You cannot modify your own account' } });
    return;
  }

  const { name, email, role, status, planId, buildCredits } = req.body;

  const data: any = {};
  if (name !== undefined) data.name = name;
  if (email !== undefined) data.email = email;
  if (role !== undefined) data.role = role;
  if (status !== undefined) data.status = status;
  if (planId !== undefined) data.planId = planId ? parseInt(planId, 10) : null;
  if (buildCredits !== undefined) data.buildCredits = BigInt(buildCredits);

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      planId: true,
      buildCredits: true,
      createdAt: true,
    },
  });

  res.json({ data: { ...user, buildCredits: user.buildCredits.toString() } });
};

// POST /api/v1/admin/users/:id/impersonate
export const impersonateUser: RequestHandler = async (req, res) => {
  const targetUserId = parseInt(req.params.id, 10);
  const adminId = req.user!.id;

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, email: true, role: true },
  });

  if (!targetUser) {
    res.status(404).json({ error: { code: 'user/not_found', message: 'User not found' } });
    return;
  }

  // Create audit log
  await createAuditLog({
    event: 'admin.impersonate',
    userId: adminId.toString(),
    auditableType: 'User',
    auditableId: targetUserId.toString(),
  });

  // Sign JWT with impersonatedBy claim
  const token = signJwt({
    sub: targetUser.id,
    email: targetUser.email,
    role: targetUser.role,
    impersonatedBy: adminId,
  } as any);

  const refreshToken = signRefreshToken({
    sub: targetUser.id,
    email: targetUser.email,
    role: targetUser.role,
    impersonatedBy: adminId,
  } as any);

  res.json({ data: { token, refreshToken } });
};

// POST /api/v1/admin/impersonate/exit
export const exitImpersonation: RequestHandler = async (req, res) => {
  const impersonatedBy = (req.user as any).impersonatedBy;

  if (!impersonatedBy) {
    res.status(400).json({ error: { code: 'auth/not_impersonating', message: 'Not currently impersonating' } });
    return;
  }

  const adminUser = await prisma.user.findUnique({
    where: { id: impersonatedBy },
    select: { id: true, email: true, role: true },
  });

  if (!adminUser) {
    res.status(404).json({ error: { code: 'user/not_found', message: 'Admin user not found' } });
    return;
  }

  const token = signJwt({
    sub: adminUser.id,
    email: adminUser.email,
    role: adminUser.role,
  });

  const refreshToken = signRefreshToken({
    sub: adminUser.id,
    email: adminUser.email,
    role: adminUser.role,
  });

  res.json({ data: { token, refreshToken } });
};

// POST /api/v1/admin/users/:id/build-credits/adjust
export const adjustCredits: RequestHandler = async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  const { amount, reason } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { buildCredits: true },
  });

  if (!user) {
    res.status(404).json({ error: { code: 'user/not_found', message: 'User not found' } });
    return;
  }

  const newCredits = Math.max(0, Number(user.buildCredits) + amount);

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { buildCredits: BigInt(newCredits) },
    select: { id: true, buildCredits: true },
  });

  res.json({ data: { buildCredits: updatedUser.buildCredits.toString(), reason } });
};

// POST /api/v1/admin/users/:id/suspend
export const suspendUser: RequestHandler = async (req, res) => {
  const userId = parseInt(req.params.id, 10);

  if (userId === req.user!.id) {
    res.status(403).json({ error: { code: 'admin/cannot_modify_self', message: 'You cannot suspend your own account' } });
    return;
  }

  await prisma.user.update({
    where: { id: userId },
    data: { status: 'suspended' },
  });

  // Invalidate all user sessions
  await redis.del(`user_tokens:${userId}`);

  res.json({ data: { success: true } });
};

// DELETE /api/v1/admin/users/:id
export const deleteUser: RequestHandler = async (req, res) => {
  const userId = parseInt(req.params.id, 10);

  if (userId === req.user!.id) {
    res.status(403).json({ error: { code: 'admin/cannot_modify_self', message: 'You cannot delete your own account' } });
    return;
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  res.json({ data: { success: true } });
};
