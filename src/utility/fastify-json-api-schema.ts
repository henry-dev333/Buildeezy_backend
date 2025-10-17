import { CastSchemaValue } from './fastify-typed-route/openapi/openapi'

import { object, type } from './fastify-json-api-utils'
import { errorResponse } from './schema/errors'
import { resourceIdentifier } from './schema/resource'

export { jsonApi }
export type { IncludeQuery }

const jsonApi = {
  type,
  object,

  errorResponse,
  errorResponceWithDynamiceMessage,

  resourceIdentifier,
  validationError,
  validationErrorResponse,
  emptyResponse,

  cursorPaginationQueryProperties,
  cursorMeta,
  cursorPageItem,

  includeQuery,
  fieldsQuery,
}

function emptyResponse<Schema extends Record<string, unknown>>(
  description: string,
  additionalSchema?: Schema
) {
  // type: 'null' seems to be the preferred way to define an empty response
  // in fastify-swagger, since version 4.8.3
  // https://github.com/fastify/fastify-swagger#empty-body-responses
  // https://github.com/fastify/fastify-swagger/pull/440

  const schema = {
    description,
    type: 'null',
    ...additionalSchema,
  } as const

  return schema
}

function validationError() {
  const errorSource = {
    oneOf: [
      object({
        properties: { pointer: { type: 'string' } },
        required: ['pointer'],
      } as const),
      object({
        properties: { parameter: { type: 'string' } },
        required: ['parameter'],
      } as const),
    ],
  }

  return object({
    properties: {
      title: { type: 'string' },
      detail: { type: 'string' },
      source: errorSource,
      meta: { type: 'object', additionalProperties: true },
    },
    required: ['title', 'detail', 'source'],
  } as const)
}

function validationErrorWithDynamicMessage() {
  return object({
    properties: {
      title: { type: 'string' },
      detail: { type: 'string' },
      meta: { type: 'object', additionalProperties: true },
    },
    required: ['title', 'detail'],
  } as const)
}

function validationErrorResponse() {
  return object({
    description: 'Validation error',
    properties: {
      errors: {
        type: 'array',
        items: validationError(),
      },
    },
    required: ['errors'],
  } as const)
}

function errorResponceWithDynamiceMessage() {
  return object({
    description: 'Validation error',
    properties: {
      errors: {
        type: 'array',
        items: validationErrorWithDynamicMessage(),
      },
    },
    required: ['errors'],
  } as const)
}

function cursorPaginationQueryProperties(options: {
  defaultSize: number
  maxSize: number
  cursorLength?: number
}) {
  const cursor = {
    type: 'string' as const,
    pattern: '^[a-zA-Z0-9_-]+$',
    minLength: options.cursorLength ?? 1,
    maxLength: options.cursorLength,
  }

  return {
    'page[size]': {
      type: 'integer',
      default: options.defaultSize,
      minimum: 1,
      maximum: options.maxSize,
    } as const,
    'page[after]': cursor,
    'page[before]': cursor,
  }
}

function cursorMeta<Options extends { nullable?: boolean }>(options?: Options) {
  const { nullable = false } = options ?? {}

  return {
    type: 'string' as const,
    nullable: nullable as Options extends { nullable: true } ? true : false,
  }
}

function cursorPageItem() {
  return jsonApi.object({
    properties: {
      meta: jsonApi.object({
        properties: { cursor: cursorMeta({ nullable: false }) },
        required: ['cursor'],
      } as const),
    },
    required: ['meta'],
  } as const)
}

type IncludeQuery<Paths extends readonly string[]> = string & { $Paths: Paths }

function includeQuery<Path extends string>(supportedPaths: readonly Path[]) {
  const schema = {
    description:
      `Comma-separated list of relationships that should be included, available values:\n` +
      csvAllowedValuesMarkdown(supportedPaths),
    ...csv(supportedPaths),
  }

  // smuggle the supported paths for parseIncludeQuery, so it can return Path[]
  return schema as CastSchemaValue<typeof schema, IncludeQuery<Path[]>>
}

function fieldsQuery(resourceType: string, allowedFields: readonly string[]) {
  return {
    description:
      `Comma-separated list of fields to include in ${resourceType} resources, available fields:\n` +
      csvAllowedValuesMarkdown(allowedFields),
    ...csv(allowedFields),
  }
}

function csv(allowedValues: readonly string[]) {
  return {
    type: 'string' as const,
    pattern: `^((${allowedValues.map(regexEscape).join('|')})(,|$))*$`,
  }
}

function csvAllowedValuesMarkdown(values: readonly string[]) {
  return values
    .slice()
    .sort()
    .map((value) => `- ${value}`)
    .join('\n')
}

function regexEscape(value: string) {
  // https://github.com/sindresorhus/escape-string-regexp/blob/v4.0.0/index.js#L10-L12
  return value.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&').replace(/-/g, '\\x2d')
}
