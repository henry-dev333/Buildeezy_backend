import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import StripeService from "../../domain/stripe/stripe.service";
import {
  createStripeAccountSchema,
  linkBankAccountSchema,
  createPayoutSchema,
  createPaymentIntentSchema,
  createCheckoutSchema,
  getSupportedCurrenciesSchema,
  requestAccountOnboardingLink,
  stripeCompleteOnboardingSchema,
  stripeRetrieveAccountSchema,
  generateStripeDashboardLinkSchema
} from "./docs/stripe.schema";
import {
  StripeDto,
  PaymentIntentDto,
  LinkBankAccountDto,
} from "../../domain/stripe/dto/stripe.dto";
import { getStripeSupportedCurrencies } from "../../domain/stripe/enum/supported-currencies.enum";
import { updateUserStripeStatus } from "../../domain/user/updateUser";

export { registerStripeController };

function registerStripeController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // return supported currencies
    app.typedRoute({
      method: "GET",
      url: "/payment/supported-currencies",
      schema: getSupportedCurrenciesSchema(),
      handler: async (req, reply) => {
        try {
          const supportedCurrencies = getStripeSupportedCurrencies();
          reply.status(200).send({ currencies: supportedCurrencies });
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching supported currencies",
            message: err.message,
          });
        }
      },
    });

    // Route for creating a Stripe account
    app.typedRoute({
      method: "POST",
      url: "/stripe/create-stripe-account",
      schema: createStripeAccountSchema(),
      handler: async (req, reply) => {
        const { email, fullName, country } = req.body;
        const stripeDto: StripeDto = {
          email,
          fullName,
          country,
          userId: req.authorizedUserId,
        };
        try {
          const account = await StripeService.createStripeAccount(
            stripeDto,
            entityManager
          );
          reply.status(201).send({
            account: account.account,
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error creating Stripe account",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/stripe/link-bank-account",
      schema: linkBankAccountSchema(),
      handler: async (req, reply) => {
        const {
          accountNumber,
          routingNumber,
          country,
          accountHolderName,
          accountHolderType,
        } = req.body;

        const stripeDto: LinkBankAccountDto = {
          accountNumber,
          routingNumber,
          country,
          accountHolderName,
          accountType: accountHolderType,
        };

        try {
          const bankAccount = await StripeService.linkBankAccount(
            req.authorizedUserId,
            stripeDto,
            entityManager
          );
          reply.status(200).send({ bankAccount });
        } catch (err) {
          reply.status(500).send({
            error: "Error linking bank account",
            message: err.message,
          });
        }
      },
    });

    // Route for creating a payout to a Stripe account
    app.typedRoute({
      method: "POST",
      url: "/stripe/create-payout",
      schema: createPayoutSchema(),
      handler: async (req, reply) => {
        const { stripeAccountId, amount, currency } = req.body;
        try {
          const payout = await StripeService.createPayout(
            stripeAccountId,
            amount,
            currency
          );
          reply.status(200).send({ payout });
        } catch (err) {
          reply.status(500).send({
            error: "Error creating payout",
            message: err.message,
          });
        }
      },
    });

    // Route for creating a payment intent
    app.typedRoute({
      method: "POST",
      url: "/stripe/create-payment-intent",
      schema: createPaymentIntentSchema(),
      handler: async (req, reply) => {
        const { amount, currency, paymentMethodTypes, metadata } = req.body;
        const paymentIntentDto: PaymentIntentDto = {
          amount,
          currency,
          paymentMethodTypes,
          metadata,
        };
        try {
          const paymentIntent = await StripeService.createPaymentIntent(
            paymentIntentDto
          );
          reply.status(201).send({ paymentIntent });
        } catch (err) {
          reply.status(500).send({
            error: "Error creating payment intent",
            message: err.message,
          });
        }
      },
    });

    // Route for creating checkout session
    app.typedRoute({
      method: "POST",
      url: "/stripe/create-checkout-session",
      schema: createCheckoutSchema(),
      handler: async (req, reply) => {
        const { amount, currency, metadata, successUrl, cancelUrl } = req.body;
        const checkoutSession: PaymentIntentDto = {
          amount,
          currency,
          metadata,
          successUrl,
          cancelUrl,
        };
        try {
          const session = await StripeService.createCheckoutLink(
            checkoutSession
          );
          reply.status(201).send({ checkoutSession: session });
        } catch (err) {
          reply.status(500).send({
            error: "Error creating checkout session",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/stripe/account-onboarding",
      schema: requestAccountOnboardingLink(),
      handler: async (req, reply) => {
        const userId = req.authorizedUserId;
        try {
          const onboardingLink = await StripeService.createAccountLink(
            userId,
            entityManager
          );
          reply.status(200).send({ data: onboardingLink });
        } catch (err) {
          reply.status(500).send({
            error: "Error requesting account onboarding link",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/stripe/account-onboarding/complete",
      schema: stripeCompleteOnboardingSchema(),
      handler: async (req, reply) => {
        await updateUserStripeStatus(
          {
            entityManager,
          },
          req.authorizedUserId
        );

        return reply
          .status(200)
          .send({
            message: "Stripe account onboarding completed successfully",
            success: true,
          });
      },
    });

    app.typedRoute({
      method: "GET",
      url: "/stripe/account-retrieve",
      schema: stripeRetrieveAccountSchema(),
      handler: async(req, reply) => {
        const userId = req.authorizedUserId;
        try {
          const result = await StripeService.retrieveStripeAccount(
            userId,
            entityManager
          )
          reply.status(200).send(result);
        }
        catch (err) {
          reply.status(500).send({
            error: "Error requesting account details",
            message: err.message,
          });
        }
      }
    })

    app.typedRoute({
      method: "GET",
      url: "/stripe/dashboard-link/:accountId",
      schema: generateStripeDashboardLinkSchema(),
      handler: async (req, reply) => {
        const { accountId } = req.params as { accountId: string };

        try {
          const link = await StripeService.getDashboardLink(accountId);
          return reply.status(200).send({
            url: link.url })
        } catch (err) {
          reply.status(500).send({
            error: "Error requesting dashboard link",
            message: err.message,
          });
        }
      },
    })
    
  };
}

export default registerStripeController;
