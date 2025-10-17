// controllers/user/searchTalents.ts
import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { buildSearchTalentResource, buildTempContractorResource, SearchTalentResource } from '../../resources/searchTalentResource'
import { User, USER_TYPE, STATUS } from '../../../database/entity/User'
import { ContractorTempData, TEMP_CONTRACTOR_STATUS } from '../../../database/entity/ContractorTempData'

export { registerSearchTalentsController }

function registerSearchTalentsController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/search/talents',
      schema: getSearchTalents(),
      handler: async (req, reply) => {
        try {
          const { 
            page, 
            pageSize, 
            search, 
            userType, 
            category,
            includeTempContractors 
          } = req.query

          const queryBuilder = entityManager
            .getRepository(User)
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.profileDesign', 'profileDesign')
            .leftJoinAndSelect('user.contractorAdditionalInfo', 'contractorInfo')
            .leftJoinAndSelect('user.specialistAdditionalInfo', 'specialistInfo')
            .where('user.status IN (:...statuses)', { 
              statuses: [STATUS.VERIFIED, STATUS.UNVERIFIED] 
            })

          // Filter by user types (only talents - contractors and specialists)
          if (userType && userType.length > 0) {
            queryBuilder.andWhere('user.userType IN (:...userTypes)', { 
              userTypes: userType 
            })
          } else {
            // Default to only contractors and specialists
            queryBuilder.andWhere('user.userType IN (:...defaultTypes)', { 
              defaultTypes: [USER_TYPE.CONTRACTER, USER_TYPE.SPECIALIST, USER_TYPE.CONTRACTER_V2, USER_TYPE.SPECIALIST_V2] 
            })
          }

          // Search functionality
          if (search && search.trim()) {
            const searchTerm = `%${search.toLowerCase()}%`
            queryBuilder.andWhere(`(
              LOWER(CONCAT(user.firstName, ' ', COALESCE(user.lastName, ''))) LIKE :search OR
              LOWER(COALESCE(contractorInfo.category, '')) LIKE :search OR
              LOWER(COALESCE(specialistInfo.category, '')) LIKE :search OR
              LOWER(COALESCE(user.description, '')) LIKE :search OR
              LOWER(COALESCE(user.otherCategory, '')) LIKE :search OR
              LOWER(COALESCE(profileDesign.contentSlogan, '')) LIKE :search
            )`, { search: searchTerm })
          }

          // Category filter
          if (category && category.trim()) {
            const categoryTerm = `%${category.toLowerCase()}%`
            queryBuilder.andWhere(`(
              LOWER(COALESCE(contractorInfo.category, '')) LIKE :category OR
              LOWER(COALESCE(specialistInfo.category, '')) LIKE :category OR
              LOWER(COALESCE(user.otherCategory, '')) LIKE :category
            )`, { category: categoryTerm })
          }

          // Order by created date (newest first) and verified users first
          queryBuilder
            .orderBy('user.status', 'DESC')
            .addOrderBy('user.createdAt', 'DESC')

          // Pagination
          const offset = (page - 1) * pageSize
          queryBuilder.skip(offset).take(pageSize)

          const [users, total] = await queryBuilder.getManyAndCount()

          let responseData: SearchTalentResource[] = users.map((user) => 
            buildSearchTalentResource(user, true)
          )

          // Include temp contractors if requested and user is client
          if (includeTempContractors && req.authorizedUserType === USER_TYPE.CLIENT) {
            const tempQueryBuilder = entityManager
              .getRepository(ContractorTempData)
              .createQueryBuilder('temp')
              .leftJoinAndSelect('temp.invitedBy', 'invitedBy')
              .where('temp.invitedByUserId = :userId', { userId: req.authorizedUserId })
              .andWhere('temp.status = :status', { status: TEMP_CONTRACTOR_STATUS.PENDING })

            // Apply search filter to temp contractors too
            if (search && search.trim()) {
              const searchTerm = `%${search.toLowerCase()}%`
              tempQueryBuilder.andWhere(`(
                LOWER(CONCAT(temp.firstName, ' ', COALESCE(temp.lastName, ''))) LIKE :search OR
                LOWER(COALESCE(temp.email, '')) LIKE :search
              )`, { search: searchTerm })
            }

            tempQueryBuilder
              .orderBy('temp.createdAt', 'DESC')
              .take(pageSize - responseData.length) // Don't exceed page size

            const tempContractors = await tempQueryBuilder.getMany()

            const tempContractorData: SearchTalentResource[] = tempContractors.map((contractor) =>
              buildTempContractorResource(contractor)
            )

            responseData = [...tempContractorData, ...responseData]
          }

          const totalPages = Math.ceil(total / pageSize)

          return reply.status(200).send({
            data: responseData,
            meta: { 
              page, 
              pageSize,
              totalPages, 
              totalRecords: total,
              searchQuery: search || '',
              appliedFilters: {
                userType: userType || ['contractor', 'specialist'],
                category: category || null,
                includeTempContractors: includeTempContractors || false
              }
            },
          })
        } catch (error) {
          console.log('🚀 ~ searchTalents handler error:', error)
          return reply.status(500).send({
            errors: [{
              title: 'Internal Server Error',
              detail: 'Failed to search talents'
            }]
          })
        }
      },
    })
  }
}

function getSearchTalents() {
  return {
    description: 'Search talents (contractors and specialists) with filters',
    summary: 'Search talents with advanced filtering capabilities',
    tags: ['User', 'Search'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        page: {
          type: 'integer',
          default: 1,
          minimum: 1,
        },
        pageSize: {
          type: 'integer',
          default: 10,
          maximum: 50,
          minimum: 5,
        },
        search: {
          type: 'string',
          description: 'Search in name, category, description, slogan',
        },
        userType: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['contractor', 'specialist', 'Contracting Companies', 'Professionals']
          },
          description: 'Filter by user types'
        },
        category: {
          type: 'string',
          description: 'Filter by category'
        },
        includeTempContractors: {
          type: 'boolean',
          default: false,
          description: 'Include temporary contractors (only for clients)'
        },
      },
      required: ['page', 'pageSize'],
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['talent'] },
                id: { type: 'number' },
                firstName: { type: 'string' },
                lastName: { type: 'string', nullable: true },
                email: { type: 'string' },
                userType: { type: 'string' },
                phoneNumber: { type: 'string' },
                description: { type: 'string', nullable: true },
                avatar: { type: 'string' },
                category: { type: 'string', nullable: true },
                slogan: { type: 'string', nullable: true },
                introVideo: { type: 'string', nullable: true },
                isVerified: { type: 'boolean' },
                status: { type: 'number' },
                country: { type: 'object', nullable: true },
                city: { type: 'object', nullable: true },
                isTemporary: { type: 'boolean' },
                tempContractorId: { type: 'number', nullable: true },
              },
              required: ['type', 'id', 'firstName', 'email', 'userType', 'phoneNumber', 'avatar', 'isVerified', 'status'],
            },
          },
          meta: jsonApi.object({
            properties: {
              page: { type: 'number' },
              pageSize: { type: 'number' },
              totalPages: { type: 'number' },
              totalRecords: { type: 'number' },
              searchQuery: { type: 'string' },
              appliedFilters: {
                type: 'object',
                properties: {
                  userType: { type: 'array', items: { type: 'string' } },
                  category: { type: 'string', nullable: true },
                  includeTempContractors: { type: 'boolean' }
                },
                additionalProperties: false
              }
            },
          } as const),
        },
        required: ['data', 'meta'],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  }
}