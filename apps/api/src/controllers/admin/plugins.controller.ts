import { RequestHandler } from 'express';
import prisma from '../../lib/prisma';
import { encrypt, decrypt } from '../../lib/encryption';
import { pluginManager } from '../../plugins/PluginManager';

/**
 * GET /api/v1/admin/plugins
 * List all payment gateway plugins with decrypted config (sensitive fields masked)
 */
export const getPlugins: RequestHandler = async (_req, res) => {
  try {
    const plugins = await prisma.plugin.findMany({
      where: { type: 'payment_gateway' },
      orderBy: { slug: 'asc' },
    });

    // Decrypt config and mask sensitive fields
    const pluginsWithConfig = plugins.map(plugin => {
      let config = null;
      let configSchema = null;

      // Extract configSchema from metadata
      if (plugin.metadata && typeof plugin.metadata === 'object') {
        const meta = plugin.metadata as any;
        configSchema = meta.configSchema || null;
      }

      // Decrypt config if present
      if (plugin.config) {
        try {
          const decrypted = decrypt(plugin.config);
          config = JSON.parse(decrypted);

          // Mask sensitive fields
          if (configSchema && Array.isArray(configSchema)) {
            for (const field of configSchema) {
              if (field.sensitive && config[field.name]) {
                config[field.name] = '****';
              }
            }
          }
        } catch (err) {
          // If decryption fails, leave config as null
          config = null;
        }
      }

      return {
        id: plugin.id,
        name: plugin.name,
        slug: plugin.slug,
        type: plugin.type,
        status: plugin.status,
        version: plugin.version,
        config,
        metadata: plugin.metadata,
        createdAt: plugin.createdAt,
        updatedAt: plugin.updatedAt,
      };
    });

    res.json({ data: pluginsWithConfig });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch plugins' });
  }
};

/**
 * PUT /api/v1/admin/plugins/:slug/config
 * Save plugin configuration with encryption for sensitive fields
 */
export const savePluginConfig: RequestHandler = async (req, res) => {
  const { slug } = req.params;
  const configData = req.body;

  if (!configData || typeof configData !== 'object') {
    res.status(400).json({ 
      error: { 
        code: 'validation/invalid_config', 
        message: 'Config must be a valid object' 
      } 
    });
    return;
  }

  try {
    // Find the plugin
    const plugin = await prisma.plugin.findUnique({
      where: { slug },
    });

    if (!plugin) {
      res.status(404).json({ 
        error: { 
          code: 'plugin/not-found', 
          message: 'Plugin not found' 
        } 
      });
      return;
    }

    // Encrypt the entire config object
    const encryptedConfig = encrypt(JSON.stringify(configData));

    // Update plugin with encrypted config
    const updated = await prisma.plugin.update({
      where: { slug },
      data: { config: encryptedConfig },
    });

    // Hot-reload active plugins
    await pluginManager.loadActivePlugins();

    // Return success with masked config
    let maskedConfig = { ...configData };
    if (plugin.metadata && typeof plugin.metadata === 'object') {
      const meta = plugin.metadata as any;
      const configSchema = meta.configSchema;
      
      if (configSchema && Array.isArray(configSchema)) {
        for (const field of configSchema) {
          if (field.sensitive && maskedConfig[field.name]) {
            maskedConfig[field.name] = '****';
          }
        }
      }
    }

    res.json({ 
      data: {
        id: updated.id,
        slug: updated.slug,
        config: maskedConfig,
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save plugin config' });
  }
};

/**
 * PUT /api/v1/admin/plugins/:slug/toggle
 * Activate or deactivate a plugin
 * Body: { active: boolean }
 */
export const togglePlugin: RequestHandler = async (req, res) => {
  const { slug } = req.params;
  const { active } = req.body;

  if (typeof active !== 'boolean') {
    res.status(400).json({ 
      error: { 
        code: 'validation/invalid_active', 
        message: 'active must be a boolean' 
      } 
    });
    return;
  }

  try {
    // Find the plugin
    const plugin = await prisma.plugin.findUnique({
      where: { slug },
    });

    if (!plugin) {
      res.status(404).json({ 
        error: { 
          code: 'plugin/not-found', 
          message: 'Plugin not found' 
        } 
      });
      return;
    }

    // If activating, check that required config fields are present
    if (active) {
      let config = null;
      if (plugin.config) {
        try {
          const decrypted = decrypt(plugin.config);
          config = JSON.parse(decrypted);
        } catch {
          // Config is invalid or missing
        }
      }

      // Extract required fields from metadata.configSchema
      if (plugin.metadata && typeof plugin.metadata === 'object') {
        const meta = plugin.metadata as any;
        const configSchema = meta.configSchema;

        if (configSchema && Array.isArray(configSchema)) {
          for (const field of configSchema) {
            if (field.required) {
              if (!config || !config[field.name] || config[field.name] === '') {
                res.status(400).json({ 
                  error: { 
                    code: 'plugin/config-incomplete', 
                    message: `Required config field '${field.name}' is missing or empty` 
                  } 
                });
                return;
              }
            }
          }
        }
      }
    }

    // Update plugin status
    const updated = await prisma.plugin.update({
      where: { slug },
      data: { status: active ? 'active' : 'inactive' },
    });

    // Hot-reload active plugins
    await pluginManager.loadActivePlugins();

    res.json({ 
      data: {
        id: updated.id,
        slug: updated.slug,
        status: updated.status,
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle plugin' });
  }
};
