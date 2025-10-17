import { ErrorObject } from 'ajv'
import { FastifyInstance, FastifyError } from 'fastify'
import { SchemaErrorDataVar } from 'fastify/types/schema'

export { addJsonApiErrorHandler, addJsonApiRouteNotFoundErrorHandler }

function addJsonApiErrorHandler(app: FastifyInstance) {
  app.setErrorHandler(async (error: FastifyError, req, reply) => {
    if (error.validation && error.validationContext) {
      const { validation: validationErrors, validationContext } = error

      return reply.status(400).send({
        errors: validationErrors.map((eachError) =>
          buildValidationError(eachError, validationContext)
        ),
      })
    }

    if (error.statusCode === 400 && error instanceof SyntaxError) {
      return reply.status(400).send({
        errors: [
          {
            code: 'BAD_REQUEST',
            title: 'Validation error',
            detail: error.message,
            source: { pointer: '' },
          },
        ],
      })
    }

    req.log.error({ err: error }, 'Internal server error')

    const unhandledErrorResponse = {
      errors: [
        {
          id: req.id,
          code: 'INTERNAL_SERVER_ERROR',
          title: 'Server error',
          detail: 'Something went wrong',
        },
      ],
    }

    return reply.status(error.statusCode || 500).send(unhandledErrorResponse)
  })
}

function addJsonApiRouteNotFoundErrorHandler(app: FastifyInstance) {
  app.setNotFoundHandler((_req, reply) => {
    reply.status(404).send({
      errors: [
        {
          code: 'ROUTE_NOT_FOUND',
          title: 'Not found',
        },
      ],
    })
  })
}

function buildValidationError(error: ErrorObject, context: ValidationContext) {
  return {
    title: 'Validation error',
    detail: error.message,
    source: buildValidationErrorSource(error, context),
    meta: error.params,
  }
}

function buildValidationErrorSource(
  error: ErrorObject,
  context: ValidationContext
) {
  const { instancePath } = error

  switch (context) {
    case 'body':
      return { pointer: instancePath }
    case 'parameters':
    case 'querystring':
      return { parameter: instancePath.replace(/^\//, '') }
    case 'headers':
      return { header: instancePath.replace(/^\//, '') }
    default:
      return { pointer: instancePath }
  }
}

type ValidationContext =
  | 'body'
  | 'parameters'
  | 'querystring'
  | 'headers'
  | 'params'

declare module '@fastify/error' {
  interface FastifyError {
    validationContext?: SchemaErrorDataVar
  }
}
