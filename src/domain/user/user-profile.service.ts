import { EntityManager } from "typeorm";
import { User } from "../../database/entity/User";
import { PaystackService } from "../paystack/paystack.service";

export class UserProfileService {
  
  // Setup Paystack recipient for user (for receiving payouts)
  static async setupPaystackRecipient(
    entityManager: EntityManager,
    userId: number,
    bankDetails: {
      bank_code: string;
      account_number: string;
      account_name?: string;
    }
  ) {
    try {
      const user = await entityManager.findOne(User, {
        where: { id: userId },
      });

      if (!user) {
        throw new Error("User not found");
      }

      // Resolve account to verify details
      const accountVerification = await PaystackService.resolveAccountNumber(
        bankDetails.account_number,
        bankDetails.bank_code
      );

      if (!accountVerification.status) {
        throw new Error("Invalid bank account details");
      }

      // Create transfer recipient
      const recipientData = {
        type: "nuban",
        name: accountVerification.data.account_name,
        account_number: bankDetails.account_number,
        bank_code: bankDetails.bank_code,
        currency: "NGN",
        metadata: {
          userId: userId,
          email: user.email,
        },
      };

      const recipient = await PaystackService.createTransferRecipient(recipientData);

      if (recipient.status && recipient.data) {
        // Update user with recipient details
        user.paystackRecipientCode = recipient.data.recipient_code;
        user.accountNumber = bankDetails.account_number;
        user.bankCode = bankDetails.bank_code;
        user.accountName = accountVerification.data.account_name;
        
        await entityManager.save(User, user);

        return {
          success: true,
          message: "Paystack recipient setup successful",
          recipientCode: recipient.data.recipient_code,
          accountName: accountVerification.data.account_name,
        };
      }

      throw new Error("Failed to create Paystack recipient");
    } catch (err) {
      console.error("Error setting up Paystack recipient:", err);
      throw new Error("Failed to setup Paystack recipient: " + err.message);
    }
  }

  // Get user's payment methods
  static async getUserPaymentMethods(
    entityManager: EntityManager,
    userId: number
  ): Promise<{
    stripe: {
      accountId: string | null;
      customerId: string | null;
    };
    paystack: {
      customerId: string | null;
      recipientCode: string | null;
      subaccountCode: string | null;
      bankDetails: {
        bankName: string | null;
        bankCode: string | null;
        accountNumber: string | null;
        accountName: string | null;
      };
    };
  }> {
    try {
      const user = await entityManager.findOne(User, {
        where: { id: userId },
        select: [
          "id",
          "stripeAccountId",
          "paystackCustomerId", 
          "paystackRecipientCode",
          "paystackSubaccountCode",
          "bankName",
          "bankCode",
          "accountNumber",
          "accountName",
        ],
      });

      if (!user) {
        throw new Error("User not found");
      }

      return {
        stripe: {
          accountId: user.stripeAccountId || null,
          customerId: user.stripeAccountId ? "stripe_customer" : null, // Placeholder
        },
        paystack: {
          customerId: user.paystackCustomerId || null,
          recipientCode: user.paystackRecipientCode || null,
          subaccountCode: user.paystackSubaccountCode || null,
          bankDetails: {
            bankName: user.bankName || null,
            bankCode: user.bankCode || null,
            accountNumber: user.accountNumber || null,
            accountName: user.accountName || null,
          },
        },
      };
    } catch (err) {
      console.error("Error fetching user payment methods:", err);
      throw new Error("Failed to fetch payment methods: " + err.message);
    }
  }

  // Update user bank details
  static async updateUserBankDetails(
    entityManager: EntityManager,
    userId: number,
    bankDetails: {
      bank_name: string;
      bank_code: string;
      account_number: string;
    }
  ) {
    try {
      const user = await entityManager.findOne(User, {
        where: { id: userId },
      });

      if (!user) {
        throw new Error("User not found");
      }

      // Verify account details first
      const accountVerification = await PaystackService.resolveAccountNumber(
        bankDetails.account_number,
        bankDetails.bank_code
      );

      if (!accountVerification.status) {
        throw new Error("Invalid bank account details");
      }

      // Update user bank details
      user.bankName = bankDetails.bank_name;
      user.bankCode = bankDetails.bank_code;
      user.accountNumber = bankDetails.account_number;
      user.accountName = accountVerification.data.account_name;

      await entityManager.save(User, user);

      return {
        success: true,
        message: "Bank details updated successfully",
        accountName: accountVerification.data.account_name,
      };
    } catch (err) {
      console.error("Error updating bank details:", err);
      throw new Error("Failed to update bank details: " + err.message);
    }
  }

  // Create Paystack subaccount for marketplace functionality
  static async createPaystackSubaccount(
    entityManager: EntityManager,
    userId: number,
    subaccountData: {
      business_name: string;
      settlement_bank: string;
      account_number: string;
      percentage_charge: number;
    }
  ) {
    try {
      const user = await entityManager.findOne(User, {
        where: { id: userId },
      });

      if (!user) {
        throw new Error("User not found");
      }

      const subaccountPayload = {
        ...subaccountData,
        primary_contact_email: user.email,
        primary_contact_name: `${user.firstName} ${user.lastName || ""}`.trim(),
        primary_contact_phone: user.phoneNumber,
        metadata: {
          userId: userId,
        },
      };

      const subaccount = await PaystackService.createSubaccount(subaccountPayload);

      if (subaccount.status && subaccount.data) {
        user.paystackSubaccountCode = subaccount.data.subaccount_code;
        await entityManager.save(User, user);

        return {
          success: true,
          message: "Subaccount created successfully",
          subaccountCode: subaccount.data.subaccount_code,
        };
      }

      throw new Error("Failed to create subaccount");
    } catch (err) {
      console.error("Error creating subaccount:", err);
      throw new Error("Failed to create subaccount: " + err.message);
    }
  }
}