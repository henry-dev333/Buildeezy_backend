import { EntityManager } from "typeorm";
import StripeService from "../stripe/stripe.service";
import { StartButtonService } from "../startbutton/startbutton.service";
import { STARTBUTTON_SUPPORTED_CURRENCIES } from "../startbutton/dto/startbutton.dto";
import { User } from "../../database/entity/User";
import { Catalogue } from "../../database/entity/Catalogue";
import { CatalogueOrder } from "../../database/entity/CatalogueOrder";

export class CataloguePaymentService {
  // 🔹 Calculate subtotal, service fee & total
  static calculateCatalogueFee(items: { price: number; quantity: number }[]) {
    if (!items || items.length === 0) throw new Error("No items provided");

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const serviceFee = Math.round((subtotal * 0.029 + 0.3) * 100) / 100 // Rounded to 2 decimals
    const total = Math.round((subtotal + serviceFee) * 100) / 100;
    return { subtotal, serviceFee, total };
  }

  // 🔹 Get user country/currency safely
  static async getUserCountryInfo(entityManager: EntityManager, userId: number) {
    const user = await entityManager.getRepository(User).findOne({
      where: { id: userId },
    });

    if (user?.country) {
      return {
        country: user.country,
        currency: (user.country as any).currency || "USD",
        phoneCode: (user.country as any).phoneCode || "+1",
      };
    }

    return { country: null, currency: "USD", phoneCode: "+1" };
  }

  // 🔹 Request payment (create order + checkout)
  static async requestCataloguePayment(
    entityManager: EntityManager,
    items: { id: string; price: number; quantity: number }[],
    paymentMethodProvider: string,
    userId: number,
    currency?: string,
    redirectUrl?: string // <-- support custom redirect URL
  ) {
    const { subtotal, serviceFee, total } = this.calculateCatalogueFee(items);
    console.log("Calculated Fees:", { subtotal, serviceFee, total });
    const user = await entityManager.getRepository(User).findOne({
      where: { id: userId },
      select: ["id", "email"],
    });
    console.log("User Info:", user);
    if (!user) throw new Error("User not found");

    if (!currency) {
      console.log("No currency provided, fetching user country info");
      const info = await this.getUserCountryInfo(entityManager, userId);
      currency = info.currency || "USD";
    }
    console.log("Using currency:", currency);

    // Normalize currency to lowercase for consistency
    currency = currency.toLowerCase();

    const order = new CatalogueOrder();
    order.user = user;
    console.log("Catalogue Info:", order.catalogue);
    console.log("Catalogue Info:", items);
    console.log("Catalogue Info1:", items[0].id)
    order.catalogue = await entityManager.findOne(Catalogue, {
      where: { id: items[0].id as any },
    });
    console.log("Catalogue Info2:", order.catalogue);
    order.items = items;
    order.totalAmount = total;
    order.paymentStatus = "unpaid";
    order.paymentMethodProvider = paymentMethodProvider;

    await entityManager.save(CatalogueOrder, order);

    console.log("Created Order:", order);
    // Set fallback redirect URLs
    const successUrl =
      redirectUrl || `${process.env.FRONTEND_URL}/catalogue/checkout-success/catalogue/${order.id}`;

    const cancelUrl =
      `${process.env.FRONTEND_URL}/catalogue?orderId=${order.id}`;

    if (paymentMethodProvider === "stripe") {
      const checkout = await StripeService.createCheckoutLink({
        amount: subtotal,
        serviceCharge: serviceFee,
        currency,
        successUrl,
        cancelUrl,
        metadata: { orderId: order.id, userId },
        email: user.email,
      });
    
      order.paymentDetailRequest = checkout;
      order.paymentId = checkout.id;
    } else if (paymentMethodProvider === "startbutton") {
      const reference = `cat_sb_${Date.now()}`;
      const startButtonPayment = await StartButtonService.initializePayment({
        amount: Math.round(total * 100), // cents
        currency,
        email: user.email,
        reference,
        metadata: { orderId: order.id, userId },
        redirectUrl: successUrl,
        webhookUrl: `${process.env.BACKEND_URL}/startbutton-webhook`,
      });
      order.paymentDetailRequest = startButtonPayment.data;
      order.paymentId = reference;
    } else {
      throw new Error(`Unsupported payment provider: ${paymentMethodProvider}`);
    }

    await entityManager.save(CatalogueOrder, order);

    return {
      success: true,
      orderId: order.id,
      paymentDetailRequest: order.paymentDetailRequest,
    };
  }

  // 🔹 Confirm payment (used after webhook or redirect)
  static async confirmCataloguePayment(entityManager: EntityManager, orderId: string, userId: number) {
    console.log("Confirming payment for orderId:", orderId, "userId:", userId);
    const orderRepo = entityManager.getRepository(CatalogueOrder);

    // Find the catalogue order by orderId and ensure it is found
    // Also load the user relation so we can verify ownership
    const order = await orderRepo.findOne({ where: { id: orderId }, relations: ["catalogue", "user"] });

    if (!order) {
      console.error(`Order not found when confirming payment. orderId=${orderId}`);
      throw new Error(`Order with ID ${orderId} not found`);
    }

    // Normalize types for comparison
    const numericOrderUserId = Number(order.user?.id);
    const numericUserId = Number(userId);
    console.log("Order owner id:", order.user?.id, "(numeric:", numericOrderUserId, ")", "requesting userId:", userId, "(numeric:", numericUserId, ")");

    // Ensure that the logged-in user is the one who created the order
    if (!Number.isFinite(numericOrderUserId) || numericOrderUserId !== numericUserId) {
      console.error("Unauthorized confirm attempt", { orderId, numericOrderUserId, numericUserId });
      throw new Error("You are not authorized to confirm this payment");
    }

    // Default external status
    let externalStatus: string = "unpaid";

    try {
      // Handle different payment providers
      if (order.paymentMethodProvider === "stripe") {
        // Assuming StripeService is correctly set up to handle checkout session
        const session = await StripeService.handleCheckoutSession(order.paymentId);
        externalStatus = session.paymentStatus;  // Possible values: "paid", "unpaid"
      } else if (order.paymentMethodProvider === "startbutton") {
        // Assuming StartButtonService is correctly set up to verify the payment
        const verification = await StartButtonService.verifyPayment(order.paymentId);
        externalStatus = verification.success ? "paid" : "unpaid";
      } else {
        throw new Error("Unsupported payment method provider");
      }
    } catch (error) {
      // Log error for better debugging and throw a user-friendly message
      console.error("Error verifying payment status:", error);
      throw new Error("Error confirming payment with external payment provider");
    }

    // Normalize the payment status to match expected values
    const validStatuses: Array<"unpaid" | "paid" | "pending"> = ["paid", "pending", "unpaid"];
    const normalizedStatus = externalStatus ? externalStatus.toLowerCase() : "unpaid"; // default to "unpaid" if undefined

    const finalStatus: "unpaid" | "paid" | "pending" =
      validStatuses.includes(normalizedStatus as "unpaid" | "paid" | "pending")
        ? (normalizedStatus as "unpaid" | "paid" | "pending")
        : "unpaid";  // Fallback to "unpaid" if status is invalid

    // Update the order's payment status and save it (No need to update paymentConfirmedAt anymore)
    order.paymentStatus = finalStatus;

    await orderRepo.save(order);

    // Return a success response with the updated payment status
    return {
      success: true,
      message: `Payment status for order ${orderId} confirmed as ${order.paymentStatus}`,
      paymentStatus: order.paymentStatus,
      data: { orderId, paymentStatus: order.paymentStatus }
    };
  }






  // 🔹 Check order/payment status
  static async checkCataloguePaymentStatus(entityManager: EntityManager, orderId: string) {
    const order = await entityManager.getRepository(CatalogueOrder).findOne({
      where: { id: orderId },
    });
    if (!order) throw new Error("Order not found");

    return {
      success: true,
      paymentStatus: order.paymentStatus,
      order,
    };
  }

  // 🔹 Available payment methods
  static async getAvailablePaymentMethods(entityManager: EntityManager, userId: number) {
    const info = await this.getUserCountryInfo(entityManager, userId);

    return {
      stripe: { available: true, currency: "USD" },
      startbutton: {
        available: STARTBUTTON_SUPPORTED_CURRENCIES[info.currency]?.supported || false,
        currency: info.currency,
      },
    };
  }
}
