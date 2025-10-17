import { City } from '../../../database/entity/City'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { EntityManager } from 'typeorm'

export function registerGetCityFromContryListController(
  app: AppFastifyInstance
) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/city/:isoCode',
      schema: listCitiesFromCountruSchema(),
      handler: async (req, reply) => {
        const cities = await entityManager.find(City, {
          where: { countryCode: req.params.isoCode },
          order: {
            name: 'ASC',
          },
        })

        return reply.status(200).send({
          data: cities.map(({ id, ...payload }) => {
            return { ...payload }
          }),
        })
      },
    })
  }
}

function listCitiesFromCountruSchema() {
  return {
    description: 'List Cities from countru',
    summary: 'List Cities from countru',
    tags: ['country'],
    consumes: ['application/json'],
    produces: ['application/json'],

    params: jsonApi.object({
      properties: {
        isoCode: { type: 'string' },
      },
      required: ['isoCode'],
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'object',
            items: jsonApi.object({
              properties: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  countryCode: { type: 'string' },
                  stateCode: { type: 'string' },
                  latitude: { type: 'string' },
                  longitude: { type: 'string' },
                },
              },
            } as const),
          },
        },
        required: ['data'],
      } as const),
    } as const,
  }
}
