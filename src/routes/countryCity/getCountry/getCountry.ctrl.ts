import { Country } from '../../../database/entity/Country'
import { AppFastifyInstance } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { EntityManager } from 'typeorm'

export function registerGetCountryListController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/country',
      schema: listCountriesSchema(),
      handler: async (req, reply) => {
        const counties = await entityManager.find(Country, {
          order: {
            name: 'ASC',
          },
        })

        return reply.status(200).send({
          data: counties.map(({ id, ...payload }) => {
            return { ...payload }
          }),
        })
      },
    })
  }
}

function listCountriesSchema() {
  return {
    description: 'List Countries',
    summary: 'List Countries',
    tags: ['country'],
    consumes: ['application/json'],
    produces: ['application/json'],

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
            } as const),
          },
        },
        required: ['data'],
      } as const),
    } as const,
  }
}
