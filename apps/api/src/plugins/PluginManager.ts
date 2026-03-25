import { PrismaClient } from '@prisma/client';
import { decrypt } from '../lib/encryption';
import { logger } from '../lib/logger';
import { PaymentGatewayPlugin } from './base/paymentGateway.interface';

const prisma = new PrismaClient();

/**
 * PluginManager - Loads and manages payment gateway plugins
 * 
 * Queries the Plugin table for active payment_gateway plugins,
 * decrypts their config, and instantiates them for use.
 */
class PluginManager {
  private gateways = new Map<string, PaymentGatewayPlugin>();

  /**
   * Load all active payment gateway plugins from the database
   * Called once at server startup after DB connection
   */
  async loadActivePlugins(): Promise<void> {
    try {
      const plugins = await prisma.plugin.findMany({
        where: {
          status: 'active',
          type: 'payment_gateway',
        },
      });

      logger.info(`Loading ${plugins.length} active payment gateway plugins`);

      for (const plugin of plugins) {
        try {
          // Resolve Plugin.class to file path under apps/api/src/plugins/
          const pluginPath = `${process.cwd()}/src/plugins/${plugin.class}`;
          
          // Decrypt config before instantiation
          let config = {};
          if (plugin.config) {
            const decryptedConfig = decrypt(plugin.config);
            config = JSON.parse(decryptedConfig);
          }

          // Dynamically import and instantiate the plugin
          const PluginClass = await import(pluginPath);
          const instance: PaymentGatewayPlugin = new PluginClass.default(config);
          
          this.gateways.set(plugin.slug, instance);
          logger.info(`Loaded plugin: ${plugin.slug}`);
        } catch (error) {
          logger.error({ error, slug: plugin.slug }, `Failed to load plugin: ${plugin.slug}`);
        }
      }
    } catch (error) {
      logger.error({ error }, 'Failed to load active plugins');
      throw error;
    }
  }

  /**
   * Get a specific payment gateway plugin by slug
   * @throws Error if plugin not found or inactive
   */
  getGateway(slug: string): PaymentGatewayPlugin {
    const gateway = this.gateways.get(slug);
    if (!gateway) {
      throw new Error(`Payment gateway '${slug}' not found or inactive`);
    }
    return gateway;
  }

  /**
   * Get all active payment gateway plugins
   */
  getActiveGateways(): PaymentGatewayPlugin[] {
    return Array.from(this.gateways.values());
  }
}

export const pluginManager = new PluginManager();
