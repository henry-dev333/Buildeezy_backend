// Add this new controller to get temp contractor details

import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { ContractorTempData, TEMP_CONTRACTOR_STATUS } from '../../../database/entity/ContractorTempData'
import { USER_TYPE } from '../../../database/entity/User'

export { registerGetTempContractorController }

function registerGetTempContractorController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/user/temp-contractors/:tempContractorId',
      schema: getTempContractorSchema(),
      handler: async (req, reply) => {
        try {
          const { tempContractorId } = req.params

          // Only clients can access temp contractor details
          if (req.authorizedUserType !== USER_TYPE.CLIENT) {
            return reply.status(403).send({
              errors: [{
                title: 'Forbidden',
                detail: 'Only client users can access temp contractor details',
              }]
            });
          }

          const tempContractor = await entityManager
            .getRepository(ContractorTempData)
            .findOne({
              where: {
                id: parseInt(tempContractorId),
                invitedByUserId: req.authorizedUserId, // Ensure they can only access their own invites
                status: TEMP_CONTRACTOR_STATUS.PENDING,
              },
            })

          if (!tempContractor) {
            return reply.status(404).send({
              errors: [{
                title: 'Not Found',
                detail: 'Temp contractor not found or access denied',
              }]
            });
          }

          return reply.status(200).send({
            data: {
              id: tempContractor.id,
              firstName: tempContractor.firstName,
              lastName: tempContractor.lastName,
              email: tempContractor.email,
              phone: tempContractor.phone,
              city: tempContractor.city,
              country: tempContractor.country,
              status: tempContractor.status,
              createdAt: tempContractor.createdAt.toISOString(),
            },
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
          return reply.status(500).send({
            errors: [{
              title: 'Internal Server Error',
              detail: 'Failed to fetch temp contractor details'
            }]
          })
        }
      },
    })
  }
}

function getTempContractorSchema() {
  return {
    description: 'Get temporary contractor details',
    summary: 'Get temporary contractor details',
    tags: ['contractors'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        tempContractorId: { 
          type: 'string',
          pattern: '^[0-9]+$',
        },
      },
      required: ['tempContractorId'],
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              firstName: { type: 'string' },
              lastName: { type: 'string' },
              email: { type: 'string', format: 'email' },
              phone: { type: 'string', nullable: true },
              city: { type: 'string', nullable: true },
              country: { type: 'string', nullable: true },
              status: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
            required: ['id', 'firstName', 'lastName', 'email', 'status', 'createdAt'],
          },
        },
        required: ['data'],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      403: jsonApi.errorResponceWithDynamiceMessage(),
      404: jsonApi.errorResponceWithDynamiceMessage(),
      500: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  }
}