import { object, type } from '../fastify-json-api-utils'

export { resourceObject, resourceIdentifier, isResourceObject, isResourceRef }
export type { ResourceRef, ResourceObject, JsonApiResourceObject }

type ResourceRef<T extends string = string> = { $ref: T }

type ResourceObject<Type = string, T = unknown> = Readonly<{
  type: Type
}> &
  ExtractFromKey<T, 'attributes'> &
  ExtractFromKey<T, 'relationships'> &
  ExtractFromKey<T, 'links'> &
  ExtractFromKey<T, 'meta'>

type ExtractFromKey<Schema, Key extends string> = Schema extends {
  [key in Key]: infer R
}
  ? { [key in Key]: R }
  : { [key in Key]?: Record<string, unknown> }

function resourceIdentifier<Type extends string>(
  typeName: Type,
  options: { idFormat?: string } = {}
) {
  const { idFormat } = options
  return object({
    properties: {
      type: type(typeName),
      id: {
        type: 'string',
        ...(idFormat && { format: idFormat }),
      },
    },
    required: ['type', 'id'],
  } as const)
}

function isResourceRef(obj: ResourceObject | ResourceRef): obj is ResourceRef {
  return Boolean((obj as ResourceRef).$ref)
}

function isResourceObject(
  obj: ResourceObject | ResourceRef
): obj is ResourceObject {
  return !Boolean((obj as ResourceRef).$ref)
}

function newResourceObject<A extends ResourceObject>(resourceObjectSchema: A) {
  return {
    type: 'object',
    properties: {
      type: { type: 'string', enum: [resourceObjectSchema.type] },
      ...spreadResourceObjectProperty('attributes', resourceObjectSchema),
      ...spreadResourceObjectProperty('relationships', resourceObjectSchema),
      ...spreadResourceObjectProperty('links', resourceObjectSchema),
      ...spreadResourceObjectProperty('meta', resourceObjectSchema),
    },
    required: Object.keys(resourceObjectSchema),
    additionalProperties: false,
  } as JsonApiResourceObject<A, false>
}

function resourceObject<
  A extends ResourceObject,
  // cache for inferring id field type
  Config extends { withId: boolean }
>(resourceObjectSchema: A, additionalConfig: Config) {
  const newResource = newResourceObject(resourceObjectSchema)
  return {
    ...newResource,
    properties: {
      ...(additionalConfig.withId ? { id: { type: 'string' } } : {}),
      ...newResource.properties,
    },
    required: [
      ...(additionalConfig.withId ? ['id'] : []),
      ...Object.keys(resourceObjectSchema),
    ],
  } as JsonApiResourceObject<A, Config['withId'] extends true ? true : false>
}

function spreadResourceObjectProperty<A extends ResourceObject>(
  property: 'attributes' | 'relationships' | 'links' | 'meta',
  resourceObject: A
) {
  const prop = resourceObject[property]

  return (
    prop
      ? {
          [property]: {
            type: 'object',
            additionalProperties: false,
            ...prop,
          },
        }
      : {}
  ) as {
    [Property in typeof property]: A[Property] & {
      type: 'object'
      additionalProperties: false
    }
  }
}

interface JsonApiResourceObject<
  A extends ResourceObject,
  IncludeId extends boolean
> {
  type: 'object'
  properties: {
    type: { type: 'string'; enum: readonly [A['type']] }
    attributes: A['attributes'] & {
      type: 'object'
      additionalProperties: false
    }
    relationships: A['relationships'] & {
      type: 'object'
      additionalProperties: false
    }
    links: A['links'] & {
      type: 'object'
      additionalProperties: false
    }
    meta: A['meta'] & {
      type: 'object'
      additionalProperties: false
    }
    // TODO: come up with a solution that does not require IncludeId at all
    // eslint-disable-next-line @typescript-eslint/ban-types
  } & (IncludeId extends true ? { id: { type: 'string' } } : {})
  additionalProperties: false
  required: (
    | 'type'
    // trick to avoid never or unknown in fallback: 'type' | 'type' will come down to 'type'
    // when 'id' field should not exist
    | (IncludeId extends true ? 'id' : 'type')
    | keyof A
  )[]
}
