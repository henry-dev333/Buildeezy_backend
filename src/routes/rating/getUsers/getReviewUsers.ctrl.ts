// Create another controller for getting all users (no search)
// File: /controllers/reviews/getReviewUsersController.ts

import { EntityManager } from 'typeorm'
import { AppFastifyInstance, authorizedRoute } from '../../../openapi'
import { jsonApi } from '../../../utility/fastify-json-api-schema'
import { User, USER_TYPE } from '../../../database/entity/User'
import { ContractorTempData, TEMP_CONTRACTOR_STATUS } from '../../../database/entity/ContractorTempData'

export { registerGetReviewUsersController }

// FIXED: Exclude vendors from contractor types
const CONTRACTOR_USER_TYPES = [
  USER_TYPE.CONTRACTER_V2, // "Contracting Companies"
  USER_TYPE.SPECIALIST_V2,  // "Professionals"
  USER_TYPE.CONTRACTER,     // "contractor" 
  USER_TYPE.SPECIALIST,     // "specialist"
];

const CLIENT_USER_TYPES = [
  USER_TYPE.CLIENT, // "client"
];

function isContractorType(userType: string): boolean {
  return CONTRACTOR_USER_TYPES.includes(userType as USER_TYPE);
}

function registerGetReviewUsersController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET', 
      url: '/reviews/users',
      schema: getReviewUsersSchema(),
      handler: async (req, reply) => {
        try {
          const { includeTempContractors } = req.query;
          const requestingUserType = req.authorizedUserType;
          const requestingUserId = req.authorizedUserId;
          
          console.log(`🔍 Get all review users - User: ${requestingUserId} (${requestingUserType})`);

          // Determine target user types
          let targetUserTypes: string[] = [];
          let canIncludeTempContractors = false;
          
          if (requestingUserType === USER_TYPE.CLIENT) {
            // Clients can review professionals (contractors, specialists) - EXCLUDING vendors
            targetUserTypes = CONTRACTOR_USER_TYPES;
            canIncludeTempContractors = true;
            console.log(`🔍 Client fetching all professionals (excluding vendors)`);
          } else if (isContractorType(requestingUserType)) {
            // Professionals can review clients
            targetUserTypes = CLIENT_USER_TYPES;
            canIncludeTempContractors = false;
            console.log(`🔍 Professional fetching all clients`);
          } else if (requestingUserType === USER_TYPE.VENDOR) {
            // FIXED: Vendors can review clients too
            targetUserTypes = CLIENT_USER_TYPES;
            canIncludeTempContractors = false;
            console.log(`🔍 Vendor fetching all clients`);
          } else {
            // Unsupported user type
            return reply.status(200).send({ 
              data: [],
              meta: {
                total: 0,
                regularUsers: 0,
                tempContractors: 0,
                requestingUserType,
                targetUserTypes: [],
                canIncludeTempContractors: false,
                message: 'User type not supported for creating reviews', // FIXED: Move message outside meta in schema
              }
            });
          }

          // Fetch regular users with optimized query
          const startTime = Date.now();
          const users = await entityManager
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
            .addOrderBy('user.lastName', 'ASC')
            .limit(100) // Reasonable limit for performance
            .getMany();

          console.log(`🔍 Fetched ${users.length} users in ${Date.now() - startTime}ms`);

          // Transform users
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

          // Include temp contractors if applicable
          let tempContractorCount = 0;
          if (canIncludeTempContractors && includeTempContractors === 'true') {
            const tempStartTime = Date.now();
            const tempContractors = await entityManager
              .getRepository(ContractorTempData)
              .find({
                where: {
                  invitedByUserId: requestingUserId,
                  status: TEMP_CONTRACTOR_STATUS.PENDING,
                },
                order: { createdAt: 'DESC' },
                take: 25,
              });

            tempContractorCount = tempContractors.length;
            console.log(`🔍 Fetched ${tempContractorCount} temp contractors in ${Date.now() - tempStartTime}ms`);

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

            // Temp contractors first
            responseData = [...tempContractorData, ...responseData];
          }

          console.log(`🔍 Returning ${responseData.length} total users`);

          return reply.status(200).send({
            data: responseData,
            meta: {
              total: responseData.length,
              regularUsers: users.length,
              tempContractors: tempContractorCount,
              requestingUserType,
              targetUserTypes,
              canIncludeTempContractors,
            }
          });

        } catch (error) {
          console.error('🔍 Error getting review users:', error);
          return reply.status(500).send({
            errors: [{
              title: 'Get Review Users Error',
              detail: 'Failed to fetch users for review'
            }]
          });
        }
      },
    });
  };
}

function getReviewUsersSchema() {
  return {
    description: 'Get all users available for creating reviews based on logged-in user type',
    summary: 'Get users for review dropdown with proper filtering',
    tags: ['Reviews', 'Users'],
    consumes: ['application/json'],
    produces: ['application/json'],

    querystring: jsonApi.object({
      properties: {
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