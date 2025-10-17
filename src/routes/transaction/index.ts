import { FastifyInstance } from 'fastify';
import { AppFastifyInstance } from '../../openapi';
import { registerWalletController } from './wallet.ctrl';
import { EntityManager } from 'typeorm';
import { AuthorizeHooks } from '../authorizeRequestHook';

// export function registerTransactionRoutes(app: AppFastifyInstance)=> async ({ entityManager, authorizeHooks }: RegisterDeps)=> {
//   registerWalletController(app);
// }
interface RegisterDeps {
  entityManager: EntityManager;
  authorizeHooks: AuthorizeHooks;
}

export const registerTransactionRoutes =
  (app: FastifyInstance) =>
  async ({ entityManager, authorizeHooks }: RegisterDeps) => {
    await app.register((app, _, done) => {
      app.addHook("onRequest", authorizeHooks.authorizeHook);
      registerWalletController(app)({ entityManager });
      done();
    });
  };

export default registerTransactionRoutes;