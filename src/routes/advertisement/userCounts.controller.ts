// controllers/advertisement/userCounts.controller.ts
import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { 
  UserCountsService,
} from "../../domain/advertisement/userCounts.service";
import {
  getUserCountsSchema,
  getProfessionalTypesSchema,
  getUserSummarySchema,
} from "./schema/userCounts.schema";

export { registerUserCountsController };

function registerUserCountsController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    
    // Get user counts for ad targeting
    app.typedRoute({
      method: "POST",
      url: "/user/advertisement/user-counts",
      schema: getUserCountsSchema(),
      handler: async (req, reply) => {
        const { audienceTypes, professionalTypes, country } = req.body;
        try {
          const result = await UserCountsService.getUserCounts(entityManager, {
            audienceTypes,
            professionalTypes,
            country,
          });

          reply.status(200).send(result);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching user counts",
            message: err.message,
          });
        }
      },
    });

    // Get available professional types for selected audience
    app.typedRoute({
      method: "POST", 
      url: "/user/advertisement/professional-types",
      schema: getProfessionalTypesSchema(),
      handler: async (req, reply) => {
        const { audienceTypes, country } = req.body;
        try {
          const result = await UserCountsService.getAvailableProfessionalTypes(
            entityManager,
            audienceTypes,
            country
          );

          reply.status(200).send(result);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching professional types",
            message: err.message,
          });
        }
      },
    });

    // Get user counts summary for dashboard
    app.typedRoute({
      method: "GET",
      url: "/user/advertisement/user-summary",
      schema: getUserSummarySchema(),
      handler: async (req, reply) => {
        const { country } = req.query;
        try {
          const result = await UserCountsService.getUserCountsSummary(
            entityManager,
            country
          );

          reply.status(200).send(result);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching user summary",
            message: err.message,
          });
        }
      },
    });
  };
}

export default registerUserCountsController;