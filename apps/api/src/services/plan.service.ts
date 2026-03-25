import prisma from '../lib/prisma';
import { Prisma } from '@prisma/client';

export async function getAllPlans() {
  return prisma.plan.findMany({
    include: {
      templates: {
        include: {
          template: true,
        },
      },
    },
    orderBy: { sortOrder: 'asc' },
  });
}

export async function getPlanById(id: number) {
  return prisma.plan.findUnique({
    where: { id },
    include: {
      templates: {
        include: {
          template: true,
        },
      },
    },
  });
}

export async function createPlan(data: {
  name: string;
  slug: string;
  description?: string;
  price: number;
  billingPeriod: string;
  monthlyBuildCredits: bigint;
  isActive?: boolean;
  isPopular?: boolean;
  sortOrder?: number;
  features?: string[];
  maxProjects?: number;
  allowUserAiApiKey?: boolean;
  enableSubdomains?: boolean;
  maxSubdomainsPerUser?: number;
  allowPrivateVisibility?: boolean;
  enableCustomDomains?: boolean;
  maxCustomDomainsPerUser?: number;
  enableFirebase?: boolean;
  allowUserFirebaseConfig?: boolean;
  enableFileStorage?: boolean;
  maxStorageMb?: bigint;
  maxFileSizeMb?: number;
  allowedFileTypes?: string[];
  aiProviderId?: number;
  builderId?: number;
}) {
  // Check slug uniqueness
  const existing = await prisma.plan.findUnique({
    where: { slug: data.slug },
  });

  if (existing) {
    throw new Error('SLUG_TAKEN');
  }

  return prisma.plan.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      price: new Prisma.Decimal(data.price),
      billingPeriod: data.billingPeriod,
      monthlyBuildCredits: data.monthlyBuildCredits,
      isActive: data.isActive !== undefined ? data.isActive : true,
      isPopular: data.isPopular !== undefined ? data.isPopular : false,
      sortOrder: data.sortOrder !== undefined ? data.sortOrder : 0,
      features: data.features ? (data.features as any) : null,
      maxProjects: data.maxProjects || null,
      allowUserAiApiKey: data.allowUserAiApiKey !== undefined ? data.allowUserAiApiKey : false,
      enableSubdomains: data.enableSubdomains !== undefined ? data.enableSubdomains : false,
      maxSubdomainsPerUser: data.maxSubdomainsPerUser || null,
      allowPrivateVisibility: data.allowPrivateVisibility !== undefined ? data.allowPrivateVisibility : false,
      enableCustomDomains: data.enableCustomDomains !== undefined ? data.enableCustomDomains : false,
      maxCustomDomainsPerUser: data.maxCustomDomainsPerUser || null,
      enableFirebase: data.enableFirebase !== undefined ? data.enableFirebase : false,
      allowUserFirebaseConfig: data.allowUserFirebaseConfig !== undefined ? data.allowUserFirebaseConfig : false,
      enableFileStorage: data.enableFileStorage !== undefined ? data.enableFileStorage : false,
      maxStorageMb: data.maxStorageMb || null,
      maxFileSizeMb: data.maxFileSizeMb !== undefined ? data.maxFileSizeMb : 10,
      allowedFileTypes: data.allowedFileTypes ? (data.allowedFileTypes as any) : null,
      aiProviderId: data.aiProviderId || null,
      builderId: data.builderId || null,
    },
  });
}

export async function updatePlan(
  id: number,
  data: {
    name?: string;
    slug?: string;
    description?: string;
    price?: number;
    billingPeriod?: string;
    monthlyBuildCredits?: bigint;
    isActive?: boolean;
    isPopular?: boolean;
    sortOrder?: number;
    features?: string[];
    maxProjects?: number;
    allowUserAiApiKey?: boolean;
    enableSubdomains?: boolean;
    maxSubdomainsPerUser?: number;
    allowPrivateVisibility?: boolean;
    enableCustomDomains?: boolean;
    maxCustomDomainsPerUser?: number;
    enableFirebase?: boolean;
    allowUserFirebaseConfig?: boolean;
    enableFileStorage?: boolean;
    maxStorageMb?: bigint;
    maxFileSizeMb?: number;
    allowedFileTypes?: string[];
    aiProviderId?: number;
    builderId?: number;
  }
) {
  // Check slug uniqueness if slug is being updated
  if (data.slug) {
    const existing = await prisma.plan.findFirst({
      where: {
        slug: data.slug,
        id: { not: id },
      },
    });

    if (existing) {
      throw new Error('SLUG_TAKEN');
    }
  }

  const updateData: any = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.slug !== undefined) updateData.slug = data.slug;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.price !== undefined) updateData.price = new Prisma.Decimal(data.price);
  if (data.billingPeriod !== undefined) updateData.billingPeriod = data.billingPeriod;
  if (data.monthlyBuildCredits !== undefined) updateData.monthlyBuildCredits = data.monthlyBuildCredits;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.isPopular !== undefined) updateData.isPopular = data.isPopular;
  if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;
  if (data.features !== undefined) updateData.features = data.features as any;
  if (data.maxProjects !== undefined) updateData.maxProjects = data.maxProjects;
  if (data.allowUserAiApiKey !== undefined) updateData.allowUserAiApiKey = data.allowUserAiApiKey;
  if (data.enableSubdomains !== undefined) updateData.enableSubdomains = data.enableSubdomains;
  if (data.maxSubdomainsPerUser !== undefined) updateData.maxSubdomainsPerUser = data.maxSubdomainsPerUser;
  if (data.allowPrivateVisibility !== undefined) updateData.allowPrivateVisibility = data.allowPrivateVisibility;
  if (data.enableCustomDomains !== undefined) updateData.enableCustomDomains = data.enableCustomDomains;
  if (data.maxCustomDomainsPerUser !== undefined) updateData.maxCustomDomainsPerUser = data.maxCustomDomainsPerUser;
  if (data.enableFirebase !== undefined) updateData.enableFirebase = data.enableFirebase;
  if (data.allowUserFirebaseConfig !== undefined) updateData.allowUserFirebaseConfig = data.allowUserFirebaseConfig;
  if (data.enableFileStorage !== undefined) updateData.enableFileStorage = data.enableFileStorage;
  if (data.maxStorageMb !== undefined) updateData.maxStorageMb = data.maxStorageMb;
  if (data.maxFileSizeMb !== undefined) updateData.maxFileSizeMb = data.maxFileSizeMb;
  if (data.allowedFileTypes !== undefined) updateData.allowedFileTypes = data.allowedFileTypes as any;
  if (data.aiProviderId !== undefined) updateData.aiProviderId = data.aiProviderId;
  if (data.builderId !== undefined) updateData.builderId = data.builderId;

  return prisma.plan.update({
    where: { id },
    data: updateData,
  });
}

export async function deletePlan(id: number) {
  // Check for active subscriptions
  const activeSubscriptions = await prisma.subscription.count({
    where: {
      planId: id,
      status: 'active',
    },
  });

  if (activeSubscriptions > 0) {
    throw new Error('HAS_ACTIVE_SUBSCRIPTIONS');
  }

  return prisma.plan.delete({
    where: { id },
  });
}

export async function reorderPlans(updates: Array<{ id: number; sortOrder: number }>) {
  const operations = updates.map(({ id, sortOrder }) =>
    prisma.plan.update({
      where: { id },
      data: { sortOrder },
    })
  );

  return prisma.$transaction(operations);
}

export async function assignTemplate(planId: number, templateId: number) {
  return prisma.planTemplate.create({
    data: {
      planId,
      templateId,
    },
  });
}

export async function removeTemplate(planId: number, templateId: number) {
  return prisma.planTemplate.delete({
    where: {
      planId_templateId: {
        planId,
        templateId,
      },
    },
  });
}
