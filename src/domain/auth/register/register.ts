import { EntityManager } from 'typeorm'
import { User } from '../../../database/entity/User'
import { decryption } from '../../../utility/decryption/decryption'
import { hashPassword } from '../password'
import {
  EmailTakenError,
  isEmailUniqueViolationError,
  isPhoneNumberUniqueViolationError,
  PhoneNumberTakenError,
} from './socialRegister'
import { UserSettings } from '../../../database/entity/UserSettings'

export { createUser, Country, City }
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

type UserRequest = {
  firstName: string
  lastName: string
  email: string
  userType: string
  phoneNumber: string
  country: Country
  city: City
  password: string
  invitedByUserId?: number
}

function createUser({ entityManager }: { entityManager: EntityManager }) {
  return async (userFields: UserRequest) => {
    const { password: encryptedPassword, ...payload } = userFields

    const actualPassword = decryption(encryptedPassword)
    const password = await hashPassword(JSON.parse(actualPassword))

    try {
      const user: User = await entityManager.save(User, {
        ...payload,
        password,
      })
      await entityManager.save(UserSettings, {
        userId: user.id,
        language: "English",
        notificationPreferences: "whatsapp,email,sms",
        isGlobalLocation: false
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
