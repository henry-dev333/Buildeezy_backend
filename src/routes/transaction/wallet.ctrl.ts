import { AppFastifyInstance } from '../../openapi';
import { WalletService, WalletTransactionDTO, MilestoneTransactionTableDTO } from '../../domain/transaction/wallet.service';
import { EntityManager } from 'typeorm';
import { getWalletSummarySchema, getWalletTransactionsSchema, getMilestoneTransactionsSchema } from './wallet.schema';
import { FastifyRequest, FastifyReply } from 'fastify';

export function registerWalletController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    app.typedRoute({
      method: 'GET',
      url: '/wallet/summary',
      schema: getWalletSummarySchema(),
      handler: async (req, reply) => {
        const userId = (req as any).authorizedUserId;
        const role = (req as any).authorizedUserType; // <-- this is set by the auth hook

        // Map userType to your service's role param if needed
        // For example, if your service expects 'contractor' or 'client':
        // const role = userType === 'contractor' ? 'contractor' : 'client';
        console.log(`Fetching wallet summary for userId: ${userId}, role: ${role}`);
        const summary = await WalletService.getWalletSummary(userId, entityManager, role);
        return reply.status(200).send({ data: summary });
      },
    });

    // Use app.route for transactions to bypass strict typing issues
    // app.route({
    //   method: 'GET',
    //   url: '/wallet/transactions',
    //   schema: getWalletTransactionsSchema(),
    //   handler: async (
    //     req: FastifyRequest,
    //     reply: FastifyReply
    //   ): Promise<void> => {
    //     const userId = (req as any).authorizedUserId;
    //     const transactions: WalletTransactionDTO[] = await WalletService.getTransactionHistory(userId, entityManager);
    //     reply.status(200).send({ data: transactions });
    //   },
    // });

    // New route for milestone transactions
    app.route({
      method: 'GET',
      url: '/wallet/milestone-transactions',
      schema: getMilestoneTransactionsSchema(),
      handler: async (
        req: FastifyRequest,
        reply: FastifyReply
      ): Promise<void> => {
        const userId = (req as any).authorizedUserId;
        // Extract page and pageSize from query params, defaulting if not provided
        const { page = 1, pageSize = 20 } = (req.query as any) || {};
        const result = await WalletService.getMilestoneTransactionHistory(
          userId,
          entityManager,
          Number(page),
          Number(pageSize)
        );
        reply.status(200).send(result);
      },
    });
  };
}
