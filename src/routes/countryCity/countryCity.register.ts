import { FastifyInstance } from 'fastify'
import { registerGetCountryListController } from './getCountry/getCountry.ctrl'
import { EntityManager } from 'typeorm'
import { registerGetCityFromContryListController } from './getCity/getCity.ctrl'

interface RegisterDeps {
  entityManager: EntityManager
}

export const registerCountryCityRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager }: RegisterDeps) => {
    await app.register((app, _, done) => {
      registerGetCountryListController(app)({ entityManager })
      registerGetCityFromContryListController(app)({ entityManager })
      done()
    })
  }
