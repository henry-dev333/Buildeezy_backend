import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'

import { buildUserWithAdditionalResource } from '../../resources/UserResource'
import { updateUserByEmail } from '../../../domain/user/updateUser'
import {
  findUserByDetailsOrFail,
  findUserProfileOrFail,
} from '../../../domain/user/findUser'
import { USER_TYPE } from '../../../database/entity/User'

export { registerUpdateAdminProfileController }

function registerUpdateAdminProfileController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'PATCH',
      url: '/admin/update-profile',
      schema: updateAdminProfileSchema(),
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
          } = req.body.data

          const user = await findUserByDetailsOrFail({ entityManager })(
            req.authorizedUserId
          )

          // Ensure the user is an admin
          if (user.userType !== USER_TYPE.ADMIN) {
            return reply.status(403).send({
              errors: [
                {
                  title: "Forbidden",
                  detail: "Only admin users can update admin profiles",
                },
              ],
            })
          }

          const updatedData: {
            avatar?: string
            description?: string
            firstName?: string
            lastName?: string
            country?: string
            city?: string
          } = {}

          if (avatar !== undefined) updatedData.avatar = avatar
          if (description !== undefined) updatedData.description = description
          if (firstName !== undefined) updatedData.firstName = firstName
          if (lastName !== undefined) updatedData.lastName = lastName
          if (country !== undefined) updatedData.country = country
          if (city !== undefined) updatedData.city = city

          if (Object.keys(updatedData).length > 0) {
            await updateUserByEmail({ entityManager })({
              email: user.email,
              payload: updatedData,
            })
          }

          const updatedUser = await findUserProfileOrFail({ entityManager })(
            user.id
          )

          return reply.status(200).send({
            data: {
              ...buildUserWithAdditionalResource(updatedUser),
            },
          })
        } catch (error) {
          console.log('🚀 ~ admin update handler: ~ error:', error)
          return reply.status(400).send({
            errors: [
              {
                title: "Bad Request",
                detail: error.message,
              },
            ],
          })
        }
      },
    })
  }
}

function updateAdminProfileSchema() {
  return {
    summary: 'update admin profile',
    description: 'update admin user profile - simplified version for admin users',
    tags: ['admin'],
    consumes: ['application/json'],
    produces: ['application/json'],

    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            type: jsonApi.type('admin_profile'),
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            avatar: { type: 'string' },
            description: { type: 'string' },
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
          },
          required: ['type'],
        }),
      },
      required: ['data'],
    }),

    response: {
      200: {
        description: 'Admin profile updated successfully',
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
      403: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  }
}