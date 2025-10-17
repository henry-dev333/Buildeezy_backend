import { PortfolioProject } from '../../database/entity/PortfolioProject'
import { User } from '../../database/entity/User'
import { AppSchemaValue } from '../../openapi'
import { maskEmail, maskPhoneNumber } from '../../utility/commonFunction'
import { jsonApi } from '../../utility/fastify-json-api-schema'
import { buildPastClinetsResource } from './pastClients'
import { buildContentUrl } from './urls'

export {
  buildUserResource,
  authenticatedUserResourceSchema,
  userResourceSchema,
  buildUserWithAdditionalResource,
  UserWithAdditionalSchema,
  buildJobUserResource,
  buildOtherUserWithAdditionalResource,
  buildUserReviews,
  buildUserReview,
}
export type { AuthenticatedUserResource, UserResource }

type UserResource = AppSchemaValue<ReturnType<typeof userResourceSchema>>
type JobUserSchema = AppSchemaValue<ReturnType<typeof jobUserResourceSchema>>
type UserWithAdditionalResource = AppSchemaValue<
  ReturnType<typeof UserWithAdditionalSchema>
>

type AuthenticatedUserResource = AppSchemaValue<
  ReturnType<typeof authenticatedUserResourceSchema>
>

function authenticatedUserResourceSchema() {
  const user = userResourceSchema()

  return jsonApi.object({
    properties: {
      ...user.properties,
      session: jsonApi.object({
        properties: {
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
        },
      } as const),
    },
    required: [...user.required],
  } as const)
}

function userResourceSchema() {
  return jsonApi.object({
    properties: {
      type: jsonApi.type('user'),
      id: { type: 'number' },
      firstName: { type: 'string' },
      lastName: { type: 'string' },
      email: { type: 'string', format: 'email' },
      userType: { type: 'string' },
      phoneNumber: { type: 'string', pattern: '^\\+[1-9]\\d{1,14}$' },
      providerId: { type: 'string' },
      providerType: { type: 'string' },
      description: { type: 'string' },
      category: { type: 'string', nullable: true },
      avatar: { type: 'string' },
      status: { type: 'number' },
      isVerified: { type: 'boolean' },
      country: {
        type: 'object',
        nullable: true,
        properties: {
          name: { type: 'string' },
          isoCode: { type: 'string' },
          flag: { type: 'string' },
          phoneCode: { type: 'string' },
          currency: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
          timezones: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                zoneName: { type: 'string' },
                gmtOffset: { type: 'integer' },
                gmtOffsetName: { type: 'string' },
                abbreviation: { type: 'string' },
                tzName: { type: 'string' },
              },
            },
          },
        },
      },
      city: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          countryCode: { type: 'string' },
          stateCode: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
        },
      },
      stripeAccountId: { type: 'string' },
      stripeAccountActive: { type: 'boolean' },
      profileCompletionPercentage: { type: 'number', nullable: true },
      pastClients: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            name: { type: 'string', nullable: true },
            email: { type: 'string', nullable: true },
            phoneNumber: { type: 'string', nullable: true },
            document: {
              type: 'array',
              items: { type: 'string' },
              nullable: true,
            },
            title: { type: 'string', nullable: true },
            description: { type: 'string', nullable: true },
            startDate: { type: 'string', nullable: true },
            endDate: { type: 'string', nullable: true },
            rating: {
              type: 'object',
              nullable: true,
              properties: {
                id: { type: 'number' },
                jobCompletionRating: { type: 'number' },
                jobTimelinessRating: { type: 'number' },
                serviceFeedbackPositive: { type: 'number' },
                serviceFeedbackNegative: { type: 'number' },
                likes: { type: 'string' },
                dislikes: { type: 'string' },
              },
            },
            review: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      }, 
    },
  } as const)
}

function jobUserResourceSchema() {
  return jsonApi.object({
    properties: {
      type: jsonApi.type('user'),
      id: { type: 'number' },
      firstName: { type: 'string' },
      lastName: { type: 'string' },
      phoneNumber: { type: 'string' },
      userType: { type: 'string' },
      email: { type: 'string' },
      avatar: { type: 'string' },
      isVerified: { type: 'boolean' },
      country: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          isoCode: { type: 'string' },
          flag: { type: 'string' },
          phoneCode: { type: 'string' },
          currency: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
          timezones: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                zoneName: { type: 'string' },
                gmtOffset: { type: 'integer' },
                gmtOffsetName: { type: 'string' },
                abbreviation: { type: 'string' },
                tzName: { type: 'string' },
              },
            },
          },
        },
      },
      city: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          countryCode: { type: 'string' },
          stateCode: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
        },
      },
    },
  } as const)
}

function buildJobUserResource(user: User, masked: boolean): UserResource {
  return {
    type: 'user',
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    isVerified: user.isVerified,
    email: masked ? maskEmail(user.email) : user.email,
    userType: user.userType,
    phoneNumber: masked ? maskPhoneNumber(user.phoneNumber) : user.phoneNumber,
    city: user.city,
    country: user.country,
    category: buildCategory({ userType: user.userType, user }),
    avatar: user.avatar
      ? buildContentUrl({ key: user.avatar })
      : `https://useruploads-development.buildeezy.com/default.png`,
  }
}

function UserWithAdditionalSchema() {
  return jsonApi.object({
    properties: {
      type: jsonApi.type('user'),
      id: { type: 'number' },
      firstName: { type: 'string' },
      lastName: { type: 'string' },
      email: { type: 'string', format: 'email' },
      userType: { type: 'string' },
      phoneNumber: { type: 'string', pattern: '^\\+[1-9]\\d{1,14}$' },
      providerId: { type: 'string' },
      providerType: { type: 'string' },
      description: { type: 'string' },
      avatar: { type: 'string' },
      verificationDoc: { type: 'string' },
      residenceDoc: { type: 'string' },
      country: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          isoCode: { type: 'string' },
          flag: { type: 'string' },
          phoneCode: { type: 'string' },
          currency: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
          timezones: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                zoneName: { type: 'string' },
                gmtOffset: { type: 'integer' },
                gmtOffsetName: { type: 'string' },
                abbreviation: { type: 'string' },
                tzName: { type: 'string' },
              },
            },
          },
        },
      },
      city: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          countryCode: { type: 'string' },
          stateCode: { type: 'string' },
          latitude: { type: 'string' },
          longitude: { type: 'string' },
        },
      },
      pastClients: { type: 'array', items: { type: 'object' } },
      portfolio: { 
        type: 'object', 
        items: { 
          properties: {
            projects: { type: 'array' },
          }
        } 
      },
      clientAdditionalInfo: {
        type: 'object',
        properties: {
          verificationType: { type: 'string' },
          verificationDoc: { type: 'string' },
          residenceDoc: { type: 'string' },
        },
      },
      contractorAdditionalInfo: {
        type: 'object',
        properties: {
          userId: { type: 'number' },
          category: { type: 'string' },
          experienceLevel: { type: 'string' },
          verificationType: { type: 'string' },
          verificationDoc: { type: 'string' },
          contactType: { type: 'array', items: { type: 'string' } },
          preferContactedTime: { type: 'array', items: { type: 'string' } },
          currency: { type: 'array', items: { type: 'string' } },
          pastClients: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                phoneNumber: { type: 'string' },
              },
            },
          },
        },
      },
      specialistAdditionalInfo: {
        type: 'object',
        properties: {
          userId: { type: 'number' },
          category: { type: 'string' },
          experienceLevel: { type: 'string' },
          verificationType: { type: 'string' },
          verificationDoc: { type: 'string' },
          contactType: { type: 'array', items: { type: 'string' }  },
          preferContactedTime: { type: 'array', items: { type: 'string' }  },
          currency: { type: 'array', items: { type: 'string' } },
        },
      },
      vendorAdditionalInfo: {
        type: 'object',
        properties: {
          userId: { type: 'number' },
          sellingProductType: { type: 'array', items: { type: 'string' } },
          isDeliver: { type: 'string' },
          verificationType: { type: 'string' },
          verificationDoc: { type: 'string' },
          companyDetails: {
            type: 'object',
            additionalProperties: true,
          },
          contactType: { type: 'array', items: { type: 'string' } },
          openingHours: {
            type: 'object',
            additionalProperties: true,
          },
          currency: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  } as const)
}

function buildUserResource(user: User, masked?: boolean): UserResource {
  return {
    type: 'user',
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: masked ? maskEmail(user.email) : user.email,
    userType: user.userType,
    phoneNumber: masked ? maskPhoneNumber(user.phoneNumber) : user.phoneNumber,
    providerId: user.providerId,
    providerType: user.providerType,
    country: user.country,
    city: user.city,
    isVerified: user.isVerified,
    description: user.description,
    status: user.status,
    category: buildCategory({ userType: user.userType, user }),
    avatar: user.avatar
      ? buildContentUrl({ key: user.avatar })
      : `https://useruploads-development.buildeezy.com/default.png`,
    stripeAccountId: user.stripeAccountId,
    stripeAccountActive: user.stripeAccountActive,
    profileCompletionPercentage: user.profileCompletionPercentage,
    pastClients: buildPastClinetsResource(user.pastClients)
  }
}

function buildOtherUserResource(user: User): UserResource {
  return {
    type: 'user',
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    isVerified: user.isVerified,
    email: user.email ? maskEmail(user.email) : null,
    userType: user.userType,
    phoneNumber: user.phoneNumber ? maskPhoneNumber(user.phoneNumber) : null,
    providerId: user.providerId,
    providerType: user.providerType,
    country: user.country,
    city: user.city,
    description: user.description,
    status: user.status,
    category: buildCategory({ userType: user.userType, user }),
    avatar: user.avatar
      ? buildContentUrl({ key: user.avatar })
      : `https://useruploads-development.buildeezy.com/default.png`,
    stripeAccountId: user.stripeAccountId,
    stripeAccountActive: user.stripeAccountActive,
    profileCompletionPercentage: user.profileCompletionPercentage
  }
}

function buildCategory({ userType, user }: { userType: string; user: User }) {
  switch (userType) {
    case 'contractor':
      return user.contractorAdditionalInfo &&
        user.contractorAdditionalInfo?.category
        ? user.contractorAdditionalInfo.category
        : null
    case 'vendor':
      return user.vendorAdditionalInfo && user.vendorAdditionalInfo?.category
        ? user.vendorAdditionalInfo.category
        : null
    case 'client':
      return userType
    case 'specialist':
      return user.specialistAdditionalInfo &&
        user.specialistAdditionalInfo?.category
        ? user.specialistAdditionalInfo.category
        : null
    default:
      return null
  }
}

function buildUserWithAdditionalResource(
  user: User
): UserWithAdditionalResource {
  const commonDetails = buildUserResource(user)

  if (user.contractorAdditionalInfo) {
    const {
      createdAt,
      updatedAt,
      userId,
      user: contractorUser,
      verificationDoc: contractorVeficationDoc,
      ...contractorPayload
    } = user.contractorAdditionalInfo
    return {
      ...commonDetails,
      ...contractorPayload,
      verificationDoc: contractorVeficationDoc
        ? buildContentUrl({ key: contractorVeficationDoc })
        : null,
      pastClients:
        user.pastClients && user.pastClients.length
          ? buildPastClinetsResource(user.pastClients)
          : null,
    }
  } else if (user.vendorAdditionalInfo) {
    const {
      createdAt,
      updatedAt,
      userId,
      user: vendorUser,
      verificationDoc: vendorVeficationDoc,
      ...vendorPayload
    } = user.vendorAdditionalInfo
    return {
      ...commonDetails,
      ...vendorPayload,
      verificationDoc: vendorVeficationDoc
        ? buildContentUrl({ key: vendorVeficationDoc })
        : null,
    }
  } else if (user.clientAdditionalInfo) {
    const {
      createdAt,
      updatedAt,
      userId,
      verificationDoc: clientVeficationDoc,
      residenceDoc,
      user: clientUser,
      ...clientPayload
    } = user.clientAdditionalInfo
    return {
      ...commonDetails,
      ...clientPayload,
      verificationDoc: clientVeficationDoc
        ? buildContentUrl({ key: clientVeficationDoc })
        : null,
      residenceDoc: residenceDoc
        ? buildContentUrl({ key: residenceDoc })
        : null,
    }
  } else if (user.specialistAdditionalInfo) {
    const {
      createdAt,
      updatedAt,
      userId,
      verificationDoc: specialistVeficationDoc,
      user: specialistUser,
      ...specialistPayload
    } = user.specialistAdditionalInfo
    return {
      ...commonDetails,
      ...specialistPayload,
      verificationDoc: specialistVeficationDoc
        ? buildContentUrl({ key: specialistVeficationDoc })
        : null,
      pastClients:
        user.pastClients && user.pastClients.length
          ? buildPastClinetsResource(user.pastClients)
          : null,
    }
  } else {
    return {
      ...commonDetails,
    }
  }
}

function buildOtherUserWithAdditionalResource(
  user: User,
  query: Record<string, any>
): UserWithAdditionalResource {
  const commonDetails = buildOtherUserResource(user);

  let additionalInfoDetails = {};
  let profileDesignDetails = {};
  let pastClients = null;
  let portfolio = null;

  if (query.unhideInfo === "true") {
    commonDetails.email = user.email ? user.email : null;
    commonDetails.phoneNumber = user.phoneNumber ? user.phoneNumber : null;
  }

  if (query.additionalinfo === "true") {
    if (user.contractorAdditionalInfo) {
      const {
        createdAt,
        updatedAt,
        userId,
        user: contractorUser,
        professionalAffiliations,
        ...contractorPayload
      } = user.contractorAdditionalInfo;

      additionalInfoDetails = {
        contractorAdditionalInfo: {
          ...contractorPayload,
          professionalAffiliations:
            professionalAffiliations?.map((affiliation) => ({
              id: affiliation.id,
              title: affiliation.title,
              memberSince: affiliation.memberSince,
              licenceNumber: affiliation.licenceNumber,
              description: affiliation.description,
            })) ?? null,
        },
      };
    } else if (user.vendorAdditionalInfo) {
      const {
        createdAt,
        updatedAt,
        userId,
        user: vendorUser,
        ...vendorPayload
      } = user.vendorAdditionalInfo;

      additionalInfoDetails = {
        vendorAdditionalInfo: {
          ...vendorPayload,
        },
      };
    } else if (user.clientAdditionalInfo) {
      const {
        createdAt,
        updatedAt,
        userId,
        user: clientUser,
        ...clientPayload
      } = user.clientAdditionalInfo;

      additionalInfoDetails = {
        clientAdditionalInfo: {
          ...clientPayload,
        },
      };
    } else if (user.specialistAdditionalInfo) {
      const {
        createdAt,
        updatedAt,
        userId,
        user: specialistUser,
        professionalAffiliations,
        ...specialistPayload
      } = user.specialistAdditionalInfo;

      additionalInfoDetails = {
        specialistAdditionalInfo: {
          ...specialistPayload,
          professionalAffiliations:
            professionalAffiliations?.map((affiliation) => ({
              id: affiliation.id,
              title: affiliation.title,
              memberSince: affiliation.memberSince,
              licenceNumber: affiliation.licenceNumber,
              description: affiliation.description,
              createdAt: affiliation.createdAt,
              updatedAt: affiliation.updatedAt,
            })) ?? null,
        },
      };
    }
  }

  if (query.profiledesign === "true") {
    const {
      layoutBanner = null,
      layoutTheme = null,
      layoutFont = null,
      contentSlogan = null,
      contentIntroVideo = null,
      engagementHighlightReview = null,
      engagementCTA = null,
      interactiveApproach = null,
    } = user.profileDesign || {};

    profileDesignDetails = {
      profileDesign: {
        layout: {
          banner: layoutBanner,
          theme: layoutTheme,
          font: layoutFont,
        },
        content: {
          slogan: contentSlogan,
          introVideo: contentIntroVideo,
          skills: user.profileSkills ? user.profileSkills.map(ps => ps.skill.label) : null,
          certifications: user.profileCertifications ?? null,
          awards: user.profileAwards ?? null,
        },
        engagement: {
          highlightReview: engagementHighlightReview,
          callToAction: engagementCTA,
        },
        interactive: {
          approach: interactiveApproach,
          faq: user.profileFaqs ?? null,
        },
      },
    };
  }

  if (query.portfolio === "true") {
    const simplifiedProjects = user.portfolioProjects.map((project) => ({
      ...project,
      thumbnail: project.thumbnail?.url || null,
    }));
    portfolio = {
      projects: user.portfolioProjects ? simplifiedProjects : null,
    };
  }

  if (query.pastclients === "true") {
    pastClients = user.pastClients || [];
  }

  const result = {
    ...commonDetails,
    ...additionalInfoDetails,
    ...profileDesignDetails,
  } as UserWithAdditionalResource;

  if (portfolio) {
    result.portfolio = portfolio;
  }

  if (pastClients) {
    result.pastClients = pastClients;
  }

  return result;
}


// Replace your buildUserReviews function with this complete version:

// Replace your buildUserReviews function with this complete version:

function buildUserReviews(reviews: any[]): any {
  return reviews.map((review) => ({
    id: review.id,
    country: review.country,
    city: review.city,
    startDate: review.startDate,
    endDate: review.endDate,
    cost: review.cost,
    services: review.services,
    like: review.likes,
    dislike: review.dislikes,
    
    // Add missing fields needed for frontend logic
    reviewType: review.reviewType || 'client_reviewing_contractor',
    authorId: review.authorId,
    targetId: review.targetId,
    clientId: review.clientId,
    contractorId: review.contractorId,
    jobId: review.jobId,
    isPending: review.isPending,
    customJobDetails: review.customJobDetails,
    customServiceDetails: review.customServiceDetails,
    
    // FIXED: Include highlight field
    highlight: review.highlight || false,
    
    ratings: {
      comQuality: review.quality,
      comQualityReason: review.qualityReason,
      timeless: review.timelineMeeetings,
      timelessReason: review.timelineMeeetingsReason,
      valueMoney: review.costing,
      valueMoneyReason: review.costingReason,
      overallExperience: review.experince,
      overallExperienceReason: review.experinceReason
    },
    
    contractor: review.contractor
      ? {
          id: review.contractor.id,
          type: 'user',
          attributes: {
            firstName: review.contractor.attributes?.firstName || review.contractor.firstName || "",
            lastName: review.contractor.attributes?.lastName || review.contractor.lastName || "",
            email: review.contractor.attributes?.email || review.contractor.email || "",
            avatar: review.contractor.attributes?.avatar || review.contractor.avatar || null,
          },
        }
      : null,
      
    // Add client information (who gave the review)
    client: review.client
      ? {
          id: review.client.id,
          type: 'user',
          attributes: {
            firstName: review.client.attributes?.firstName || review.client.firstName || "",
            lastName: review.client.attributes?.lastName || review.client.lastName || "",
            email: review.client.attributes?.email || review.client.email || "",
            avatar: review.client.attributes?.avatar || review.client.avatar || null,
          },
        }
      : null,
      
    job: review.job
      ? {
          id: review.job.id,
          title: review.job.title || null,
          budget: review.job.budget || null,
          comments: review.job.comments || null,
        }
      : null,
      
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  }));
}

// Also update buildUserReview function:
function buildUserReview(review: any): any {
  return {
    id: review.id,
    country: review.country,
    city: review.city,
    startDate: review.startDate,
    endDate: review.endDate,
    cost: review.cost,
    services: review.services,
    like: review.likes,
    dislike: review.dislikes,
    
    // Add missing fields needed for frontend logic
    reviewType: review.reviewType || 'client_reviewing_contractor',
    authorId: review.authorId,
    targetId: review.targetId,
    clientId: review.clientId,
    contractorId: review.contractorId,
    jobId: review.jobId,
    isPending: review.isPending,
    customJobDetails: review.customJobDetails,
    customServiceDetails: review.customServiceDetails,
    
    // FIXED: Include highlight field
    highlight: review.highlight || false,
    
    ratings: {
      comQuality: review.quality,
      comQualityReason: review.qualityReason,
      timeless: review.timelineMeeetings,
      timelessReason: review.timelineMeeetingsReason,
      valueMoney: review.costing,
      valueMoneyReason: review.costingReason,
      overallExperience: review.experince,
      overallExperienceReason: review.experinceReason
    },
    
    contractor: review.contractor
      ? {
          id: review.contractor.id,
          type: 'user',
          attributes: {
            firstName: review.contractor.attributes?.firstName || review.contractor.firstName || "",
            lastName: review.contractor.attributes?.lastName || review.contractor.lastName || "",
            email: review.contractor.attributes?.email || review.contractor.email || "",
            avatar: review.contractor.attributes?.avatar || review.contractor.avatar || null,
          },
        }
      : null,
      
    // Add client information (who gave the review)
    client: review.client
      ? {
          id: review.client.id,
          type: 'user',
          attributes: {
            firstName: review.client.attributes?.firstName || review.client.firstName || "",
            lastName: review.client.attributes?.lastName || review.client.lastName || "",
            email: review.client.attributes?.email || review.client.email || "",
            avatar: review.client.attributes?.avatar || review.client.avatar || null,
          },
        }
      : null,
      
    job: review.job
      ? {
          id: review.job.id,
          title: review.job.title || null,
          budget: review.job.budget || null,
          comments: review.job.comments || null,
        }
      : null,
      
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

export function buildUserPortfolios(portfolios: PortfolioProject[]): any[] {
  return portfolios.map((project) => ({
    projectId: project.id,
    title: project.title,
    role: project.role,
    description: project.project_description,
    skills: project.skills,
    status: project.status,
    user: {
      userId: project.user.id,
      name: project.user.firstName,
      lastName: project.user.lastName
    },
    thumbnail: project.thumbnail ? project.thumbnail.url : null,
    files: project.files?.map((file) => ({
      name: file.name,
      url: file.url,
      type: file.type,
      size: file.size,
    })) || [],
    jobLink: project.jobLink
      ? {
          id: project.jobLink.id,
          title: project.jobLink.title,
        }
      : null,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  }));
}