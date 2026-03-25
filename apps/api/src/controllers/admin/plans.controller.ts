import { RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import * as planService from '../../services/plan.service';

// Helper to check for Prisma errors
function isNotFoundError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025';
}

// GET /api/v1/admin/plans
export const getPlans: RequestHandler = async (_req, res) => {
  try {
    const plans = await planService.getAllPlans();
    
    // Serialize BigInt fields to strings
    const serialized = plans.map(plan => ({
      ...plan,
      price: plan.price.toString(),
      monthlyBuildCredits: plan.monthlyBuildCredits.toString(),
      maxStorageMb: plan.maxStorageMb?.toString() || null,
    }));

    res.json({ data: serialized });
  } catch {
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
};

// POST /api/v1/admin/plans
export const createPlan: RequestHandler = async (req, res) => {
  const { name, slug, price, billingPeriod, monthlyBuildCredits } = req.body;

  // Validate required fields
  if (!name || !slug || price === undefined || !billingPeriod || monthlyBuildCredits === undefined) {
    res.status(400).json({ 
      error: { 
        code: 'validation/missing_fields', 
        message: 'name, slug, price, billingPeriod, and monthlyBuildCredits are required' 
      } 
    });
    return;
  }

  try {
    const plan = await planService.createPlan({
      ...req.body,
      price: parseFloat(price),
      monthlyBuildCredits: BigInt(monthlyBuildCredits),
      maxStorageMb: req.body.maxStorageMb ? BigInt(req.body.maxStorageMb) : undefined,
    });

    res.json({ 
      data: {
        ...plan,
        price: plan.price.toString(),
        monthlyBuildCredits: plan.monthlyBuildCredits.toString(),
        maxStorageMb: plan.maxStorageMb?.toString() || null,
      }
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'SLUG_TAKEN') {
      res.status(409).json({ 
        error: { 
          code: 'plan/slug-taken', 
          message: 'A plan with this slug already exists' 
        } 
      });
      return;
    }
    res.status(500).json({ error: 'Failed to create plan' });
  }
};

// PUT /api/v1/admin/plans/:id
export const updatePlan: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid plan id' });
    return;
  }

  try {
    const updateData: any = { ...req.body };
    
    // Convert numeric fields
    if (updateData.price !== undefined) {
      updateData.price = parseFloat(updateData.price);
    }
    if (updateData.monthlyBuildCredits !== undefined) {
      updateData.monthlyBuildCredits = BigInt(updateData.monthlyBuildCredits);
    }
    if (updateData.maxStorageMb !== undefined) {
      updateData.maxStorageMb = BigInt(updateData.maxStorageMb);
    }

    const plan = await planService.updatePlan(id, updateData);

    res.json({ 
      data: {
        ...plan,
        price: plan.price.toString(),
        monthlyBuildCredits: plan.monthlyBuildCredits.toString(),
        maxStorageMb: plan.maxStorageMb?.toString() || null,
      }
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'SLUG_TAKEN') {
      res.status(409).json({ 
        error: { 
          code: 'plan/slug-taken', 
          message: 'A plan with this slug already exists' 
        } 
      });
      return;
    }
    if (isNotFoundError(err)) {
      res.status(404).json({ error: 'Plan not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to update plan' });
  }
};

// DELETE /api/v1/admin/plans/:id
export const deletePlan: RequestHandler = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid plan id' });
    return;
  }

  try {
    await planService.deletePlan(id);
    res.status(204).send();
  } catch (err) {
    if (err instanceof Error && err.message === 'HAS_ACTIVE_SUBSCRIPTIONS') {
      res.status(409).json({ 
        error: { 
          code: 'plan/has_active_subscriptions', 
          message: 'Cannot delete plan with active subscriptions' 
        } 
      });
      return;
    }
    if (isNotFoundError(err)) {
      res.status(404).json({ error: 'Plan not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to delete plan' });
  }
};

// PUT /api/v1/admin/plans/reorder
export const reorderPlans: RequestHandler = async (req, res) => {
  const updates = req.body;

  if (!Array.isArray(updates)) {
    res.status(400).json({ error: 'Request body must be an array' });
    return;
  }

  // Validate each update has id and sortOrder
  for (const update of updates) {
    if (!update.id || update.sortOrder === undefined) {
      res.status(400).json({ error: 'Each update must have id and sortOrder' });
      return;
    }
  }

  try {
    await planService.reorderPlans(updates);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to reorder plans' });
  }
};

// POST /api/v1/admin/plans/:id/templates
export const assignTemplate: RequestHandler = async (req, res) => {
  const planId = parseInt(req.params.id, 10);
  const { templateId } = req.body;

  if (isNaN(planId) || !templateId) {
    res.status(400).json({ error: 'Invalid plan id or missing templateId' });
    return;
  }

  try {
    const planTemplate = await planService.assignTemplate(planId, parseInt(templateId, 10));
    res.json({ data: planTemplate });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      res.status(409).json({ error: 'Template already assigned to this plan' });
      return;
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
      res.status(404).json({ error: 'Plan or template not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to assign template' });
  }
};

// DELETE /api/v1/admin/plans/:id/templates/:templateId
export const removeTemplate: RequestHandler = async (req, res) => {
  const planId = parseInt(req.params.id, 10);
  const templateId = parseInt(req.params.templateId, 10);

  if (isNaN(planId) || isNaN(templateId)) {
    res.status(400).json({ error: 'Invalid plan id or template id' });
    return;
  }

  try {
    await planService.removeTemplate(planId, templateId);
    res.status(204).send();
  } catch (err) {
    if (isNotFoundError(err)) {
      res.status(404).json({ error: 'Plan template assignment not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to remove template' });
  }
};
