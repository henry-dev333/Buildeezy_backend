import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import { User } from "../../database/entity/User";
import { Country } from "../../database/entity/Country";
import { StartButtonPayoutService } from "../../domain/startbutton/Transfer/StartButtonPayoutService";
import { AuthorizeHooks } from "../authorizeRequestHook";

export function registerStartButtonAccountsController(app: FastifyInstance) {
  return ({ entityManager, authorizeHooks }: { entityManager: EntityManager; authorizeHooks: AuthorizeHooks }) => {
    
    // Get banks for currency
    app.route({
      method: "GET",
      url: "/startbutton/banks/:currency",
      schema: getBanksSchema(),
      handler: async (req, reply) => {
        try {
          const { currency } = req.params as { currency: string };
          const { type = 'bank', countryCode } = req.query as { type?: string; countryCode?: string };
          
          const result = await StartButtonPayoutService.getBankList(currency.toUpperCase(), type, countryCode);
          
          if (result.success) {
            return reply.status(200).send({
              success: true,
              data: result.banks,
              message: result.message
            });
          } else {
            return reply.status(400).send({
              success: false,
              error: result.error
            });
          }
        } catch (error: any) {
          return reply.status(500).send({
            success: false,
            error: error.message
          });
        }
      },
    });

    // Verify account name
    app.route({
      method: "GET",
      url: "/startbutton/verify-account",
      schema: verifyAccountSchema(),
      handler: async (req, reply) => {
        try {
          const { bankCode, accountNumber, countryCode } = req.query as {
            bankCode: string;
            accountNumber: string;
            countryCode: string;
          };
          
          const result = await StartButtonPayoutService.verifyAccount(bankCode, accountNumber, countryCode);
          
          if (result.success) {
            return reply.status(200).send({
              success: true,
              data: {
                accountName: result.accountName,
                accountNumber: result.accountNumber,
                verified: result.verified
              }
            });
          } else {
            return reply.status(400).send({
              success: false,
              error: result.error,
              verified: false
            });
          }
        } catch (error: any) {
          return reply.status(500).send({
            success: false,
            error: error.message
          });
        }
      },
    });

    // Save user payout settings
    app.route({
      method: "POST",
      url: "/startbutton/payout-settings",
      schema: savePayoutSettingsSchema(),
      preHandler: [authorizeHooks.authorizeHook],
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const { data: payoutSettings } = req.body as { data: any };
          
          console.log('Saving payout settings for user:', userId);
          console.log('Payout settings:', JSON.stringify(payoutSettings, null, 2));
          
          // Load user
          const user = await entityManager.findOne(User, { 
            where: { id: userId }
          });
          
          if (!user) {
            return reply.status(404).send({
              success: false,
              errors: [{ title: "User not found", detail: "User not found" }]
            });
          }

          // Validate currency and method compatibility
          const payoutMethods = StartButtonPayoutService.getPayoutMethods(payoutSettings.currency);
          if (!payoutMethods.includes(payoutSettings.preferredMethod)) {
            return reply.status(400).send({
              success: false,
              errors: [{
                title: "Invalid payout method",
                detail: `${payoutSettings.preferredMethod} not supported for ${payoutSettings.currency}`
              }]
            });
          }

          // Validate required fields based on method
          if (payoutSettings.preferredMethod === 'bank') {
            if (!payoutSettings.bankDetails?.bankCode || !payoutSettings.bankDetails?.accountNumber) {
              return reply.status(400).send({
                success: false,
                errors: [{
                  title: "Missing bank details",
                  detail: "Bank code and account number are required for bank transfers"
                }]
              });
            }
          } else if (payoutSettings.preferredMethod === 'mobile_money') {
            if (!payoutSettings.mobileMoneyDetails?.MNO || !payoutSettings.mobileMoneyDetails?.msisdn) {
              return reply.status(400).send({
                success: false,
                errors: [{
                  title: "Missing mobile money details",
                  detail: "Mobile operator and phone number are required for mobile money transfers"
                }]
              });
            }
          }

          // Add timestamp to settings
          const settingsWithTimestamp = {
            ...payoutSettings,
            savedAt: new Date().toISOString(),
            version: 1 // for future migrations
          };

          // Save to database with transaction
          await entityManager.transaction(async (transactionManager) => {
            user.startButtonPayoutSettings = settingsWithTimestamp;
            user.startButtonPayoutEnabled = true;
            user.updatedAt = new Date(); // Ensure updatedAt is set
            
            const savedUser = await transactionManager.save(User, user);
            console.log('User saved successfully:', savedUser.id);
            console.log('Saved settings:', JSON.stringify(savedUser.startButtonPayoutSettings, null, 2));
          });

          // Verify the save worked by reloading the user
          const verifyUser = await entityManager.findOne(User, { 
            where: { id: userId },
            select: ['id', 'startButtonPayoutSettings', 'startButtonPayoutEnabled']
          });

          if (!verifyUser?.startButtonPayoutSettings) {
            console.error('Settings were not saved properly');
            return reply.status(500).send({
              success: false,
              error: "Settings could not be saved. Please try again."
            });
          }

          return reply.status(200).send({
            success: true,
            message: "Payout settings saved successfully",
            data: {
              settings: verifyUser.startButtonPayoutSettings,
              enabled: verifyUser.startButtonPayoutEnabled
            }
          });
        } catch (error: any) {
          console.error('Error saving payout settings:', error);
          return reply.status(500).send({
            success: false,
            error: error.message || "Failed to save payout settings"
          });
        }
      },
    });

    // Get user payout settings
    app.route({
      method: "GET",
      url: "/startbutton/payout-settings",
      schema: getPayoutSettingsSchema(),
      preHandler: [authorizeHooks.authorizeHook],
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          
          const user = await entityManager.findOne(User, { 
            where: { id: userId },
            select: ['id', 'startButtonPayoutSettings', 'startButtonPayoutEnabled', 'country']
          });
          
          if (!user) {
            return reply.status(404).send({
              errors: [{ title: "User not found", detail: "User not found" }]
            });
          }

          const countryData = user.country as any;
          const userCurrency = getUserCurrencyFromCountry(countryData?.isoCode);
          const payoutMethods = StartButtonPayoutService.getPayoutMethods(userCurrency);
          const mobileMoneyOperators = StartButtonPayoutService.getMobileMoneyOperators(userCurrency, countryData?.name);

          return reply.status(200).send({
            success: true,
            data: {
              settings: user.startButtonPayoutSettings,
              enabled: user.startButtonPayoutEnabled || false,
              availableMethods: payoutMethods,
              mobileMoneyOperators: mobileMoneyOperators.operators,
              userCurrency,
              userCountry: countryData?.name
            }
          });
        } catch (error: any) {
          return reply.status(500).send({
            success: false,
            error: error.message
          });
        }
      },
    });

    // Get mobile money operators
    app.route({
      method: "GET",
      url: "/startbutton/mobile-operators/:currency",
      schema: getMobileOperatorsSchema(),
      handler: async (req, reply) => {
        try {
          const { currency } = req.params as { currency: string };
          const { country } = req.query as { country?: string };
          
          const operators = StartButtonPayoutService.getMobileMoneyOperators(currency.toUpperCase(), country);
          
          return reply.status(200).send({
            success: true,
            data: {
              operators: operators.operators,
              supported: operators.supported,
              currency: currency.toUpperCase()
            }
          });
        } catch (error: any) {
          return reply.status(500).send({
            success: false,
            error: error.message
          });
        }
      },
    });

    // Get wallet balances - NEW IMPLEMENTATION
    app.route({
      method: "GET",
      url: "/startbutton/wallet-balances",
      schema: getWalletBalanceSchema(),
      preHandler: [authorizeHooks.authorizeHook],
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          
          // Get user's currency from their country
          const user = await entityManager.findOne(User, { 
            where: { id: userId },
            select: ['id', 'country']
          });
          
          if (!user) {
            return reply.status(404).send({
              success: false,
              error: "User not found"
            });
          }

          const countryData = user.country as any;
          const userCurrency = getUserCurrencyFromCountry(countryData?.isoCode);
          
          // Get wallet balance from StartButton
          const result = await StartButtonPayoutService.getWalletBalance(userCurrency);
          
          if (result.success) {
            return reply.status(200).send({
              success: true,
              message: "Wallet balances retrieved successfully",
              data: result.balances
            });
          } else {
            return reply.status(400).send({
              success: false,
              error: result.error || "Failed to fetch wallet balances"
            });
          }
        } catch (error: any) {
          console.error('Error fetching wallet balances:', error);
          return reply.status(500).send({
            success: false,
            error: error.message || "Failed to fetch wallet balances"
          });
        }
      },
    });

    // Get wallet transaction history - NEW IMPLEMENTATION
    app.route({
      method: "GET",
      url: "/startbutton/wallet-transactions",
      schema: getWalletTransactionsSchema(),
      preHandler: [authorizeHooks.authorizeHook],
      handler: async (req, reply) => {
        try {
          const userId = req.authorizedUserId;
          const { page = 1, limit = 10, currency } = req.query as { 
            page?: number; 
            limit?: number; 
            currency?: string; 
          };
          
          // Get user's currency if not provided
          let targetCurrency = currency;
          if (!targetCurrency) {
            const user = await entityManager.findOne(User, { 
              where: { id: userId },
              select: ['id', 'country']
            });
            
            if (!user) {
              return reply.status(404).send({
                success: false,
                error: "User not found"
              });
            }

            const countryData = user.country as any;
            targetCurrency = getUserCurrencyFromCountry(countryData?.isoCode);
          }
          
          // Get transactions from StartButton
          const result = await StartButtonPayoutService.getWalletTransactions(
            targetCurrency,
            page,
            limit
          );
          
          if (result.success) {
            return reply.status(200).send({
              success: true,
              message: "Wallet transactions retrieved successfully",
              data: result.transactions,
              pagination: result.pagination
            });
          } else {
            return reply.status(400).send({
              success: false,
              error: result.error || "Failed to fetch wallet transactions"
            });
          }
        } catch (error: any) {
          console.error('Error fetching wallet transactions:', error);
          return reply.status(500).send({
            success: false,
            error: error.message || "Failed to fetch wallet transactions"
          });
        }
      },
    });
  
  };
}

// Helper function to map country to currency
function getUserCurrencyFromCountry(countryCode?: string): string {
  const countryToCurrency = {
    'NG': 'NGN',
    'GH': 'GHS',
    'ZA': 'ZAR',
    'KE': 'KES',
    'UG': 'UGX',
    'RW': 'RWF',
    'TZ': 'TZS',
    'ZM': 'ZMW',
    'CI': 'XOF'
  };
  
  return countryToCurrency[countryCode || ''] || 'USD';
}

// Schema definitions
function getBanksSchema() {
  return {
    summary: "Get banks for currency",
    tags: ["startbutton"],
    params: {
      type: "object",
      properties: {
        currency: { type: "string", enum: ["NGN", "GHS", "ZAR", "KES", "UGX", "RWF", "TZS", "ZMW", "XOF"] }
      },
      required: ["currency"]
    },
    querystring: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["bank", "mobile_money"], default: "bank" },
        countryCode: { type: "string" }
      }
    }
  };
}

function verifyAccountSchema() {
  return {
    summary: "Verify account name",
    tags: ["startbutton"],
    querystring: {
      type: "object",
      properties: {
        bankCode: { type: "string" },
        accountNumber: { type: "string" },
        countryCode: { type: "string" }
      },
      required: ["bankCode", "accountNumber", "countryCode"]
    }
  };
}

function savePayoutSettingsSchema() {
  return {
    summary: "Save payout settings",
    tags: ["startbutton"],
    body: {
      type: "object",
      properties: {
        data: {
          type: "object",
          properties: {
            preferredMethod: { type: "string", enum: ["bank", "mobile_money"] },
            currency: { type: "string" },
            country: { type: "string" },
            bankDetails: {
              type: "object",
              properties: {
                bankCode: { type: "string" },
                accountNumber: { type: "string" },
                accountName: { type: "string" },
                verified: { type: "boolean" }
              }
            },
            mobileMoneyDetails: {
              type: "object", 
              properties: {
                MNO: { type: "string" },
                msisdn: { type: "string" },
                recipientFirstName: { type: "string" },
                recipientLastName: { type: "string" },
                verified: { type: "boolean" }
              }
            }
          },
          required: ["preferredMethod", "currency", "country"]
        }
      },
      required: ["data"]
    }
  };
}

function getPayoutSettingsSchema() {
  return {
    summary: "Get user payout settings",
    tags: ["startbutton"]
  };
}

function getMobileOperatorsSchema() {
  return {
    summary: "Get mobile money operators",
    tags: ["startbutton"],
    params: {
      type: "object",
      properties: {
        currency: { type: "string" }
      },
      required: ["currency"]
    },
    querystring: {
      type: "object",
      properties: {
        country: { type: "string" }
      }
    }
  };
}

function getWalletBalanceSchema() {
  return {
    summary: "Get wallet balances for user's currency",
    tags: ["startbutton"],
    response: {
      200: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                currency: { type: "string" },
                availableBalance: { type: "number" },
                ledgerBalance: { type: "number" },
                pendingBalance: { type: "number" },
                lastUpdated: { type: "string", format: "date-time" }
              }
            }
          }
        }
      }
    }
  };
}

function getWalletTransactionsSchema() {
  return {
    summary: "Get wallet transaction history",
    tags: ["startbutton"],
    querystring: {
      type: "object",
      properties: {
        page: { type: "number", default: 1, minimum: 1 },
        limit: { type: "number", default: 10, minimum: 1, maximum: 100 },
        currency: { type: "string" }
      }
    },
    response: {
      200: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                type: { type: "string" },
                amount: { type: "number" },
                currency: { type: "string" },
                status: { type: "string" },
                description: { type: "string" },
                createdAt: { type: "string", format: "date-time" },
                reference: { type: "string" }
              }
            }
          },
          pagination: {
            type: "object",
            properties: {
              page: { type: "number" },
              limit: { type: "number" },
              total: { type: "number" },
              totalPages: { type: "number" }
            }
          }
        }
      }
    }
  };
}