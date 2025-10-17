import type {
  ContextConfigDefault,
  FastifyBaseLogger,
  FastifyInstance,
  FastifySchema,
  FastifyTypeProviderDefault,
  HTTPMethods,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerBase,
  RawServerDefault,
  RouteOptions,
} from 'fastify'
import type { RouteGenericInterface } from 'fastify/types/route'

import type {
  FixedSchema,
  InferRequestSchema,
  SchemaDefinitions,
  TypedHandlerCallback,
} from './openapi/openapi'

export { fastifyTypedRoute } from './fastify-typed-route'
export { TypedFastifyInstance }

type TypedFastifyInstance<
  TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>,
  RawServer extends RawServerBase = RawServerDefault,
  RawRequest extends RawRequestDefaultExpression<RawServer> = RawRequestDefaultExpression<RawServer>,
  RawReply extends RawReplyDefaultExpression<RawServer> = RawReplyDefaultExpression<RawServer>,
  Logger extends FastifyBaseLogger = FastifyBaseLogger
> = FastifyInstance<
  RawServer,
  RawRequest,
  RawReply,
  Logger,
  FastifyTypeProviderDefault,
  TSchemaDefinitions
>

declare module 'fastify' {
  interface FastifyInstance<
    RawServer extends RawServerBase = RawServerDefault,
    RawRequest extends RawRequestDefaultExpression<RawServer> = RawRequestDefaultExpression<RawServer>,
    RawReply extends RawReplyDefaultExpression<RawServer> = RawReplyDefaultExpression<RawServer>,
    Logger = FastifyBaseLogger,
    TypeProvider extends FastifyTypeProviderDefault = FastifyTypeProviderDefault,
    TSchemaDefinitions extends SchemaDefinitions<
      string,
      FixedSchema
    > = SchemaDefinitions<string, FixedSchema>
  > {
    typedRoute<
      TypedFastifySchema extends FastifySchema,
      TSD extends SchemaDefinitions<string, FixedSchema> = TSchemaDefinitions,
      ContextConfig = ContextConfigDefault
    >(
      opts: TypedRouteOptions<
        TypedFastifySchema,
        TSD,
        RawServer,
        RawRequest,
        RawReply,
        ContextConfig
      >
    ): FastifyInstance<RawServer, RawRequest, RawReply, Logger, TypeProvider>
  }

  export interface TypedRouteOptions<
    TypedFastifySchema extends FastifySchema,
    TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>,
    RawServer extends RawServerBase = RawServerDefault,
    RawRequest extends RawRequestDefaultExpression<RawServer> = RawRequestDefaultExpression<RawServer>,
    RawReply extends RawReplyDefaultExpression<RawServer> = RawReplyDefaultExpression<RawServer>,
    RouteGeneric extends RouteGenericInterface = RouteGenericInterface,
    ContextConfig = ContextConfigDefault
  > extends Omit<
      RouteOptions<
        RawServer,
        RawRequest,
        RawReply,
        RouteGeneric,
        ContextConfig
      >,
      'handler' | 'schema' | 'preHandler'
    > {
    schema: TypedFastifySchema
    method: HTTPMethods | HTTPMethods[]
    url: string
    handler: TypedHandlerCallback<
      InferRequestSchema<TypedFastifySchema, TSchemaDefinitions>
    >
    preHandler?: TypedHandlerCallback<
      InferRequestSchema<TypedFastifySchema, TSchemaDefinitions>
    >[]
    // TODO: consider better typing to not lost
    // other generic informations in handler
    // handler: RouteHandlerMethod<
    //   RawServer,
    //   RawRequest,
    //   RawReply,
    //   TypedRouteGeneric,
    //   ContextConfig
    // >;
  }
}
