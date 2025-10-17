import { FastifyRequest, FastifyReply } from 'fastify';
import { AppFastifyInstance } from '../../openapi';

export function facebookCallbackRoute(app: AppFastifyInstance) {
  app.typedRoute({
    method: 'GET',
    url: '/auth/facebook/callback',
    schema: {
      querystring: {
        type: 'object',
        properties: {
          code: { type: 'string', nullable: true },
          error: { type: 'string', nullable: true },
          error_description: { type: 'string', nullable: true },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            status: { type: 'string' },
          },
        },
        400: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            error: { type: 'string' },
          },
        },
      },
    },
    handler: async (
      req: FastifyRequest<{ Querystring: { code?: string; error?: string; error_description?: string } }>,
      reply: FastifyReply
    ) => {
      const { code, error, error_description } = req.query;

      // Case 1: Handle errors returned from Facebook
      if (error) {
        return reply.status(400).send({
          message: 'An error occurred during Facebook login',
          error: error_description || 'Unknown error',
        });
      }

      // Case 2: Handle successful redirect with "code"
      if (code) {
        return reply.send({
          message: 'Facebook login callback successful!',
          status: 'success',
        });
      }

      // Case 3: No code or error – invalid callback
      return reply.status(400).send({
        message: 'Missing authorization code',
        error: 'Invalid OAuth flow',
      });
    },
  });
}
