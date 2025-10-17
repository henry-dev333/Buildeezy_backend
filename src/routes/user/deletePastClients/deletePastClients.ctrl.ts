import type { EntityManager } from 'typeorm'
import { AppFastifyInstance, ref } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { getPastClient } from '../../../domain/pastClient/getPastClient'
import { deletePastClient } from '../../../domain/pastClient/deletePastClient'
import { updateProfileCompletionPercentage } from '../../../domain/user/updateProfileCompletion'

export { registerDeleteUserPastClientController }

function registerDeleteUserPastClientController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'DELETE',
      url: '/user/:clientId',
      schema: deletePastClientSchema(),
      handler: async (req, reply) => {
        const { clientId } = req.params
        const client = await getPastClient({ entityManager })({
          clientId,
          userId: req.authorizedUserId,
        })

        if (!client) {
          return reply.status(404).send({
            errors: [
              {
                detail: 'Client not found',
                title: 'Client not found',
              },
            ],
          })
        }
        await deletePastClient({ entityManager })({
          clientId,
          userId: req.authorizedUserId,
        })

        // Update profile completion percentage after deleting past client
        await updateProfileCompletionPercentage({ entityManager, userId: req.authorizedUserId });

        return reply.status(204).send()
      },
    })
  }
}

function deletePastClientSchema() {
  return {
    summary: 'Delete past client',
    description: 'Delete past client',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        clientId: { type: 'number' },
      },
      required: ['clientId'],
    } as const),

    response: {
      204: jsonApi.emptyResponse('Client data deleted successfully'),
      404: jsonApi.errorResponse('Client not found'),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
