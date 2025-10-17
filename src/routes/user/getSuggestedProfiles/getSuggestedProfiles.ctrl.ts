import { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { buildUserResource } from '../../resources/UserResource'
import { User, STATUS, USER_TYPE } from '../../../database/entity/User'

export { registerGetSuggestedProfilesController }

function registerGetSuggestedProfilesController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/suggested-profiles',
      schema: getSuggestedProfilesSchema(),
      handler: async (req, reply) => {
        try {
          const { page = 1, pageSize = 6, onlyVerified = false } = req.query

          // Build query for users with 100% profile completion
          // Include all professional user types (both original and V2 versions)
          // Only filter by isVerified status when requested, not by user.status field
          // OPTIMIZED: Load only essential data for suggestions list
          let query = entityManager
            .createQueryBuilder(User, 'user')
            .leftJoinAndSelect('user.profileDesign', 'profileDesign')
            // Remove heavy joins for list view - load only basic profile design
            .where('user.profileCompletionPercentage >= :completionPercentage', { 
              completionPercentage: 100 
            })
            .andWhere('user.userType IN (:...userTypes)', { 
              userTypes: [
                USER_TYPE.CONTRACTER, // 'contractor'
                USER_TYPE.SPECIALIST, // 'specialist' 
                USER_TYPE.VENDOR, // 'vendor'
                USER_TYPE.CONTRACTER_V2, // 'Contracting Companies'
                USER_TYPE.SPECIALIST_V2, // 'Professionals'
              ] 
            })

          // If only verified users requested
          if (onlyVerified) {
            query = query.andWhere('user.isVerified = :isVerified', { isVerified: true })
          }

          // Add pagination and ordering
          query = query
            .orderBy('user.isVerified', 'DESC') // Verified users first
            .addOrderBy('user.createdAt', 'DESC') // Then by newest
            .skip((page - 1) * pageSize)
            .take(pageSize)


          const [users, total] = await query.getManyAndCount()

          // Map users to response format with profile design
          const responseData = users.map((user) => ({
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
                skills: [],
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

          const totalPages = Math.ceil(total / pageSize)

          return reply.status(200).send({
            data: responseData,
            meta: { 
              page, 
              pageSize,
              totalPages, 
              totalRecords: total,
              completionFilter: '100%',
              verifiedOnly: onlyVerified 
            },
          } as any)
        } catch (error) {
          console.error('Error fetching suggested profiles:', error)
          return reply.status(500).send({
            errors: [{
              title: 'Internal Server Error',
              detail: 'Failed to fetch suggested profiles'
            }]
          })
        }
      },
    })
  }
}

function getSuggestedProfilesSchema() {
  return {
    summary: 'Get suggested profiles with 100% completion',
    description: 'Fetch paginated list of all professional user types (contractors, specialists, vendors, contracting companies, professionals) with complete profiles (100% completion)',
    tags: ['User'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        page: {
          type: 'integer',
          default: 1,
          minimum: 1,
        },
        pageSize: {
          type: 'integer',
          default: 6,
          maximum: 20,
          minimum: 1,
        },
        onlyVerified: {
          type: 'boolean',
          default: false,
        },
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              allOf: [
                ref('User'),
                {
                  type: 'object',
                  properties: {
                    profileDesign: {
                      type: 'object',
                      properties: {
                        layout: {
                          type: 'object',
                          properties: {
                            banner: { type: ['string', 'null'] },
                            theme: { type: ['string', 'null'] },
                            font: { type: ['string', 'null'] },
                          },
                        },
                        content: {
                          type: 'object',
                          properties: {
                            slogan: { type: ['string', 'null'] },
                            introVideo: { type: ['string', 'null'] },
                            skills: { type: 'array', items: {} },
                            certifications: { type: 'array', items: {} },
                            awards: { type: 'array', items: {} },
                          },
                        },
                        engagement: {
                          type: 'object',
                          properties: {
                            highlightReview: { type: ['string', 'null'] },
                            callToAction: { type: ['string', 'null'] },
                          },
                        },
                        interactive: {
                          type: 'object',
                          properties: {
                            approach: { type: ['string', 'null'] },
                            faq: { type: 'array', items: {} },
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
            type: 'object',
            properties: {
              page: { type: 'integer' },
              pageSize: { type: 'integer' },
              totalPages: { type: 'integer' },
              totalRecords: { type: 'integer' },
              completionFilter: { type: 'string' },
              verifiedOnly: { type: 'boolean' },
            },
            required: ['page', 'pageSize', 'totalPages', 'totalRecords'],
          },
        },
        required: ['data', 'meta'],
      } as const),
      500: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  }
}