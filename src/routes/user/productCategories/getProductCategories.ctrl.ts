import { EntityManager } from 'typeorm'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { AppFastifyInstance } from '../../../openapi'
import { listProductCategories } from '../../../domain/productCategories/listProductCategories'

export { registerGetProductCategoriesController }

function registerGetProductCategoriesController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/users/get-product-categories',
      schema: getGetProductCategoriesSchema(),
      handler: async (req, reply) => {
        const productCategories = await listProductCategories({
          entityManager,
        })()

        return reply.status(200).send({
          data: productCategories.map(({ name, slug }) => {
            return { label: name, id: slug }
          }),
        })
      },
    })
  }
}

function getGetProductCategoriesSchema() {
  return {
    description: 'get product categories',
    summary: 'get product categories',
    tags: ['users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    response: {
      200: jsonApi.object({
        description: 'Product categories successfully fetched',
        properties: {
          data: {
            type: 'object',
            items: {
              type: 'object',
              properties: {
                id: {
                  type: 'string',
                },
                label: {
                  type: 'string',
                },
              },
              required: ['name', 'value'],
            },
          },
        },
        required: ['data'],
      } as const),
      400: jsonApi.validationErrorResponse(),
    } as const,
  }
}
