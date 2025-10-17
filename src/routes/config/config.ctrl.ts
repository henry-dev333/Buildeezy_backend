import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { ConfigService } from "../../domain/config/config.service";
import {
  getConfigByIdSchema,
  getConfigByKeySchema,
  listConfigsSchema,
  createConfigSchema,
  updateConfigSchema,
  deleteConfigSchema,
  getUsdExchangeRatesSchema,
} from "./schema/config.schema";

export function registerConfigController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/config/:id",
      schema: getConfigByIdSchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as { id: string };
          const config = await ConfigService.findConfig(entityManager, id);
          reply.status(200).send({ config });
        } catch (err) {
          reply
            .status(404)
            .send({ error: "Config not found", message: err.message });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/config/key/:key",
      schema: getConfigByKeySchema(),
      handler: async (req, reply) => {
        try {
          const { key } = req.params as { key: string };
          const config = await ConfigService.findConfigByKey(
            entityManager,
            key
          );
          reply.status(200).send({ config });
        } catch (err) {
          reply
            .status(404)
            .send({ error: "Config not found", message: err.message });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/config",
      schema: listConfigsSchema(),
      handler: async (req, reply) => {
        const configs = await ConfigService.listConfigs(entityManager);
        reply.status(200).send({ configs });
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/config",
      schema: createConfigSchema(),
      handler: async (req, reply) => {
        try {
          const config = await ConfigService.createConfig(
            entityManager,
            req.body
          );
          reply.status(200).send({ config });
        } catch (err) {
          reply
            .status(400)
            .send({ error: "Error creating config", message: err.message });
        }
      },
    });

    app.typedRoute({
      method: "PUT",
      url: "/config/:id",
      schema: updateConfigSchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as { id: string };
          const config = await ConfigService.updateConfig(
            entityManager,
            id,
            req.body
          );
          reply.status(200).send({ config });
        } catch (err) {
          reply
            .status(400)
            .send({ error: "Error updating config", message: err.message });
        }
      },
    });

    app.typedRoute({
      method: "DELETE",
      url: "/config/:id",
      schema: deleteConfigSchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as { id: string };
          const result = await ConfigService.deleteConfig(entityManager, id);
          reply.status(200).send(result);
        } catch (err) {
          reply
            .status(400)
            .send({ error: "Error deleting config", message: err.message });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/config/exchange-rate/usd",
      schema: getUsdExchangeRatesSchema(),
      handler: async (req, reply) => {
        try {
          const config = await ConfigService.getUsdExchangeRates(entityManager);
          reply.status(200).send({ config });
        } catch (err) {
          reply.status(400).send({
            error: "Error fetching exchange rates",
            message: err.message,
          });
        }
      },
    });
  };
}

export default registerConfigController;
