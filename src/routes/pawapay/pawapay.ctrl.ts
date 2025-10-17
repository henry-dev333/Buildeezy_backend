import { FastifyInstance } from "fastify";
import {
  requestDepositSchema,
  requestPaymentPageSchema,
  requestPayoutSchema,
  requestRefundSchema,
} from "./docs/pawapay.schema";
import { EntityManager } from "typeorm";
import { PawapayService } from "../../domain/pawapay/pawapay.service";
import {
  PawapayDepositDto,
  PawapayPaymentPageDto,
  PawapayPayoutDto,
  PawapayRefundDto,
} from "../../domain/pawapay/dto/pawapay.dto";

export { registerPawapayController };

function registerPawapayController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // Request Deposit endpoint
    app.typedRoute({
      method: "POST",
      url: "/pawapay/request-deposit",
      schema: requestDepositSchema(),
      handler: async (req, reply) => {
        try {
          const pawapayDepositDto: PawapayDepositDto = req.body;
          await PawapayService.requestDeposit(pawapayDepositDto);
          reply.status(201).send({
            message: "Deposit requested successfully",
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error requesting deposit",
            message: err.message,
          });
        }
      },
    });

    app.typedRoute({
      method: "POST",
      url: "/pawapay/request-payment-page",
      schema: requestPaymentPageSchema(),
      handler: async (req, reply) => {
        try {
          const pawapayDepositDto: PawapayPaymentPageDto = req.body;
          const paymentPage = await PawapayService.requestDepositPaymentPage(
            pawapayDepositDto
          );
          reply.status(201).send({
            message: "Deposit requested successfully",
            data: paymentPage,
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error requesting deposit",
            message: err.message,
          });
        }
      },
    });

    // Request Payout endpoint
    app.typedRoute({
      method: "POST",
      url: "/pawapay/request-payout",
      schema: requestPayoutSchema(),
      handler: async (req, reply) => {
        try {
          const pawapayPayoutDto: PawapayPayoutDto = req.body;
          await PawapayService.requestPayout(pawapayPayoutDto);
          reply.status(201).send({
            message: "Payout requested successfully",
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error requesting payout",
            message: err.message,
          });
        }
      },
    });

    // Request Refund endpoint
    app.typedRoute({
      method: "POST",
      url: "/pawapay/request-refund",
      schema: requestRefundSchema(),
      handler: async (req, reply) => {
        try {
          const pawapayRefundDto: PawapayRefundDto = req.body;
          await PawapayService.requestRefund(pawapayRefundDto);
          reply.status(201).send({
            message: "Refund requested successfully",
          });
        } catch (err) {
          reply.status(500).send({
            error: "Error requesting refund",
            message: err.message,
          });
        }
      },
    });
  };
}
