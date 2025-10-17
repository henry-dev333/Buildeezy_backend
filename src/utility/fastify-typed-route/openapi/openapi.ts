/* eslint-disable @typescript-eslint/ban-types */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-interface */

import { FastifyReply, FastifyRequest, FastifySchema } from 'fastify'
import { Schema } from 'swagger-schema-official'

export {
  InferRequestSchema,
  FixedSchema,
  TypedHandlerCallback,
  SchemaToProperties,
  ExtractFromSchema,
  CastSchemaValue,
}

// main meatgrinder. Should be imported in controller files
// and have typeof xxxConfig (this controller's JSON schema) passed in generic
// to extract and map types based on the JSON Schema
type InferRequestSchema<
  Schema extends Readonly<Omit<FastifySchema, 'tags'>> = FastifySchema,
  TSchemaDefinitions extends SchemaDefinitions<
    string,
    FixedSchema
  > = SchemaDefinitions<string, FixedSchema>
> = {
  Body: SchemaToProperties<Schema['body'], TSchemaDefinitions>
  Params: SchemaToProperties<Schema['params'], TSchemaDefinitions>
  Headers: SchemaToProperties<Schema['headers'], TSchemaDefinitions>
  Querystring: SchemaToProperties<Schema['querystring'], TSchemaDefinitions>
  Reply: {
    [StatusCode in keyof Schema['response']]: ExtractFromSchema<
      Schema['response'][StatusCode],
      TSchemaDefinitions
    >
  }
}

// override FastifyReply
// only functions that allow chaining (return FastifyReply again) are overriden
// this ensures you are able to have strong typing of data sent
// regardless where in the chain status() and send() are called
type StrongFastifyReply<
  S extends InferRequestSchema,
  StatusCode extends keyof S['Reply'] = never
> = Omit<
  FastifyReply,
  'status' | 'send' | 'header' | 'headers' | 'redirect' | 'type' | 'seralizer'
> & {
  status<K extends keyof S['Reply']>(statusCode: K): StrongFastifyReply<S, K>
  send: S['Reply'][StatusCode] extends null
    ? () => StrongFastifyReply<S, StatusCode>
    : (data: S['Reply'][StatusCode]) => StrongFastifyReply<S, StatusCode>
  header(key: string, value: unknown): StrongFastifyReply<S, StatusCode>
  headers(values: Record<string, unknown>): StrongFastifyReply<S, StatusCode>
  redirect<K extends keyof S['Reply']>(
    statusCode: K,
    url: string
  ): StrongFastifyReply<S, K>
  redirect(url: string): StrongFastifyReply<S, StatusCode>
  type(contentType: string): StrongFastifyReply<S, StatusCode>
  serializer(
    fn: (payload: unknown) => string
  ): StrongFastifyReply<S, StatusCode>
}

type SchemaToProperties<
  Schema,
  TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>
> = Schema extends Readonly<{ type: 'object' }>
  ? Required<ExtractFromSchema<Schema, TSchemaDefinitions>>
  : // eslint-disable-next-line @typescript-eslint/ban-types
    {}

type RequiredKeys<S extends FixedSchema> =
  S['required'] extends readonly (infer Required)[]
    ? Required
    : S['required'] extends (infer Required)[]
    ? Required
    : never

// conditional chain that extracts TypeScript base type from JSON Schema type property
type ExtractFromSchema<
  S extends FixedSchema,
  TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>
> = S extends CastSchemaValue<unknown, infer Value>
  ? Value
  : S['type'] extends 'null'
  ? null
  : S['type'] extends 'string'
  ? ExtractFromString<S>
  : S['type'] extends 'number' | 'integer'
  ? ExtractFromNumber<S>
  : S['type'] extends 'boolean'
  ? boolean
  : S['type'] extends 'array'
  ? ExtractFromArray<S, TSchemaDefinitions>
  : S['$ref'] extends `#/components/schemas/${infer SchemaName}`
  ? ExtractFromRef<SchemaName, TSchemaDefinitions>
  : S extends { oneOf: infer OneOfSchema }
  ? ExtractFromOneOf<OneOfSchema, TSchemaDefinitions>
  : S extends { allOf: infer AllOfSchema }
  ? ExtractFromAllOf<AllOfSchema, TSchemaDefinitions>
  : S['type'] extends 'object'
  ? ExtractFromObject<S, TSchemaDefinitions>
  : never

/** Equivalent of Exclude<unknown, undefined>, that actually works */
type Defined = {} | null

type ExtractFromObject<
  S extends FixedSchema,
  TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>
> = {
  [Prop in Exclude<RequiredKeys<S>, keyof S['properties']> & string]: Defined
} & {
  [Prop in Extract<keyof S['properties'], RequiredKeys<S>>]:
    | ExtractFromSchema<S['properties'][Prop], TSchemaDefinitions>
    | ExtractFromNullable<S['properties'][Prop]>
} & {
  [Prop in Exclude<keyof S['properties'], RequiredKeys<S>>]?:
    | ExtractFromSchema<S['properties'][Prop], TSchemaDefinitions>
    | ExtractFromNullable<S['properties'][Prop]>
}

type ExtractFromString<S extends FixedSchema> =
  S['enum'] extends readonly (infer R)[] ? R : string

type ExtractFromNumber<S extends FixedSchema> =
  S['enum'] extends readonly (infer R)[] ? R : number

type ExtractFromNullable<S extends FixedSchema> = S['nullable'] extends true
  ? null
  : never

type ExtractFromRef<
  RefName extends string,
  TSchemaDefinitions extends SchemaDefinitions<RefName, FixedSchema>
> = ExtractFromSchema<TSchemaDefinitions[RefName], TSchemaDefinitions>

type ExtractFromArray<
  S extends FixedSchema,
  TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>
> = S['items'] extends (infer I)[]
  ? ExtractFromSchema<I, TSchemaDefinitions>[]
  : S['items'] extends FixedSchema
  ? ExtractFromSchema<Required<S['items']>, TSchemaDefinitions>[]
  : never

type ExtractFromOneOf<
  OneOfSchema,
  TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>
> = OneOfSchema extends readonly (infer O)[]
  ? ExtractFromSchema<O, TSchemaDefinitions>
  : never

type ExtractFromAllOf<
  AllOfSchema,
  TSchemaDefinitions extends SchemaDefinitions<string, FixedSchema>
> = AllOfSchema extends readonly [infer Head]
  ? ExtractFromSchema<Head, TSchemaDefinitions>
  : AllOfSchema extends readonly [infer Head, ...infer Rest]
  ? ExtractFromSchema<Head, TSchemaDefinitions> &
      ExtractFromAllOf<Rest, TSchemaDefinitions>
  : never

// because you need to make const assertions on the JSON Schema objects
// and base Schema type does not allow readonly fields
type OmittedSchema = Omit<
  Schema,
  | 'enum'
  | 'properties'
  | 'items'
  | 'required'
  | '$ref'
  | 'type'
  | 'oneOf'
  | 'allOf'
>

// override them and use the overriden FixedSchema everywhere in the typings
type FixedSchema = Readonly<
  OmittedSchema & {
    type?: string
    enum?: readonly string[] | readonly number[]
    properties?: Readonly<{
      [key: string]: FixedSchema
    }>
    items?: FixedSchema | FixedSchema[]
    required?: readonly string[]
    $ref?: SchemaDefinitionReference
    nullable?: boolean
    oneOf?: readonly FixedSchema[]
    allOf?: readonly FixedSchema[]
  }
>

// $ref typing
export type SchemaDefinitions<
  K extends string,
  TSchema extends FixedSchema
> = Record<K, TSchema>

// util type that allows distinguishing referenced schemas
// from inline schema definitions
type SchemaDefinitionReference<Key extends string = string> =
  `#/components/schemas/${Key}`

type TypedHandlerCallback<T extends InferRequestSchema> = (
  req: FastifyRequest<T>,
  res: StrongFastifyReply<T>
) => Promise<void>

/**
 * Allows overriding the ExtractFromSchema logic to force a particular
 * value where it's impossible to infer
 */
type CastSchemaValue<Schema, Value> = Schema & { $Value: Value }
