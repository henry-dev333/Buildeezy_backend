import { EntityManager } from 'typeorm'
import fastify, { FastifyInstance } from 'fastify'
import {
  createVersionConstraint,
  fastifyVersionedApi,
  VERSIONING_HEADER_NAME,
} from './utility/fastify-version-api'
import { ACCEPTED_VERSIONS } from './version'
import { ConstraintStrategy, Handler, HTTPVersion } from 'find-my-way'
import {
  addJsonApiErrorHandler,
  addJsonApiRouteNotFoundErrorHandler,
} from './utility/fastify-json-api-plugin'
import { fastifyTypedRoute } from './utility/fastify-typed-route/fastify-typed-route'
import FastifyFormidable from 'fastify-formidable'
import fastifyCookie from '@fastify/cookie'
import { registerSwagger } from './openapi'
import { registerGlobalAuthPlugins } from './routes/auth.plugins'
import Ajv from 'ajv'
import ajvFormats from 'ajv-formats'
import { addSnowflakeFormat } from './utility/snowflake-id/snowflake-ajv-format'
import { registerRouteHandlers } from './routes/index.register'
import { registerVeriffFullAutoHookController } from './routes/veriff/veriffFullAutoHook/veriffFullAutoHook.ctrl'
import { registerVeriffEventController } from './routes/veriff/veriffEventHook/veriffEventHook.ctrl'
import { registerVeriffDecisionController } from './routes/veriff/veriffDecisionHook/veriffDecisionHook.ctrl'
import { FirebaseMessaging } from './domain/Notification/sendNotification'
import { config } from './domain/token/key'

export { AppDependencies, setupApp }

type AppDependencies = {
  entityManager: EntityManager
  firebaseMessaging: FirebaseMessaging
}

async function setupApp({ entityManager, firebaseMessaging }: AppDependencies) {
  const baseApp = fastify({
    logger: config.environment !== 'production' ? true : false,
    exposeHeadRoutes: false,
    constraints: {
      version: createVersionConstraint(ACCEPTED_VERSIONS),
      accept: createAcceptConstraint(),
      contentType: createContentTypeConstraint(),
    },
    bodyLimit: 250 * 1024 * 1024,
  })

  const app = await registerGlobalPlugins(baseApp)

  const ajv = new Ajv({
    removeAdditional: true,
    useDefaults: true,
    coerceTypes: true,
    allErrors: true,
  })
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  // require('ajv-keywords/dist/keywords/transform')(ajv);
  ajvFormats(ajv, {
    mode: 'fast',
    formats: ['email', 'uuid', 'date-time', 'date', 'int64', 'url'],
  })

  addSnowflakeFormat(ajv)

  const serializer = (value: unknown) => JSON.stringify(value)
  const serializerCompiler = () => serializer

  app.setValidatorCompiler(({ schema }) => ajv.compile(schema))
  app.setSerializerCompiler(serializerCompiler)

  await app.register(async (app) => {
    await app.register(fastifyVersionedApi, {
      acceptedVersions: ACCEPTED_VERSIONS,
    })

    await registerRouteHandlers(app)({
      entityManager,
      firebaseMessaging,
    })
  })

  await registerVeriffDecisionController(app)({ entityManager })
  await registerVeriffEventController(app)({ entityManager })
  await registerVeriffFullAutoHookController(app)({ entityManager })

  return app
}

async function registerGlobalPlugins(app: FastifyInstance) {
  addJsonApiErrorHandler(app)
  addJsonApiRouteNotFoundErrorHandler(app)

  await app.register(fastifyTypedRoute)
  app.register(FastifyFormidable)

  await app.register(fastifyCookie)
  await registerSwagger(app)
  await registerGlobalAuthPlugins(app, {
    corsAllowedHeaders: [
      VERSIONING_HEADER_NAME,
      'content-type',
      'authorization',
    ],
  })

  return app
}

function createAcceptConstraint() {
  return createMimeTypeConstraint({ name: 'accept', header: 'accept' })
}

function createMimeTypeConstraint({
  name,
  header,
}: {
  name: string
  header: 'accept' | 'content-type'
}): ConstraintStrategy<HTTPVersion.V1> {
  return {
    name,

    storage: function () {
      let handlers: Record<string, Handler<HTTPVersion.V1>> = {}

      return {
        get: (key) => handlers[key] || null,
        set: (key, handler) => {
          handlers[key] = handler
        },
        del: (key) => {
          delete handlers[key]
        },
        empty: () => {
          handlers = {}
        },
      }
    },

    deriveConstraint: (req) => req.headers[header] ?? '',
    validate: () => true,
  }
}

function createContentTypeConstraint() {
  return createMimeTypeConstraint({
    name: 'contentType',
    header: 'content-type',
  })
}
