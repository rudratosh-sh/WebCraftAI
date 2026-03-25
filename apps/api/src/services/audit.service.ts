import prisma from '../lib/prisma';

interface CreateAuditLogParams {
  event: string;
  userId: string;
  auditableType: string;
  auditableId: string;
  metadata?: object;
  oldValues?: object;
  newValues?: object;
  url?: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function createAuditLog(params: CreateAuditLogParams): Promise<void> {
  await prisma.auditLog.create({
    data: {
      event: params.event,
      userId: parseInt(params.userId, 10),
      auditableType: params.auditableType,
      auditableId: params.auditableId,
      oldValues: params.oldValues as any || null,
      newValues: params.newValues as any || null,
      url: params.url || null,
      ipAddress: params.ipAddress || null,
      userAgent: params.userAgent || null,
    },
  });
}
