// resources/SearchTalentResource.ts
import { User } from '../../database/entity/User'
import { buildContentUrl } from './urls'

export interface SearchTalentResource {
  type: 'talent'
  id: number
  firstName: string
  lastName: string | null
  email: string
  userType: string
  phoneNumber: string
  description: string | null
  avatar: string
  category: string | null
  slogan: string | null
  introVideo: string | null
  isVerified: boolean
  status: number
  country: object | null
  city: object | null
  // For temporary contractors
  isTemporary?: boolean
  tempContractorId?: number
}

export function buildSearchTalentResource(user: User, masked: boolean = true): SearchTalentResource {
  // Extract category from different user types
  const category = user.contractorAdditionalInfo?.category || 
                  user.specialistAdditionalInfo?.category || 
                  user.otherCategory || 
                  null;

  return {
    type: 'talent',
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: masked ? maskEmail(user.email) : user.email,
    userType: user.userType,
    phoneNumber: masked ? maskPhoneNumber(user.phoneNumber) : user.phoneNumber,
    description: user.description,
    avatar: user.avatar
      ? buildContentUrl({ key: user.avatar })
      : `https://useruploads-development.buildeezy.com/default.png`,
    category,
    slogan: user.profileDesign?.contentSlogan || null,
    introVideo: user.profileDesign?.contentIntroVideo || null,
    isVerified: user.isVerified,
    status: user.status,
    country: user.country,
    city: user.city,
  }
}

export function buildTempContractorResource(contractor: any): SearchTalentResource {
  return {
    type: 'talent',
    id: contractor.id,
    firstName: contractor.firstName,
    lastName: contractor.lastName,
    email: contractor.email,
    userType: 'contractor',
    phoneNumber: '',
    description: null,
    avatar: `https://useruploads-development.buildeezy.com/default.png`,
    category: null,
    slogan: null,
    introVideo: null,
    isVerified: false,
    status: 0,
    country: null,
    city: null,
    isTemporary: true,
    tempContractorId: contractor.id,
  }
}

// Helper functions for masking sensitive data
function maskEmail(email: string): string {
  if (!email) return '';
  const [username, domain] = email.split('@');
  if (username.length <= 3) return email;
  
  const maskedUsername = username.charAt(0) + 
                        '*'.repeat(username.length - 2) + 
                        username.charAt(username.length - 1);
  return `${maskedUsername}@${domain}`;
}

function maskPhoneNumber(phoneNumber: string): string {
  if (!phoneNumber) return '';
  if (phoneNumber.length <= 4) return phoneNumber;
  
  const lastFour = phoneNumber.slice(-4);
  const masked = '*'.repeat(phoneNumber.length - 4) + lastFour;
  return masked;
}