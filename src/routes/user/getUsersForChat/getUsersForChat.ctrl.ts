// Update the existing users controller to include temporary contractors

import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { buildUserResource } from '../../resources/UserResource'
import { findUsersForChat } from '../../../domain/user/findUser'
import { ContractorTempData, TEMP_CONTRACTOR_STATUS } from '../../../database/entity/ContractorTempData'
import { USER_TYPE } from '../../../database/entity/User'

export { registerUsersForChatController }

function registerUsersForChatController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/users',
      schema: getUsersForChat(),
      handler: async (req, reply) => {

        try {
          const { page, pageSize, includeTempContractors } = req.query

          // Get regular users
          const [users, total] = await findUsersForChat({
            entityManager,
          })({
            page,
            pageSize,
          }).getManyAndCount()

          let responseData = users.map((user) => ({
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
                highlightReview: user.profileDesign?.engagementHighlightReview ?? null,
                callToAction: user.profileDesign?.engagementCTA ?? null,
              },
              interactive: {
                approach: user.profileDesign?.interactiveApproach ?? null,
                faq: [],
              },
            },
          }))

          // If client user requests temp contractors, include them
          if (includeTempContractors && req.authorizedUserType === USER_TYPE.CLIENT) {
            const tempContractors = await entityManager
              .getRepository(ContractorTempData)
              .find({
                where: {
                  invitedByUserId: req.authorizedUserId,
                  status: TEMP_CONTRACTOR_STATUS.PENDING,
                },
                relations: ['invitedBy'],
                order: { createdAt: 'DESC' }
              })

            // Convert temp contractors to user-like format
            const tempContractorData = tempContractors.map(contractor => ({
              id: contractor.id, // Use number ID for temp contractors
              firstName: contractor.firstName,
              lastName: contractor.lastName,
              email: contractor.email,
              avatar: null,
              category: null,
              userType: 'contractor',
              isTemporary: true,
              tempContractorId: contractor.id,
              profileCompletionPercentage: 0, // Temp contractors have 0% completion
              profileDesign: {
                layout: {
                  banner: null,
                  theme: null,
                  font: null,
                },
                content: {
                  slogan: null,
                  introVideo: null,
                  skills: [],
                  certifications: [],
                  awards: [],
                },
                engagement: {
                  highlightReview: null,
                  callToAction: null,
                },
                interactive: {
                  approach: null,
                  faq: [],
                },
              },
            }))

            responseData = [...tempContractorData, ...responseData]
          }

          const totalPages = Math.ceil(total / pageSize)

          return reply.status(200).send({
            data: responseData,
            meta: { page, totalPages, totalRecords: total },
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply.status(500).send({
            errors: [{
              title: 'Internal Server Error',
              detail: 'Failed to fetch users'
            }]
          })
        }
      },
    })
  }
}

function getUsersForChat() {
  return {
    description: 'Get active users for chat',
    summary: 'Get active users for chat',
    tags: ['User'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        page: {
          type: 'integer',
          default: 1,
        },
        pageSize: {
          type: 'integer',
          default: 5,
          maximum: 100,
          minimum: 5,
        },
        includeTempContractors: {
          type: 'boolean',
          default: false,
        },
      },
      required: ['page', 'pageSize'],
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              oneOf: [{ allOf: [ref('User')] }],
            },
          },
          meta: jsonApi.object({
            properties: {
              page: {
                type: 'number',
              },
              totalPages: {
                type: 'number',
              },
              totalRecords: {
                type: 'number',
              },
            },
          } as const),
        },
        required: ['data', 'meta'],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  }
}