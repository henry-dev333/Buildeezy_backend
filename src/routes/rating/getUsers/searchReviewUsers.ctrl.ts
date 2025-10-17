// Create a new controller specifically for review user search
// File: /controllers/reviews/searchReviewUsersController.ts

import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { User, USER_TYPE } from '../../../database/entity/User'
import { ContractorTempData, TEMP_CONTRACTOR_STATUS } from '../../../database/entity/ContractorTempData'

export { registerSearchReviewUsersController }

// Define contractor types (professionals that can be reviewed by clients)
// FIXED: Exclude vendors - clients cannot review vendors
const CONTRACTOR_USER_TYPES = [
  USER_TYPE.CONTRACTER_V2, // "Contracting Companies"
  USER_TYPE.SPECIALIST_V2,  // "Professionals" 
  USER_TYPE.CONTRACTER,     // "contractor"
  USER_TYPE.SPECIALIST,     // "specialist"
  // REMOVED: USER_TYPE.VENDOR - vendors cannot be reviewed by clients
];

const CLIENT_USER_TYPES = [
  USER_TYPE.CLIENT, // "client"
];

function isContractorType(userType: string): boolean {
  return CONTRACTOR_USER_TYPES.includes(userType as USER_TYPE);
}

function registerSearchReviewUsersController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/reviews/users/search',
      schema: searchReviewUsersSchema(),
      handler: async (req, reply) => {
        try {
          const { q: query, includeTempContractors } = req.query;
          const requestingUserType = req.authorizedUserType;
          const requestingUserId = req.authorizedUserId;
          
          console.log(`🔍 Review user search - User: ${requestingUserId} (${requestingUserType}), Query: "${query}"`);

          // Determine target user types based on review context
          let targetUserTypes: string[] = [];
          let canIncludeTempContractors = false;
          
          if (requestingUserType === USER_TYPE.CLIENT) {
            // Clients review professionals (contractors, specialists) - EXCLUDING vendors
            targetUserTypes = CONTRACTOR_USER_TYPES;
            canIncludeTempContractors = true;
            console.log(`🔍 Client searching for professionals to review (excluding vendors)`);
          } else if (isContractorType(requestingUserType)) {
            // Professionals review clients
            targetUserTypes = CLIENT_USER_TYPES;
            canIncludeTempContractors = false;
            console.log(`🔍 Professional searching for clients to review`);
          } else if (requestingUserType === USER_TYPE.VENDOR) {
            // FIXED: Vendors can review clients too
            targetUserTypes = CLIENT_USER_TYPES;
            canIncludeTempContractors = false;
            console.log(`🔍 Vendor searching for clients to review`);
          } else {
            // Unsupported user type for reviews
            console.log(`🔍 User type ${requestingUserType} cannot create reviews`);
            return reply.status(200).send({ 
              data: [],
              meta: {
                total: 0,
                regularUsers: 0,
                tempContractors: 0,
                requestingUserType,
                targetUserTypes: [],
                query: query || '',
                canIncludeTempContractors: false,
                message: 'User type not supported for creating reviews', // FIXED: Move message outside meta
              }
            });
          }

          // Build optimized query with indexes
          const queryBuilder = entityManager
            .createQueryBuilder(User, 'user')
            .select([
              'user.id',
              'user.firstName', 
              'user.lastName',
              'user.email',
              'user.avatar',
              'user.userType',
              'user.jobTypePreference',
            ])
            .where('user.userType IN (:...targetUserTypes)', { targetUserTypes })
            .andWhere('user.id != :currentUserId', { currentUserId: requestingUserId })
            .orderBy('user.firstName', 'ASC')
            .addOrderBy('user.lastName', 'ASC');

          // Add search conditions with proper indexing
          if (query && query.trim()) {
            const searchTerm = query.trim();
            queryBuilder.andWhere(`(
              LOWER(user.firstName) LIKE LOWER(:searchQuery) OR 
              LOWER(user.lastName) LIKE LOWER(:searchQuery) OR 
              LOWER(CONCAT(user.firstName, ' ', user.lastName)) LIKE LOWER(:searchQuery) OR
              LOWER(user.email) LIKE LOWER(:searchQuery)
            )`, { searchQuery: `%${searchTerm}%` });
          }

          // Execute query with performance limit
          const startTime = Date.now();
          const users = await queryBuilder
            .limit(query ? 30 : 50) // Fewer results when searching, more when showing all
            .getMany();

          console.log(`🔍 Query executed in ${Date.now() - startTime}ms, found ${users.length} users`);

          // Transform regular users
          let responseData = users.map(user => ({
            id: user.id,
            label: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unknown User',
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            email: user.email,
            avatar: user.avatar,
            category: user.jobTypePreference || user.userType,
            userType: user.userType,
            isTemporary: false,
          }));

          // Include temp contractors only for clients and when requested
          let tempContractorCount = 0;
          if (canIncludeTempContractors && includeTempContractors === 'true') {
            console.log(`🔍 Fetching temp contractors for client ${requestingUserId}`);
            
            const tempStartTime = Date.now();
            const tempQuery = entityManager
              .getRepository(ContractorTempData)
              .createQueryBuilder('temp')
              .where('temp.invitedByUserId = :userId', { userId: requestingUserId })
              .andWhere('temp.status = :status', { status: TEMP_CONTRACTOR_STATUS.PENDING })
              .orderBy('temp.createdAt', 'DESC');

            // Add search for temp contractors
            if (query && query.trim()) {
              const searchTerm = query.trim();
              tempQuery.andWhere(`(
                LOWER(temp.firstName) LIKE LOWER(:searchQuery) OR 
                LOWER(temp.lastName) LIKE LOWER(:searchQuery) OR 
                LOWER(CONCAT(temp.firstName, ' ', temp.lastName)) LIKE LOWER(:searchQuery) OR
                LOWER(temp.email) LIKE LOWER(:searchQuery)
              )`, { searchQuery: `%${searchTerm}%` });
            }

            const tempContractors = await tempQuery.limit(15).getMany();
            tempContractorCount = tempContractors.length;
            
            console.log(`🔍 Temp contractor query executed in ${Date.now() - tempStartTime}ms, found ${tempContractorCount} temp contractors`);

            const tempContractorData = tempContractors.map(contractor => ({
              id: contractor.id,
              label: `${contractor.firstName || ''} ${contractor.lastName || ''}`.trim() + ' (Pending)',
              firstName: contractor.firstName || '',
              lastName: contractor.lastName || '',
              email: contractor.email,
              avatar: null,
              category: 'contractor', // Fixed: Default category since ContractorTempData doesn't have category field
              userType: 'contractor',
              isTemporary: true,
              tempContractorId: contractor.id,
              // FIXED: Handle string format for temp contractors vs JSON for regular users
              city: contractor.city || null, // ContractorTempData stores city as string
              country: contractor.country || null, // ContractorTempData stores country as string
              phone: contractor.phone || null,
            }));

            // Put temp contractors first for better UX
            responseData = [...tempContractorData, ...responseData];
          }

          const totalResults = responseData.length;
          console.log(`🔍 Returning ${totalResults} total results (${users.length} regular + ${tempContractorCount} temp)`);

          return reply.status(200).send({
            data: responseData,
            meta: {
              total: totalResults,
              regularUsers: users.length,
              tempContractors: tempContractorCount,
              requestingUserType,
              targetUserTypes,
              query: query || '',
              canIncludeTempContractors,
            }
          });

        } catch (error) {
          console.error('🔍 Error in review user search:', error);
          return reply.status(500).send({
            errors: [{
              title: 'Review Search Error',
              detail: 'Failed to search users for review'
            }]
          });
        }
      },
    });
  };
}

function searchReviewUsersSchema() {
  return {
    description: 'Search users specifically for creating reviews - clients get professionals, professionals get clients',
    summary: 'Dedicated user search for review system with proper user type filtering',
    tags: ['Reviews', 'Users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
        q: {
          type: 'string',
          description: 'Search term for user name or email',
          minLength: 0,
          maxLength: 100,
        },
        includeTempContractors: {
          type: 'string',
          enum: ['true', 'false'],
          description: 'Include temporary/pending contractors (only for clients)',
          default: 'false',
        },
      },
    } as const),

    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                label: { type: 'string' },
                firstName: { type: 'string' },
                lastName: { type: 'string' },
                email: { type: 'string' },
                avatar: { type: 'string', nullable: true },
                category: { type: 'string' },
                userType: { type: 'string' },
                isTemporary: { type: 'boolean' },
                tempContractorId: { type: 'number', nullable: true },
                city: { type: 'string', nullable: true },
                country: { type: 'string', nullable: true },
                phone: { type: 'string', nullable: true },
              },
              required: ['id', 'label', 'email', 'userType', 'isTemporary'],
            },
          },
          meta: {
            type: 'object',
            properties: {
              total: { type: 'number' },
              regularUsers: { type: 'number' },
              tempContractors: { type: 'number' },
              requestingUserType: { type: 'string' },
              targetUserTypes: { 
                type: 'array',
                items: { type: 'string' }
              },
              query: { type: 'string' },
              canIncludeTempContractors: { type: 'boolean' },
              message: { type: 'string', nullable: true }, // FIXED: Add optional message field
            },
          },
        },
        required: ['data', 'meta'],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.errorResponceWithDynamiceMessage(), // FIXED: Use the correct function name
    },
  };
}