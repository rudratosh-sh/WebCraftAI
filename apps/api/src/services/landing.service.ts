import prisma from '../lib/prisma';

export async function getSections() {
  return prisma.landingSection.findMany({
    include: {
      contents: true,
      items: true,
    },
    orderBy: { sortOrder: 'asc' },
  });
}

export async function createSection(data: {
  type: string;
  sortOrder?: number;
  isEnabled?: boolean;
  settings?: object;
}) {
  return prisma.landingSection.create({
    data: {
      type: data.type,
      sortOrder: data.sortOrder || 0,
      isEnabled: data.isEnabled !== undefined ? data.isEnabled : true,
      settings: data.settings as any || null,
    },
  });
}

export async function updateSection(
  id: number,
  data: {
    sortOrder?: number;
    isEnabled?: boolean;
    settings?: object;
  }
) {
  return prisma.landingSection.update({
    where: { id },
    data,
  });
}

export async function deleteSection(id: number) {
  return prisma.landingSection.delete({
    where: { id },
  });
}

export async function upsertContent(
  sectionId: number,
  locale: string,
  field: string,
  value: string
) {
  return prisma.landingContent.upsert({
    where: {
      sectionId_locale_field: {
        sectionId,
        locale,
        field,
      },
    },
    create: {
      sectionId,
      locale,
      field,
      value,
    },
    update: {
      value,
    },
  });
}

export async function createItem(
  sectionId: number,
  data: {
    locale: string;
    itemKey: string;
    sortOrder?: number;
    isEnabled?: boolean;
    data: object;
  }
) {
  return prisma.landingItem.create({
    data: {
      sectionId,
      locale: data.locale,
      itemKey: data.itemKey,
      sortOrder: data.sortOrder || 0,
      isEnabled: data.isEnabled !== undefined ? data.isEnabled : true,
      data: data.data,
    },
  });
}

export async function updateItem(
  sectionId: number,
  itemKey: string,
  data: {
    sortOrder?: number;
    isEnabled?: boolean;
    data?: object;
  }
) {
  return prisma.landingItem.updateMany({
    where: {
      sectionId,
      itemKey,
    },
    data,
  });
}

export async function deleteItem(sectionId: number, itemKey: string) {
  return prisma.landingItem.deleteMany({
    where: {
      sectionId,
      itemKey,
    },
  });
}
