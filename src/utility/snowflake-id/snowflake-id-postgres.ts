// snowflake-id.ts
export const DEFAULT_EPOCH = new Date('1970-01-01T00:00:00Z').getTime() // Replace with your epoch
export const MAX_MACHINE_ID = 1023 // Adjust as needed
export const MAX_SEQUENCE_NUMBER = 4095 // Adjust as needed
export const MAX_TIMESTAMP = 69 * 365 * 24 * 60 * 60 * 1000 // 69 years in milliseconds

interface CreateSnowflakeIdOptions {
  machineId: number | 'random'
  epoch: Date
}

export function createNextSnowflakeIdQueries({
  machineId = 0,
  epoch = new Date(DEFAULT_EPOCH),
}: CreateSnowflakeIdOptions) {
  if (epoch > new Date()) {
    throw new Error('Epoch must be a past date')
  }

  if (
    typeof machineId === 'number' &&
    (machineId < 0 || machineId > MAX_MACHINE_ID)
  ) {
    throw new Error(`Machine ID must be between 0 and ${MAX_MACHINE_ID}`)
  }

  const maxCreatedAt = new Date(epoch.getTime() + MAX_TIMESTAMP)
  const nextMachineIdExpression =
    machineId === 'random'
      ? `LEAST(FLOOR(RAND() * (${MAX_MACHINE_ID + 1})), ${MAX_MACHINE_ID})`
      : `'${machineId}'`

  return {
    createQuery: `
      CREATE SEQUENCE snowflake_id_number_seq MINVALUE 0 MAXVALUE ${MAX_SEQUENCE_NUMBER} CYCLE;

      CREATE FUNCTION next_snowflake_id(IN created_at TIMESTAMP WITH TIME ZONE DEFAULT now()) RETURNS BIGINT AS $$
      DECLARE
        epoch_ts TIMESTAMP WITH TIME ZONE := '${epoch.toISOString()}';
        epoch_ms BIGINT := ${epoch.getTime()};
        max_created_at TIMESTAMP WITH TIME ZONE := '${maxCreatedAt.toISOString()}';
        created_at_ms BIGINT;
        machine_id BIGINT;
        sequence_number BIGINT;
      BEGIN
        IF created_at < epoch_ts OR created_at > max_created_at THEN
          RAISE EXCEPTION 'created_at has to be a timestamp between % and %, got: %', epoch_ts, max_created_at, created_at;
        END IF;

        created_at_ms := FLOOR(EXTRACT(EPOCH FROM created_at) * 1000);
        machine_id := ${nextMachineIdExpression};
        sequence_number := nextval('snowflake_id_number_seq');

        RETURN ((created_at_ms - epoch_ms) << 22) | (machine_id << 12) | sequence_number;
      END;
      $$ LANGUAGE PLPGSQL;
    `,
    dropQuery: `
      DROP FUNCTION next_snowflake_id(IN created_at TIMESTAMP WITH TIME ZONE);
      DROP SEQUENCE snowflake_id_number_seq;
    `,
  }
}
