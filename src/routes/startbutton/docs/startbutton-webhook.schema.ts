import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function startButtonWebhookSchema() {
  return {
    tags: ["startbutton"],
    description: "StartButton webhook endpoint for payment notifications",
    headers: {
      type: "object",
      properties: {
        "x-startbutton-signature": {
          type: "string",
          description: "StartButton webhook signature for verification"
        },
        "content-type": {
          type: "string",
          enum: ["application/json"]
        }
      },
      additionalProperties: true
    },
    body: jsonApi.object({
      properties: {
        event: {
          type: "string",
          enum: [
            "transaction.successful",
            "transaction.failed", 
            "transaction.pending",
            "transaction.initiated"
          ],
          description: "Type of transaction event"
        },
        data: jsonApi.object({
          properties: {
            reference: {
              type: "string",
              description: "Transaction reference"
            },
            amount: {
              type: "number",
              description: "Transaction amount in fractional units (cents)"
            },
            currency: {
              type: "string",
              description: "Transaction currency code"
            },
            status: {
              type: "string",
              enum: [
                "initiated",
                "pending", 
                "verified",
                "successful",
                "failed",
                "abandoned"
              ],
              description: "Current transaction status"
            },
            metadata: {
              type: "object",
              additionalProperties: true,
              description: "Custom metadata passed during initialization"
            },
            createdAt: {
              type: "string",
              description: "Transaction creation timestamp"
            },
            updatedAt: {
              type: "string",
              description: "Transaction last update timestamp"
            }
          },
          required: ["reference", "amount", "currency", "status", "createdAt"]
        }),
        signature: {
          type: "string",
          description: "Webhook signature for verification"
        },
        timestamp: {
          type: "string",
          description: "Webhook timestamp"
        }
      },
      required: ["event", "data"]
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          received: { type: "boolean" }
        },
        required: ["success", "message", "received"]
      } as const),
      400: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" }
        },
        required: ["success", "error", "message"]
      } as const),
      500: jsonApi.object({
        properties: {
          success: { type: "boolean", enum: [false] },
          error: { type: "string" },
          message: { type: "string" }
        },
        required: ["success", "error", "message"]
      } as const)
    }
  };
}