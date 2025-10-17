import { FastifyInstance, FastifyPluginCallback, RouteOptions } from 'fastify'
import fp from 'fastify-plugin'

import { FixedSchema } from './openapi/openapi'

export { fastifyTypedRoute }

type FastifyTypedRouteOptions<TSchemaKey extends string> = {
  schemaDefinitions: Record<TSchemaKey, FixedSchema>
}

function createFastifyTypedRoute<
  TSchemaKey extends string
>(): FastifyPluginCallback<FastifyTypedRouteOptions<TSchemaKey>> {
  return (app, _, done) => {
    app.decorate('typedRoute', typedRouteDecorator)

    done()
  }
}

const fastifyTypedRoute = fp(createFastifyTypedRoute())

function typedRouteDecorator(this: FastifyInstance, options: RouteOptions) {
  return this.route(options)
}
