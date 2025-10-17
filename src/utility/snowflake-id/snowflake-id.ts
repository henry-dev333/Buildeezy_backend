import { randomInt } from 'crypto'

export {
  randomMachineId,
  randomSnowflakeId,
  createSnowflakeIdGenerator,
  parseSnowflakeId,
  validateSnowflakeId,
  MAX_MACHINE_ID,
  MAX_SEQUENCE_NUMBER,
  MAX_TIMESTAMP,
  MAX_SNOWFLAKE_ID,
  DEFAULT_EPOCH,
}

const MAX_TIMESTAMP = 2 ** 41 - 1
const MAX_MACHINE_ID = 2 ** 10 - 1
const MAX_SEQUENCE_NUMBER = 2 ** 12 - 1
const MAX_SNOWFLAKE_ID = (2n ** 63n - 1n).toString()

const DEFAULT_EPOCH = new Date('2020-01-01T00:00:00.000Z')

function createSnowflakeIdGenerator({
  machineId = 0,
  epoch = DEFAULT_EPOCH,
}: {
  machineId?: number | 'random'
  epoch?: Date
} = {}) {
  if (epoch > new Date()) {
    throw new Error('epoch has to be a past date')
  }

  if (
    typeof machineId === 'number' &&
    (machineId < 0 || machineId > MAX_MACHINE_ID)
  ) {
    throw new Error(`machineId has to be a 10-bit positive integer`)
  }

  const epochMs = BigInt(epoch.getTime())
  const maxCreatedAt = new Date(epoch.getTime() + MAX_TIMESTAMP)
  const nextMachineId =
    machineId === 'random' ? randomMachineId : () => machineId
  const nextSequenceNumber = createSequence({
    length: MAX_SEQUENCE_NUMBER + 1,
  })

  return (createdAt = new Date()) => {
    if (createdAt < epoch || createdAt > maxCreatedAt) {
      throw new Error(
        `createdAt has to be a date between ${epoch.toISOString()} and ${maxCreatedAt.toISOString()}, got: ${createdAt.toISOString()}`
      )
    }

    const createdAtMs = BigInt(createdAt.getTime())
    const machineId = BigInt(nextMachineId())
    const sequenceNumber = BigInt(nextSequenceNumber())

    const id =
      ((createdAtMs - epochMs) << 22n) | (machineId << 12n) | sequenceNumber

    return id.toString()
  }
}

function createSequence({
  length,
  start = 0,
}: {
  length: number
  start?: number
}) {
  let next = start

  return () => {
    const current = next
    next = (next + 1) % length
    return current
  }
}

function validateSnowflakeId(id: string) {
  const paddedId = id.padStart(19, '0')

  return /^[0-9]{19}$/.test(paddedId) && paddedId <= MAX_SNOWFLAKE_ID
}

function parseSnowflakeId(
  id: string,
  { epoch = DEFAULT_EPOCH }: { epoch?: Date } = {}
) {
  if (!validateSnowflakeId(id)) {
    throw new Error('Invalid id')
  }

  const idInt = BigInt(id)

  const timestamp = Number(idInt >> 22n)
  const machineId = Number((idInt >> 12n) & 0x3ffn)
  const sequenceNumber = Number(idInt & 0xfffn)

  const createdAt = new Date(epoch.getTime() + timestamp)

  return { createdAt, machineId, sequenceNumber }
}

function randomMachineId() {
  return randomInt(0, MAX_MACHINE_ID + 1)
}

const randomSnowflakeId = createSnowflakeIdGenerator({ machineId: 'random' })
