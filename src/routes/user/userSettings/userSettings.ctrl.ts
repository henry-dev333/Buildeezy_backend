import type { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import UserSettingsService from "./userSettings.service";
import { findUserByDetailsOrFail } from "../../../domain/user/findUser";

export { registerUserSettingsController };

function registerUserSettingsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "PUT",
      url: "/userSettings",
      schema: UpdateUserSettingsSchema(),
      handler: async (req, reply) => {
        // Call service to update the userSettings table
        const payload = req.body;
        const settings = await UserSettingsService.saveUserSettings(
          entityManager,
          {
            userId: req.authorizedUserId,
            ...payload,
          }
        );

        const user = await findUserByDetailsOrFail({ entityManager })(
          req.authorizedUserId
        );

        await UserSettingsService.notifySettingUpdate(payload, user);
        
        return reply.status(200).send({
          isGlobalLocation: settings.isGlobalLocation,
          language: settings.language,
          notificationPreferences: settings.notificationPreferencesList,
        });
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/userSettings",
      schema: GetUserSettingsSchema(),
      handler: async (req, reply) => {
        const userSettings = await UserSettingsService.getUserSettings(
          entityManager,
          req.authorizedUserId
        );

        return reply.status(200).send({
          isGlobalLocation: userSettings.isGlobalLocation,
          language: userSettings.language,
          notificationPreferences: userSettings.notificationPreferencesList,
        });
      },
    });
  };
}

function UpdateUserSettingsSchema() {
  return {
    summary:
      "Update user settings like location preference, language, and notification channels",
    description:
      "Allows updating global location preference, language, and preferred notification methods",
    tags: ["users", "settings"],
    consumes: ["application/json"],
    produces: ["application/json"],

    body: jsonApi.object({
      properties: {
        isGlobalLocation: { type: "boolean" },
        language: {
          type: "string",
        },
        notificationPreferences: {
          type: "array",
          items: {
            type: "string",
          },
        },
      },
      required: [],
    } as const),

    response: {
      200: {
        description: "Settings updated successfully",
        ...jsonApi.object({
          properties: {
            isGlobalLocation: { type: "boolean" },
            language: {
              type: "string",
            },
            notificationPreferences: {
              type: "array",
              items: {
                type: "string",
              },
            },
          },
          required: ["isGlobalLocation", "language", "notificationPreferences"],
        } as const),
      },
      400: jsonApi.validationErrorResponse(),
    } as const,
  };
}

function GetUserSettingsSchema() {
  return {
    summary: "Fetch user settings for the logged-in user",
    description:
      "Retrieves the current user’s location preference, language, and notification preferences.",
    tags: ["users", "settings"],
    produces: ["application/json"],
    response: {
      200: {
        description: "Successfully fetched user settings",
        ...jsonApi.object({
          properties: {
            isGlobalLocation: { type: "boolean" },
            language: { type: "string" },
            notificationPreferences: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: ["isGlobalLocation", "language", "notificationPreferences"],
        } as const),
      },
      404: {
        description: "User settings not found",
        ...jsonApi.errorResponse("UserSettingsNotFound"),
      },
    } as const,
  };
}

