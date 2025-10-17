import { EntityManager } from 'typeorm'
import { City, Country } from '../auth/register/register'
import { Job, STATE } from '../../database/entity/Job'

export type CreateJobArgs = {
  title?: string
  state?: STATE
  address?: string
  country?: Country
  city?: City
  startTimePreference?: string
  jobsToBeDone?: string
  otherJobsToBeDone?: string
  specifyDetails?: string[]
  comments?: string
  documents?: string[]
  newConstruction?: string
  roofPainting?: string
  otherSpecifyDetails?: string
  roomsAffected?: string
  units?: string
  otherUnitsDetails?: string
  areaSize?: string
  areaLocation?: string
  estimatedItems?: string
  pinned?: boolean
  description?: string
}

export function createJob({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    payload,
  }: {
    userId: number
    payload: CreateJobArgs
  }) => {
    const { pinned, ...otherFields } = payload
    const job = await entityManager.save(Job, {
      authorId: userId,
      ...otherFields,
      pinnedAt: pinned ? new Date() : null,
    })
    return job
  }
}
