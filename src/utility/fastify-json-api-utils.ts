export { type, object }

function type<T extends string>(type: T) {
  return { type: 'string', enum: [type] } as const
}

function object<
  Properties extends Record<string, unknown>,
  Required extends readonly (keyof Properties)[] = readonly []
>({
  properties,
  required,
  description,
}: {
  properties: Properties
  required?: Required
  description?: string
}) {
  return {
    ...(description && { description }),
    type: 'object',
    properties,
    required: (required ?? []) as Required,
    additionalProperties: false,
  } as const
}
