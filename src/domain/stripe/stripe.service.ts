import { EntityManager } from "typeorm";
import Stripe from "stripe";
import { config } from "../token/key";
import {
  LinkBankAccountDto,
  PaymentIntentDto,
  StripeDto,
} from "./dto/stripe.dto";
import { User } from "../../database/entity/User";
import axios from "axios";

const stripe = new Stripe(config.stripeSecretKey, {
  apiVersion: "2025-04-30.basil",
});

class StripeService {
  static async createStripeAccount(
    stripeDto: StripeDto,
    entityManager: EntityManager
  ) {
    try {
      // Check is stripe account already exists for the user
      const existingAccount = await entityManager.findOne(User, {
        where: { id: stripeDto.userId },
        select: ["stripeAccountId"],
      });

      if (existingAccount) {
        return {
          account: {
            id: existingAccount.stripeAccountId,
          },
        };
      }
      // Dynamic account payload based on country
      // Cross-border payouts are only supported for connected accounts using 'recipient' service agreement
      const isUS = stripeDto.country === "US";
      
      const accountPayload: any = {
        country: stripeDto.country,
        email: stripeDto.email,
        business_profile: {
          name: stripeDto.fullName,
        },
        controller: {
          requirement_collection: "stripe",
          fees: {
            payer: "application",
          },
          losses: {
            payments: "application",
          },
          stripe_dashboard: {
            type: "express",
          },
        },
      };
      
      if (isUS) {
        // US platforms: must use full agreement, can request card_payments and transfers
        accountPayload.capabilities = {
          card_payments: { requested: true },
          transfers: { requested: true },
        };
        // Do not set service_agreement for full agreement (it's the default)
      } else {
        // Non-US countries (including Singapore): use recipient agreement for cross-border payments
        accountPayload.capabilities = {
          transfers: { requested: true },
        };
        accountPayload.tos_acceptance = {
          service_agreement: "recipient",
        };
      }
      
//       if (isUS) {
//   // US account
//   accountPayload.capabilities = {
//     card_payments: { requested: true },
//     transfers: { requested: true },
//   };
//   // default = full agreement
// } else {
//   const platform = await stripe.accounts.retrieve();

//   if (platform.country === "US") {
//     // Cross-border payout: US platform → non-US account
//     accountPayload.capabilities = {
//       transfers: { requested: true },
//     };
//     accountPayload.tos_acceptance = {
//       service_agreement: "recipient",   // ✅ required for cross-border
//     };
//   } else {
//     // Non-US platform → same-country account
//     accountPayload.capabilities = {
//       transfers: { requested: true },
//     };
//     // default full agreement (unless you want to restrict to recipient)
//   }
// }

      const account = await stripe.accounts.create(accountPayload);

      await this.upsertUser(stripeDto.userId, account.id, entityManager);

      return { account };
    } catch (err) {
      console.error("Error creating Stripe account:", err);
      throw new Error("Failed to create Stripe account: " + err.message);
    }
  }

  static async createAccountLink(userId: number, entityManager: EntityManager) {
    try {
      const user = await entityManager.findOne(User, {
        where: { id: userId },
        select: ["stripeAccountId"],
      });

      if (!user) {
        throw new Error("User not found");
      }
      if (!user.stripeAccountId) {
        throw new Error(
          "Stripe account ID not found for user, please create a Stripe account first"
        );
      }

      const stripeAccountId = user.stripeAccountId;
      const accountLink = await stripe.accountLinks.create({
        account: stripeAccountId,
        refresh_url: `${process.env.FRONTEND_URL}/accounts`,
        return_url: `${process.env.FRONTEND_URL}/accounts`,
        type: "account_onboarding",
        collection_options: {
          fields: "eventually_due",
        },
      });

      return accountLink;
    } catch (err) {
      console.error("Error creating account link:", err);
      throw new Error("Failed to create account link: " + err.message);
    }
  }

  static async upsertUser(
    userId: number,
    stripeAccountId: string,
    entityManager: EntityManager
  ) {
    try {
      const existingUser = await entityManager.findOne(User, {
        where: { id: userId },
      });

      if (!existingUser) {
        throw new Error("User not found");
      }

      existingUser.stripeAccountId = stripeAccountId;
      await entityManager.save(existingUser);
    } catch (err) {
      console.error("Error upserting user:", err);
      throw new Error("Error upserting user: " + err.message);
    }
  }

  static async linkBankAccount(
    userId: number,
    stripeDto: LinkBankAccountDto,
    entityManager: EntityManager
  ) {
    try {
      const user = await entityManager.findOne(User, {
        where: { id: userId },
        select: ["stripeAccountId"],
      });

      if (!user) {
        throw new Error("User not found");
      }

      if (!user.stripeAccountId) {
        throw new Error("Stripe account ID not found for user");
      }

      const stripeAccountId = user.stripeAccountId;

      const bankAccountToken = await stripe.tokens.create({
        bank_account: {
          account_number: stripeDto.accountNumber,
          routing_number: stripeDto.routingNumber,
          country: stripeDto.country,
          currency: "usd",
          account_holder_name: stripeDto.accountHolderName,
          account_holder_type: "individual",
        },
      });

      const bankAccount = await stripe.accounts.createExternalAccount(
        stripeAccountId,
        {
          external_account: bankAccountToken.id,
        }
      );

      return bankAccount;
    } catch (err) {
      console.error("Error linking bank account:", err);
      throw new Error("Failed to link bank account: " + err.message);
    }
  }

  static async createPayout(
    stripeAccountId: string,
    amount: number,
    currency: string
  ) {
    try {
      const payout = await stripe.payouts.create(
        {
          amount: amount * 100,
          currency: currency,
        },
        {
          stripeAccount: stripeAccountId,
        }
      );

      return payout;
    } catch (err) {
      console.error("Error creating payout:", err);
      throw new Error("Failed to create payout: " + err.message);
    }
  }

  static async getStripeAccountDetails(stripeAccountId: string) {
    try {
      const account = await stripe.accounts.retrieve(stripeAccountId);
      return account;
    } catch (err) {
      console.error("Error retrieving Stripe account details:", err);
      throw new Error(
        "Failed to retrieve Stripe account details: " + err.message
      );
    }
  }

  static async createPaymentIntent(paymentIntentDto: PaymentIntentDto) {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: paymentIntentDto.amount * 100,
        currency: paymentIntentDto.currency,
        payment_method_types: paymentIntentDto.paymentMethodTypes,
        metadata: paymentIntentDto.metadata,
      });

      return paymentIntent;
    } catch (err) {
      console.error("Error creating Payment Intent:", err);
      throw new Error("Failed to create Payment Intent: " + err.message);
    }
  }

  static async createCheckoutLink(paymentIntent: PaymentIntentDto) {
    try {
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        success_url: paymentIntent.successUrl,
        cancel_url: paymentIntent.cancelUrl,
        customer_email: paymentIntent.email,
        line_items: [
          {
            price_data: {
              currency: paymentIntent.currency,
              product_data: {
                name: "Payment for service",
              },
              unit_amount: Math.round(paymentIntent.amount * 100),
            },
            quantity: 1,
          },

          {
            price_data: {
              currency: paymentIntent.currency,
              product_data: {
                name: "Service Charge",
              },
              unit_amount: Math.round(paymentIntent.serviceCharge * 100),
            },
            quantity: 1,
          },
        ],
      });

      return session;
    } catch (err) {
      console.error("Error creating Checkout session:", err);
      throw new Error("Failed to create Checkout session: " + err.message);
    }
  }

  // Handle stripe query checkous session by session id
  static async handleCheckoutSession(sessionId: string) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (!session) {
        return {
          success: false,
          message: "Session not found",
        };
      }

      return {
        success: true,
        messsage: "Session found",
        sessionId: session.id,
        paymentStatus: session.payment_status,
        amountTotal: session.amount_total,
        currency: session.currency,
      };
    } catch (err) {
      console.error("Error retrieving Checkout session:", err);
      throw new Error("Failed to retrieve Checkout session: " + err.message);
    }
  }

  static async handleStripeWebhook(
    reqBody: any,
    stripeSignature: string | string[],
    entityManager: EntityManager
  ) {
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        reqBody,
        stripeSignature,
        config.stripeWebhookSecret
      );
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      throw new Error("Webhook Error: Signature verification failed");
    }

    // Handle different event types
    switch (event.type) {
      case "payment_intent.succeeded":
        const paymentIntent = event.data.object;
        console.log("PaymentIntent was successful:", paymentIntent);
        // Handle successful payment logic (e.g., update database, notify user)
        break;
      case "payment_intent.payment_failed":
        const paymentFailedIntent = event.data.object;
        console.log("PaymentIntent failed:", paymentFailedIntent);
        // Handle failed payment logic (e.g., notify user)
        break;
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    // Return a success response to Stripe
    return { received: true };
  }

  static async retrieveStripeAccount(
    userId: number,
    entityManager: EntityManager
  ) {
    try {
      const user = await entityManager.getRepository(User).findOne({
        where: { id: userId },
        select: ["stripeAccountId"],
      });

      if (!user?.stripeAccountId) {
        throw new Error("Stripe account not found");
      }

      const result = await axios.get(
        `https://api.stripe.com/v1/accounts/${user.stripeAccountId}`,
        {
          auth: {
            username: config.stripeSecretKey,
            password: "", // Password is blank when using Stripe secret key
          },
        }
      );
      return result.data;
    } catch (err) {
      throw new Error(err.message);
    }
  }

  static async getDashboardLink(accountId: string) {
    try {
      const link = await stripe.accounts.createLoginLink(accountId);
      return link;
    } catch (err) {
      throw new Error(err.message);
    }
  }
}

export default StripeService;
