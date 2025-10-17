import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function requestPaymentMilestoneSchema() {
  return {
    summary: "Request payment for milestone",
    description: "Initiate payment request for a milestone",
    tags: ["milestone"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        milestoneId: { type: "string" },
      },
      required: ["milestoneId"],
    } as const),
    body: jsonApi.object({
      properties: {
        data: jsonApi.object({
          properties: {
            paymentMethodProvider: {
              type: "string",
              enum: ["stripe", "paystack", "paystack_mobile_money"],
            },
          },
          required: ["paymentMethodProvider"],
        }),
      },
      required: ["data"],
    }),
    response: {
      200: {
        description: "Milestone payment request created successfully",
        ...jsonApi.object({
          properties: {
            data: jsonApi.object({
              properties: {
                success: { type: "boolean" },
                message: { type: "string" },
                paymentDetailRequest: { type: "object" },
                paymentMethodProvider: {
                  type: "string",
                },
                milestone: { type: "object" },
              },
              required: ["success", "message"],
            } as const),
          },
          required: ["data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}

export function confirmPaymentSchema() {
  return {
    summary: "Confirm payment for milestone",
    description: "Confirm payment for a milestone",
    tags: ["milestone"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        milestoneId: { type: "string" },
      },
      required: ["milestoneId"],
    } as const),
    response: {
      200: {
        description: "Milestone payment confirmed successfully",
        ...jsonApi.object({
          properties: {
            data: jsonApi.object({
              properties: {
                success: { type: "boolean" },
                message: { type: "string" },
                milestone: { type: "object" },
              },
              required: ["success", "message", "milestone"],
            } as const),
          },
          required: ["data"],
        } as const),
      },
      400: jsonApi.errorResponceWithDynamiceMessage(),
    } as const,
  };
}
