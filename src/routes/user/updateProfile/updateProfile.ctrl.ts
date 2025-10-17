import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { buildUserWithAdditionalResource } from '../../resources/UserResource'
import {
  updateUserAdditionalInfo,
  updateUserByEmail,
  updateUserStatus,
} from '../../../domain/user/updateUser'
import {
  findUserByDetailsOrFail,
  findUserProfileOrFail,
} from '../../../domain/user/findUser'
import { STATUS, User } from '../../../database/entity/User'
import { findExternalRating } from '../../../domain/externalRating/findExternalRating'
import { giveRatingWithoutJob } from '../../../domain/rating/giveRating'
import { deleteExternalRating } from '../../../domain/externalRating/deleteExternalRating'
import { updateProfileCompletionPercentage } from '../../../domain/user/updateProfileCompletion'

export { registerUpdateUserController }

function registerUpdateUserController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'PATCH',
      url: '/user/update-profile',
      schema: updateUserSchema(),
      handler: async (req, reply) => {
        try {
          const {
            type: _type,
            avatar,
            description,
            firstName,
            lastName,
            country,
            city,
            jobTypePreference,
            profileCompletionPercentage,
            ...payload
          } = req.body.data
          const user = await findUserByDetailsOrFail({ entityManager })(
            req.authorizedUserId
          )
          const updatedData: {
            avatar?: string
            description?: string
            status?: number
            firstName?: string
            lastName?: string
            country?: string
            city?: string
            jobTypePreference?: string
            profileCompletionPercentage?: number
          } = {}

          if (avatar) updatedData.avatar = avatar
          if (description) updatedData.description = description
          if (firstName) updatedData.firstName = firstName
          if (lastName) updatedData.lastName = lastName
          if (country) updatedData.country = country
          if (city) updatedData.city = city
          if (jobTypePreference)
            updatedData.jobTypePreference = jobTypePreference
          if (profileCompletionPercentage !== undefined)
            updatedData.profileCompletionPercentage = profileCompletionPercentage
          else if (user.profileCompletionPercentage === null || user.profileCompletionPercentage === 0) {
            // For existing users with no completion percentage, they need to send it from frontend
            // The frontend should calculate and send the percentage when user updates profile
          }

          let updatedUser: User | null
          await entityManager.transaction(
            async (transactionalEntityManager) => {
              if (Object.keys(updatedData).length > 0) {
                await updateUserByEmail({
                  entityManager: transactionalEntityManager,
                })({
                  email: user.email,
                  payload: updatedData,
                })
              }
              updatedUser = await updateUserAdditionalInfo({
                entityManager: transactionalEntityManager,
              })({
                userId: user.id,
                userType: user.userType,
                user: user,
                payload,
              })
            }
          )

          if (
            updatedUser.status === STATUS.REGISTERED ||
            updatedUser.status === STATUS.UNVERIFIED
          ) {
            await updateUserStatus({ entityManager })({
              user: updatedUser,
            })
            const externalRatings = await findExternalRating({ entityManager })(
              {
                email: updatedUser.email,
              }
            )
            if (externalRatings && externalRatings.length) {
              externalRatings.map(async (externalRating) => {
                const {
                  id,
                  quality,
                  qualityReason,
                  timelineMeeetings,
                  timelineMeeetingsReason,
                  costing,
                  costingReason,
                  experince,
                  experinceReason,
                  likes,
                  dislikes,
                  startDate,
                  endDate,
                  cost,
                  services,
                } = externalRating
                await giveRatingWithoutJob({ entityManager })({
                  userId: externalRating.authorId,
                  contractorId: updatedUser.id,
                  payload: {
                    quality,
                    timelineMeeetings,
                    costing,
                    experince,
                    likes,
                    dislikes,
                    startDate,
                    endDate,
                    cost,
                    services,
                    qualityReason,
                    timelineMeeetingsReason,
                    costingReason,
                    experinceReason,
                  },
                })
                await deleteExternalRating({ entityManager })(id)
              })
            }
          }
          const latestUpdated = await findUserProfileOrFail({ entityManager })(
            user.id
          )

          // Update profile completion percentage if not provided by frontend
          if (profileCompletionPercentage === undefined) {
            await updateProfileCompletionPercentage({ entityManager, userId: user.id });
          }

          return reply.status(200).send({
            data: {
              ...buildUserWithAdditionalResource(latestUpdated),
            },
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply.status(400).send({
            errors: [
              {
                title: "Bad Request",
                detail: error.message,
              },
            ],
          });
        }
      },
    })
  }
}

function updateUserSchema() {
  return {
    summary: 'update user profile',
    description: 'update user profile',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('user_profile'),
            sellingProductType: {
              oneOf: [
                { type: 'array', items: { type: 'string' } },
                {
                  type: 'null',
                },
              ],
            },
            isDeliver: { type: 'string', enum: ['yes', 'no'] },
            verificationType: { type: 'string' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            category: { type: 'string' },
            jobTypePreference: { type: 'string' },
            country: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                isoCode: { type: 'string' },
                flag: { type: 'string' },
                phoneCode: { type: 'string' },
                currency: { type: 'string' },
                latitude: { type: 'string' },
                longitude: { type: 'string' },
                timezones: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      zoneName: { type: 'string' },
                      gmtOffset: { type: 'integer' },
                      gmtOffsetName: { type: 'string' },
                      abbreviation: { type: 'string' },
                      tzName: { type: 'string' },
                    },
                  },
                },
              },
            },
            city: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                countryCode: { type: 'string' },
                stateCode: { type: 'string' },
                latitude: { type: 'string' },
                longitude: { type: 'string' },
              },
            },
            verificationDoc: { type: 'string' },
            residenceDoc: { type: 'string' },
            companyDetails: {
              oneOf: [
                {
                  type: 'object',
                  properties: {
                    website: {
                      type: 'string',
                    },
                    address: {
                      type: 'string',
                    },
                    email: {
                      type: 'string',
                    },
                    paymentAccount: {
                      type: 'string',
                    },
                    displayOrder: {
                      type: 'number',
                    },
                  },
                },
                {
                  type: 'null',
                },
              ],
            },
            professionalAffiliations: {
              oneOf: [
                {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      memberSince: { type: 'integer' },
                      licenceNumber: { type: 'string' },
                      description: { type: 'string' },
                      displayOrder: { type: 'number' },
                    },
                  }
                },
                {
                  type: 'null',
                },
              ],
            },
            contactType: {
              oneOf: [
                { type: 'array', items: { type: 'string' } },
                {
                  type: 'null',
                },
              ],
            },
            openingHours: {
              oneOf: [
                {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      daysOfWeek: { type: 'array', items: { type: 'string' } },
                      startTime: { type: 'string' },
                      endTime: { type: 'string' },
                    },
                    required: ['daysOfWeek'],
                  },
                },
                {
                  type: 'null',
                },
              ],
            },
            currency: { type: 'array', items: { type: 'string' } },
            description: { type: 'string' },
            experienceLevel: { type: 'string' },
            pastClients: {
              oneOf: [
                {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string', nullable: true },
                      email: { type: 'string', nullable: true },
                      phoneNumber: { type: 'string', nullable: true },
                      document: { type: 'array', items: { type: 'string' } },
                    },
                    required: ['name'],
                  },
                },
                {
                  type: 'null',
                },
              ],
            },
            preferContactedTime: {
              type: 'array',
              items: { type: 'string' },
              description: 'Preferred times for contact',
            },
            avatar: { type: 'string' },
            profileCompletionPercentage: { type: 'number' },
          },
          required: ['type'],
        }),
      },
      required: ['data'],
    }),

    response: {
      200: {
        description: 'User profile updated successfully',
        ...jsonApi.object({
          properties: {
            data: {
              allOf: [ref('UserWithAdditionalInfo')],
            },
          },
          required: ['data'],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  }
}
