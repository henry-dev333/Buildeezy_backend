import { fastifySwagger, JSONObject } from '@fastify/swagger'
import { FastifyInstance, FastifySchema } from 'fastify'
import * as fs from 'fs'
import { OpenAPIV3 } from 'openapi-types'
import {
  authenticatedUserResourceSchema,
  userResourceSchema,
  UserWithAdditionalSchema,
} from './routes/resources/UserResource'
import { adSchema } from './routes/resources/advertisement'
import { commonBidSchema } from './routes/resources/bid'
import { bidInvitationSchema } from './routes/resources/bidInvitation'
import { jobResourceSchema } from './routes/resources/job'
import { milestoneSchema } from './routes/resources/milestone'
import { notificationSchema } from './routes/resources/notification'
import { CSRF_PROTECTION_HEADER } from './utility/csrfProtectionHeader'
import { jsonApi } from './utility/fastify-json-api-schema'
import { TypedFastifyInstance } from './utility/fastify-typed-route/fastify-typed-route-type'
import { ExtractFromSchema } from './utility/fastify-typed-route/openapi/openapi'
import { VERSIONING_HEADER_NAME } from './utility/fastify-version-api'
import { ACCEPTED_VERSIONS } from './version'
import fastifySwaggerUi = require('@fastify/swagger-ui')

export {
  authorizedRoute, buildOpenApiSchema,
  ref,
  refPath, saveOpenapiSchemaInRepo, schemaDefinitions
}
export type { AppFastifyInstance, AppSchemaDefinitions, AppSchemaValue }

const authorizedRouteSecurity: {
  security: Array<{ [securityLabel: string]: string[] }>
} = {
  security: [{ cookieAuth: [] }, { bearerAuth: [] }],
}

const authorizedRoute = {
  security: authorizedRouteSecurity,
  unauthorizedResponse: () =>
    jsonApi.errorResponse(
      'The request cannot be processed because it lacks ' +
        'valid authentication credentials for the target resource.'
    ),
}
function myUserSchema() {
  return jsonApi.object({
    properties: {
      relationship: {
        type: 'string',
        nullable: true,
        enum: ['followed', 'friends'],
      },
    },
    required: ['relationship'],
  } as const)
}

// here you can define shared schema definitions for you endpoints schemas
const schemaDefinitions = {
  MyUser: myUserSchema(),
  AuthenticatedUser: authenticatedUserResourceSchema(),
  User: userResourceSchema(),
  UserWithAdditionalInfo: UserWithAdditionalSchema(),
  Job: jobResourceSchema(),
  Bid: commonBidSchema(),
  Ad: adSchema(),
  Notification: notificationSchema(),
  Milestone: milestoneSchema(),
  BidInvitation: bidInvitationSchema(),
}

type AppSchemaDefinitions = typeof schemaDefinitions
type AppSchemaValue<Schema> = ExtractFromSchema<Schema, AppSchemaDefinitions>
type AppFastifyInstance = TypedFastifyInstance<AppSchemaDefinitions>

function buildOpenApiSchema(app: FastifyInstance) {
  const openApiSchema = app.swagger() as OpenAPIV3.Document
  const allSchemas = app.getSchemas() as Record<string, OpenAPIV3.SchemaObject>

  openApiSchema.components = {
    ...openApiSchema.components,
    schemas: {
      ...Object.fromEntries(
        Object.entries(allSchemas).map(([schemaId, schema]) => {
          return [extractSchemaName(schemaId), schema]
        })
      ),
    },
  }

  openApiSchema.paths = {
    ...Object.fromEntries(
      Object.entries(openApiSchema.paths).filter(
        ([path]) => path !== '*' && path !== '{wildcard}'
      )
    ),
  }

  return openApiSchema
}

const extractSchemaName = (schemaId: string) => {
  // extract <SCHEMA_NAME> from #/components/schemas/<SCHEMA_NAME>
  const parts = schemaId.split('/')
  const schemaName = parts[parts.length - 1]
  return schemaName || schemaId
}

function saveOpenapiSchemaInRepo(app: FastifyInstance) {
  const openApiSchema = buildOpenApiSchema(app)

  fs.writeFileSync('./openapi.json', JSON.stringify(openApiSchema, null, 2))
}

export async function registerSwagger(app: FastifyInstance) {
  // having TS troubles? Remember to include { [key: string]: unknown }
  // in your schema transformer's argument
  // FIXME schema return undefined in the transform functions
  // const schemaTransformer = transformSchema(
  //   withJsonApiContentType,
  //   withVersioningHeader,
  //   withCsrfProtectionHeader
  // )
  // keepSwaggerSession(app)
  // https://github.com/fastify/fastify-swagger
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'Buildeezy API',
        version: ACCEPTED_VERSIONS[0],
        description:
          `Every request requires you to specify a value for the ${VERSIONING_HEADER_NAME} header.` +
          `Pass 'latest' to send a request to the latest accepted API version. Read more details about versioning in the documentation.`,
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Access token stored in "Authorization" header',
          },
          cookieAuth: {
            type: 'apiKey',
            description: 'Access token stored in "accessToken" cookie',
            in: 'cookie',
            name: 'accessToken',
          },
        },
      },
    },
    // transform: schemaTransformer, // FIXME schema return undefined in the transform functions
    refResolver: {
      buildLocalReference(json) {
        return extractSchemaName(json.$id as string)
      },
    },
  })
  await app.register(fastifySwaggerUi, {
    routePrefix: '/documentation',
    staticCSP: false,
    uiConfig: { deepLinking: true },
  })

  for (const [schemaId, schema] of Object.entries(schemaDefinitions)) {
    app.addSchema({
      $id: `#/components/schemas/${schemaId}`,
      ...schema,
    })
  }
}

function transformSchema(
  ...transformers: ((schema: FastifySchema) => FastifySchema)[]
) {
  const transform = transformers.reduce(
    (a, b) => (schema) => a(b(schema)),
    (schema) => schema
  )

  return ({ schema, url }: { schema: FastifySchema; url: string }) => ({
    schema: transform(schema) as JSONObject,
    url,
  })
}

function withVersioningHeader(schema: FastifySchema) {
  return withHeader(schema, VERSIONING_HEADER_NAME, {
    type: 'string',
    default: 'latest',
    enum: [...ACCEPTED_VERSIONS, 'latest'],
    description: 'Versioning header',
  })
}

function withCsrfProtectionHeader(schema: FastifySchema) {
  return withHeader(schema, CSRF_PROTECTION_HEADER, {
    type: 'string',
    default: '',
    description: 'CSRF protection header',
  })
}

function withHeader<HeaderName extends string, Header>(
  schema: FastifySchema,
  headerName: HeaderName,
  headerBody: Header
) {
  const headers = schema.headers as
    | { properties?: Record<string, unknown>; required?: string[] }
    | undefined

  if (headers) {
    return {
      ...schema,
      headers: {
        ...headers,
        properties: {
          ...headers.properties,
          [headerName]: headerBody,
        },
        required: headers.required
          ? [...headers.required, headerName]
          : [headerName],
      },
    }
  }
  return {
    ...schema,
    headers: {
      type: 'object',
      properties: {
        [headerName]: headerBody,
      },
      required: [headerName],
    },
  }
}

function withJsonApiContentType(schema: FastifySchema) {
  return {
    ...schema,
    consumes: schema.consumes || ['application/json'],
    produces: schema.produces || ['application/json'],
  }
}

function refPath<T extends keyof AppSchemaDefinitions>(component: T) {
  return `#/components/schemas/${component}` as const
}

function ref<T extends keyof AppSchemaDefinitions>(component: T) {
  return { $ref: refPath(component) }
}

// function keepSwaggerSession(app: FastifyInstance) {
//   app.addHook<PassThrough | string>('onSend', async (req, _reply, payload) => {
//     try {
//       if (
//         req.method === 'GET' &&
//         req.url === '/documentation/static/index.html'
//       ) {
//         let newPayload: string

//         if (typeof payload === 'string') {
//           newPayload = payload
//         } else if (payload instanceof PassThrough) {
//           newPayload = await streamToString(payload)
//         } else {
//           console.log('Unexpected payload type:', typeof payload)
//           return payload
//         }

//         const url = `${req.protocol}://${req.hostname}`
//         return newPayload.replace(
//           '</body>',
//           `${injectJavascript(url)}\n</body>`
//         )
//       }
//       return payload
//     } catch (error) {
//       console.log('🚀 ~ app.addHook<PassThrough|string> ~ error:', error)
//       return payload
//     }
//   })

//   function streamToString(stream: PassThrough) {
//     const chunks: Buffer[] = []
//     return new Promise<string>((resolve, reject) => {
//       stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)))
//       stream.on('error', (err) => reject(err))
//       stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
//     })
//   }

//   const injectJavascript = (url: string) => `
//     <script nonce="swaggerRefreshTokenHack">
//       const url = "${url}";
//       regularRefreshSession(url);
//       refreshSession(url);
//       function regularRefreshSession(serverAddress) {
//         console.log("Installing session auto-refresh plugin")
//         setInterval(() => refreshSession(serverAddress), 60_000);
//       }
//       function refreshSession(serverAddress) {
//         fetch(serverAddress + '/session', {
//           method: 'PUT',
//           headers: { 'X-Api-Version': 'latest', 'x-csrf-protected': '' },
//         }).then((res) =>
//           res.status >= 400
//             ? console.error('Session prolonging failed')
//             : console.log('Session prolonged')
//         );
//       }
//     </script>
//   `
// }
