import { EntityManager } from "typeorm";
import { findUserByPhoneNumbers } from "../../../domain/user/findUser";
import { AppFastifyInstance } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export { registerCheckLeadsController };

type TLead = {
  name: string;
  email: string;
  phone: string;
  status?: 'joined' | 'message_sent' | 'failed_to_send_message' | '';
}

function registerCheckLeadsController(app: AppFastifyInstance, entityManager: EntityManager) {
  return () => {
    app.typedRoute({
      method: 'POST',
      url: '/check-leads',
      schema: checkLeadsSchema(),
      handler: async (req, reply) => {
        try {
          const leads = req.body as TLead[];

          // find existing users from leads data
          const phones = leads.map((lead) => lead.phone);
          const existUsers = await findUserByPhoneNumbers({ entityManager })(phones);
          
          // check the leads and flag the existing users
          const newLeads = leads.map<Required<TLead>>((lead) => {
            const existingUser = existUsers.find((user) => user.phoneNumber === lead.phone);
            return {
              ...lead,
              status: !!existingUser ? 'joined' : '',
            }
          });

          return reply.status(200).send({
            leads: newLeads,
            success: true,
            message: 'Leads uploaded successfully',
          })
        } catch (error) {
          console.log('🚀 ~ handler: ~ error:', error)
        }
      }
    })
  }
}

function checkLeadsSchema() {
  return {
    summary: 'upload leads csv',
    description: 'upload leads csv',
    tags: ['leads'],
    consumes: ['multipart/form-data'],
    produces: ['application/json'],
    // body
    body: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          email: { type: 'string' },
          phone: { type: 'string' },
          status: { type: 'string', enum: ['joined', 'message_sent', 'failed_to_send_message', ''] },
        },
        required: ['name', 'email', 'phone'],
      },
    },
    // response
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          leads: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                email: { type: 'string' },
                phone: { type: 'string' },
                status: { type: 'string', enum: ['joined', 'message_sent', 'failed_to_send_message', ''] },
              },
              required: ['name', 'email', 'phone', 'status'],
            }
          }
        },
        required: ['success', 'message', 'leads'],
      } as const),
      400: jsonApi.validationErrorResponse(),
      422: jsonApi.validationErrorResponse(),
    },
  }
}