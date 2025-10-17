import { EntityManager } from "typeorm";
import { AppFastifyInstance, ref } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { findSpecialistUsers } from "../../../domain/professionals/professionals.service";
import { buildUserResource } from "../../resources/UserResource";

export { registerGetSpecialistUsersController };

function registerGetSpecialistUsersController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: "GET",
      url: "/specialists",
      schema: getSpecialistUsersSchema(),
      handler: async (req, reply) => {
        const { page, pageSize } = req.query;

        const [users, total] = await findSpecialistUsers({ entityManager })({
          page,
          pageSize,
        });

        return reply.status(200).send({
          data: users.map((user) => ({
            ...buildUserResource(user, true),
            profileDesign: {
              layout: {
                banner: user.profileDesign?.layoutBanner ?? null,
                theme: user.profileDesign?.layoutTheme ?? null,
                font: user.profileDesign?.layoutFont ?? null,
              },
              content: {
                slogan: user.profileDesign?.contentSlogan ?? null,
                introVideo: user.profileDesign?.contentIntroVideo ?? null,
                skills: [], // Optionally fill from user.profileSkills if needed
                certifications: [],
                awards: [],
              },
              engagement: {
                highlightReview:
                  user.profileDesign?.engagementHighlightReview ?? null,
                callToAction: user.profileDesign?.engagementCTA ?? null,
              },
              interactive: {
                approach: user.profileDesign?.interactiveApproach ?? null,
                faq: [],
              },
            },
          })),
          meta: {
            page,
            totalPages: Math.ceil(total / pageSize),
            totalRecords: total,
          },
        } as any);
      },
    });
  };
}

function getSpecialistUsersSchema() {
  return {
    summary: "Get list of professionals (specialists)",
    description:
      'Fetch paginated list of users with userType = "specialist", including profileDesign',
    tags: ["User"],
    querystring: jsonApi.object({
      properties: {
        page: { type: "integer", default: 1 },
        pageSize: { type: "integer", default: 10, maximum: 100, minimum: 1 },
      },
      required: ["page", "pageSize"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              allOf: [
                ref("User"),
                {
                  type: "object",
                  required: ["profileDesign"],
                  properties: {
                    profileDesign: {
                      type: "object",
                      required: [
                        "layout",
                        "content",
                        "engagement",
                        "interactive",
                      ],
                      properties: {
                        layout: {
                          type: "object",
                          required: ["banner", "theme", "font"],
                          properties: {
                            banner: { type: ["string", "null"] },
                            theme: { type: ["string", "null"] },
                            font: { type: ["string", "null"] },
                          },
                        },
                        content: {
                          type: "object",
                          required: [
                            "slogan",
                            "introVideo",
                            "skills",
                            "certifications",
                            "awards",
                          ],
                          properties: {
                            slogan: { type: ["string", "null"] },
                            introVideo: { type: ["string", "null"] },
                            skills: { type: "array", items: {} },
                            certifications: { type: "array", items: {} },
                            awards: { type: "array", items: {} },
                          },
                        },
                        engagement: {
                          type: "object",
                          required: ["highlightReview", "callToAction"],
                          properties: {
                            highlightReview: { type: ["string", "null"] },
                            callToAction: { type: ["string", "null"] },
                          },
                        },
                        interactive: {
                          type: "object",
                          required: ["approach", "faq"],
                          properties: {
                            approach: { type: ["string", "null"] },
                            faq: { type: "array", items: {} },
                          },
                        },
                      },
                    },
                  },
                },
              ],
            },
          },
          meta: {
            type: "object",
            properties: {
              page: { type: "integer" },
              totalPages: { type: "integer" },
              totalRecords: { type: "integer" },
            },
          },
        },
        required: ["data", "meta"],
      }),
    } as const,
  };
}
