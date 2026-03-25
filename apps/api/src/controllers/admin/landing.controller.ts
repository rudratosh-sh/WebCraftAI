import { RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import * as landingService from '../../services/landing.service';

// ─── helpers ──────────────────────────────────────────────────────────────────

function isDuplicateError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

function isNotFoundError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025';
}

// GET /api/v1/admin/landing/sections
export const getSections: RequestHandler = async (_req, res) => {
  try {
    const sections = await landingService.getSections();
    res.json({ data: sections });
  } catch {
    res.status(500).json({ error: 'Failed to fetch sections' });
  }
};

// POST /api/v1/admin/landing/sections
export const createSection: RequestHandler = async (req, res) => {
  const { type } = req.body;
  if (!type || typeof type !== 'string' || !type.trim()) {
    res.status(400).json({ error: 'type is required' });
    return;
  }
  try {
    const section = await landingService.createSection(req.body);
    res.json({ data: section });
  } catch (err) {
    if (isDuplicateError(err)) {
      res.status(409).json({ error: `A section of type "${type}" already exists` });
      return;
    }
    res.status(500).json({ error: 'Failed to create section' });
  }
};

// PUT /api/v1/admin/landing/sections/:id
export const updateSection: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid section id' });
    return;
  }
  try {
    const section = await landingService.updateSection(id, req.body);
    res.json({ data: section });
  } catch (err) {
    if (isNotFoundError(err)) {
      res.status(404).json({ error: 'Section not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to update section' });
  }
};

// DELETE /api/v1/admin/landing/sections/:id
export const deleteSection: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid section id' });
    return;
  }
  try {
    await landingService.deleteSection(id);
    res.json({ data: { success: true } });
  } catch (err) {
    if (isNotFoundError(err)) {
      res.status(404).json({ error: 'Section not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to delete section' });
  }
};

// PUT /api/v1/admin/landing/sections/:id/content
export const upsertContent: RequestHandler = async (req, res) => {
  const sectionId = parseInt(req.params.id, 10);
  if (isNaN(sectionId)) {
    res.status(400).json({ error: 'Invalid section id' });
    return;
  }
  const { locale, field, value } = req.body;
  if (!locale || !field) {
    res.status(400).json({ error: 'locale and field are required' });
    return;
  }
  try {
    const content = await landingService.upsertContent(sectionId, locale, field, value ?? null);
    res.json({ data: content });
  } catch (err) {
    if (isNotFoundError(err)) {
      res.status(404).json({ error: 'Section not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to save content' });
  }
};

// POST /api/v1/admin/landing/sections/:id/items
export const createItem: RequestHandler = async (req, res) => {
  const sectionId = parseInt(req.params.id, 10);
  if (isNaN(sectionId)) {
    res.status(400).json({ error: 'Invalid section id' });
    return;
  }
  const { locale, itemKey, data } = req.body;
  if (!locale || !itemKey || data === undefined) {
    res.status(400).json({ error: 'locale, itemKey, and data are required' });
    return;
  }
  if (typeof data !== 'object' || Array.isArray(data)) {
    res.status(400).json({ error: 'data must be a JSON object' });
    return;
  }
  try {
    const item = await landingService.createItem(sectionId, req.body);
    res.json({ data: item });
  } catch (err) {
    if (isDuplicateError(err)) {
      res.status(409).json({ error: 'An item with this itemKey already exists for this section' });
      return;
    }
    res.status(500).json({ error: 'Failed to create item' });
  }
};

// PUT /api/v1/admin/landing/sections/:id/items/:itemKey
export const updateItem: RequestHandler = async (req, res) => {
  const sectionId = parseInt(req.params.id, 10);
  if (isNaN(sectionId)) {
    res.status(400).json({ error: 'Invalid section id' });
    return;
  }
  const { itemKey } = req.params;
  try {
    const result = await landingService.updateItem(sectionId, itemKey, req.body);
    if (result.count === 0) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json({ data: { success: true } });
  } catch {
    res.status(500).json({ error: 'Failed to update item' });
  }
};

// DELETE /api/v1/admin/landing/sections/:id/items/:itemKey
export const deleteItem: RequestHandler = async (req, res) => {
  const sectionId = parseInt(req.params.id, 10);
  if (isNaN(sectionId)) {
    res.status(400).json({ error: 'Invalid section id' });
    return;
  }
  const { itemKey } = req.params;
  try {
    const result = await landingService.deleteItem(sectionId, itemKey);
    if (result.count === 0) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json({ data: { success: true } });
  } catch {
    res.status(500).json({ error: 'Failed to delete item' });
  }
};
