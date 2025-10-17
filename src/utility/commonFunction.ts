export function parseFilterQuery(query: string | undefined): string[] {
  if (!query) return []

  const filter = Array.from(
    new Set(
      query
        .split(',')
        .map((path) => path.trim())
        .filter((path) => path !== '')
    )
  )

  return filter
}

type ZipItem<T extends unknown[][]> = {
  [K in keyof T]: T[K] extends (infer U)[] ? U : never
}

type Zip<T extends unknown[][]> = ZipItem<T>[]

export function zip<T extends unknown[][]>(...arrays: T): Zip<T> {
  const lengths = arrays.map((array) => array.length)
  const minLength = Math.min(...lengths)

  if (arrays.length > 0 && lengths.some((length) => length !== minLength)) {
    throw new Error(
      'Zipped arrays must have the same length, ' +
        `got lengths: ${lengths.join(', ')}`
    )
  }

  const zipped: Zip<T> = []

  for (let index = 0; index < minLength; ++index) {
    zipped.push(arrays.map((array) => array[index]) as ZipItem<T>)
  }

  return zipped
}

export function maskPhoneNumber(phoneNumber) {
  const lastTwoDigits = phoneNumber.slice(-2)
  const maskedPhoneNumber =
    phoneNumber.slice(0, -2).replace(/\d/g, '*') + lastTwoDigits

  return maskedPhoneNumber
}

export function maskEmail(email) {
  const [username, domain] = email.split('@')
  const maskedUsername = username[0] + '*******'
  return `${maskedUsername}@${domain}`
}
