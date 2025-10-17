import { EntityManager } from 'typeorm'
import { User } from '../../../database/entity/User'
import { isMysqlUniqueViolationErrorFor } from '../../../database/queryError'
import { decryption } from '../../../utility/decryption/decryption'
import { hashPassword } from '../password'

export {
  createSocialUser,
  EmailTakenError,
  PhoneNumberTakenError,
  isEmailUniqueViolationError,
  isPhoneNumberUniqueViolationError,
}
type Timezone = {
  zoneName?: string
  gmtOffset?: number
  gmtOffsetName?: string
  abbreviation?: string
  tzName?: string
}

type Country = {
  name?: string
  isoCode?: string
  flag?: string
  phoneCode?: string
  currency?: string
  latitude?: string
  longitude?: string
  timezones?: Timezone[]
}

type City = {
  name?: string
  countryCode?: string
  stateCode?: string
  latitude?: string
  longitude?: string
}

type SocialUserRequest = {
  firstName: string
  lastName: string
  email: string
  userType: string
  phoneNumber: string
  providerId: string
  providerType: string
  country: Country
  city: City
}

function isEmailUniqueViolationError(error: unknown) {
  return isMysqlUniqueViolationErrorFor(error, 'user', 'email')
}

function isPhoneNumberUniqueViolationError(error: unknown) {
  return isMysqlUniqueViolationErrorFor(error, 'user', 'phone_number')
}

function createSocialUser({ entityManager }: { entityManager: EntityManager }) {
  return async (userFields: SocialUserRequest) => {
    const { providerId: encryptedProviderId, ...payload } = userFields

    const actualProviderId = decryption(encryptedProviderId)
    const hasedProviderId = await hashPassword(JSON.parse(actualProviderId))

    try {
      const user: User = await entityManager.save(User, {
        ...payload,
        providerId: actualProviderId,
        password: hasedProviderId,
      })
      return user
    } catch (error) {
      if (isEmailUniqueViolationError(error)) {
        throw new EmailTakenError(
          `Email ${payload.email} is already registered`
        )
      }

      if (isPhoneNumberUniqueViolationError(error)) {
        throw new PhoneNumberTakenError(
          `Phone number ${payload.phoneNumber} is already registered`
        )
      }

      throw error
    }
  }
}

class EmailTakenError extends Error {
  readonly email: string
  constructor(email: string) {
    super(`Email "${email}" is already registered`)
    this.email = email
  }
}

class PhoneNumberTakenError extends Error {
  readonly phoneNumber: string
  constructor(phoneNumber: string) {
    super(`Phone number "${phoneNumber}" is already registerd`)
    this.phoneNumber = phoneNumber
  }
}
