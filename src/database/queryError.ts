import { EntityManager, QueryFailedError } from 'typeorm'

export { isMysqlQueryError, isMysqlUniqueViolationErrorFor }
export type { MysqlQueryError }

// Define the MysqlQueryError interface extending the base error
interface MysqlQueryError extends QueryFailedError {
  code: string
  errno: number
  sqlState: string
  sqlMessage: string
}

// Type guard function for MySQL errors
function isMysqlQueryError(err: unknown): err is MysqlQueryError {
  return (
    err instanceof QueryFailedError &&
    'code' in err &&
    'errno' in err &&
    'sqlState' in err &&
    'sqlMessage' in err
  )
}

// MySQL error codes
enum MYSQL_ERROR_CODE {
  UNIQUE_VIOLATION = 'ER_DUP_ENTRY',
}

function isMysqlUniqueViolationErrorFor(
  err: unknown,
  table: string,
  ...columns: string[]
): boolean {
  const index = columns.includes('email')
    ? 'IDX_e12875dfb3b1d92d7d7c5377e2'
    : 'IDX_01eea41349b6c9275aec646eee'
  return (
    isMysqlQueryError(err) &&
    err.code === MYSQL_ERROR_CODE.UNIQUE_VIOLATION &&
    err.sqlMessage.includes(`for key '${table}.${index}'`)
  )
}
