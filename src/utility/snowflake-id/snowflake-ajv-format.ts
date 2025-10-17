import type Ajv from 'ajv'

import { validateSnowflakeId } from './snowflake-id'

export { addSnowflakeFormat }

function addSnowflakeFormat(ajv: Ajv) {
  ajv.addFormat('snowflake', {
    type: 'string',
    validate: (id: string) => validateSnowflakeId(id),
    compare: (id: string, other: string) =>
      id > other ? 1 : id < other ? -1 : 0,
  })
}
