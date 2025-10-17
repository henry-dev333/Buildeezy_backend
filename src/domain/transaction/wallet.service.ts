import { EntityManager } from 'typeorm';
import { Transaction, ReferenceType } from '../../database/entity/Transaction';
import { Milestone, MILESTONE_STATE } from '../../database/entity/Milestone';
import { Job } from '../../database/entity/Job';
import { Advertisement } from '../../database/entity/Advertisement';
import { Catalogue } from '../../database/entity/Catalogue';
import { MilestoneTransaction, MilestoneTransactionStatus } from '../../database/entity/MilestoneTransaction';

export interface WalletTransactionDTO {
  id: string;
  referenceId: string;
  referenceType: string;
  amount: string;
  paymentReferenceNumber: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WalletTransactionTableDTO {
  date: string;
  project: string;
  quote: string;
  hired: string;
  walletCredit: string;
}

export interface MilestoneTransactionTableDTO {
  milestone: Milestone | null; // Include the Milestone entity for more details if needed
  date: string;
  project: string;
  quote: string;
  hired: string;
  walletCredit: string;
}

export class WalletService {
  static async getWalletSummary(userId: number, entityManager: EntityManager, role: 'client' | 'contractor' | 'specialist' | 'vendor' = 'client') {
    let walletReceipts = 0;
    let walletPayouts = 0;
    let walletBalance = 0;

    // Users who can post jobs (client, contractor, specialist)
    if (['client', 'contractor', 'specialist'].includes(role)) {
      // Pending milestones as job author
      const pendingMilestones = await entityManager.getRepository(Milestone).find({
        where: {
          job: { authorId: userId },
          state: MILESTONE_STATE.PENDING,
        },
        relations: ['job'],
      });
      walletReceipts += pendingMilestones.reduce((sum, milestone) => {
        const amountMatch = milestone.amount ? milestone.amount.match(/\d+(\.\d+)?/) : null;
        const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
        return sum + amount;
      }, 0);

      // Paid milestones as job author (payouts)
      const paidMilestoneTransactions = await entityManager.getRepository(MilestoneTransaction).find({
        where: {
          user: { id: userId },
          status: MilestoneTransactionStatus.PAID,
        },
      });
      walletPayouts += paidMilestoneTransactions.reduce((sum, transaction) => {
        const amountMatch = transaction.amount ? transaction.amount.toString().match(/\d+(\.\d+)?/) : null;
        const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
        return sum + amount;
      }, 0);

      // Balance as job author
      const balanceMilestones = await entityManager.getRepository(Milestone).find({
        where: [
          { job: { authorId: userId }, paymentStatus: 'unpaid' },
          { job: { authorId: userId }, paymentStatus: 'partial' },
        ],
        relations: ['job'],
      });
      for (const m of balanceMilestones) {
        let paidAmount = 0;
        if (m.paymentStatus === 'partial' && m.paymentDetails && m.paymentDetails.paidAmount) {
          const paidAmountMatch = m.paymentDetails.paidAmount ? m.paymentDetails.paidAmount.match(/\d+(\.\d+)?/) : null;
          paidAmount = paidAmountMatch ? parseFloat(paidAmountMatch[0]) : 0;
        }
        const milestoneAmountMatch = m.amount ? m.amount.match(/\d+(\.\d+)?/) : null;
        const milestoneAmount = milestoneAmountMatch ? parseFloat(milestoneAmountMatch[0]) : 0;
        walletBalance += milestoneAmount - paidAmount;
      }
    }

    // Users who can act as contractor (contractor, specialist)
    if (['contractor', 'specialist'].includes(role)) {
      // Paid milestones as recipient (receipts)
      const receivedMilestoneTransactions = await entityManager.getRepository(MilestoneTransaction).find({
        where: {
          recipient: { id: userId },
          status: MilestoneTransactionStatus.PAID,
        },
      });
      walletReceipts += receivedMilestoneTransactions.reduce((sum, transaction) => {
        const amountMatch = transaction.amount ? transaction.amount.toString().match(/\d+(\.\d+)?/) : null;
        const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
        return sum + amount;
      }, 0);

      // Payouts as contractor (should be rare, but included for completeness)
      const paidMilestoneTransactionsAsContractor = await entityManager.getRepository(MilestoneTransaction).find({
        where: {
          user: { id: userId },
          status: MilestoneTransactionStatus.PAID,
        },
      });
      walletPayouts += paidMilestoneTransactionsAsContractor.reduce((sum, transaction) => {
        const amountMatch = transaction.amount ? transaction.amount.toString().match(/\d+(\.\d+)?/) : null;
        const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
        return sum + amount;
      }, 0);

      // Balance as contractor (receipts - payouts)
      walletBalance += receivedMilestoneTransactions.reduce((sum, transaction) => {
        const amountMatch = transaction.amount ? transaction.amount.toString().match(/\d+(\.\d+)?/) : null;
        const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
        return sum + amount;
      }, 0) - paidMilestoneTransactionsAsContractor.reduce((sum, transaction) => {
        const amountMatch = transaction.amount ? transaction.amount.toString().match(/\d+(\.\d+)?/) : null;
        const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
        return sum + amount;
      }, 0);
    }

    // Vendor: no wallet summary logic (returns 0s)

    return {
      receipts: walletReceipts.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
      payouts: walletPayouts.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
      balance: walletBalance.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
    };
  }


  static async getMilestoneTransactionHistory(
    userId: number,
    entityManager: EntityManager,
    page: number = 1,
    pageSize: number = 20
  ): Promise<{
    data: MilestoneTransactionTableDTO[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }> {
    // Use query builder for pagination
    const queryBuilder = entityManager
      .getRepository(MilestoneTransaction)
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.milestone', 'milestone')
      .leftJoinAndSelect('milestone.job', 'job')
      .leftJoinAndSelect('transaction.user', 'user')
      .leftJoinAndSelect('transaction.recipient', 'recipient')
      .where('transaction.user_id = :userId OR transaction.recipient_id = :userId', { userId })
      .orderBy('transaction.createdAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [transactions, total] = await queryBuilder.getManyAndCount();

    const result: MilestoneTransactionTableDTO[] = [];
    for (const t of transactions) {
      const milestone = t.milestone;
      const job = milestone?.job;
      const isPayer = t.user.id === userId;

      let project = job?.title || 'N/A';
      let quote = ''; // As per design
      let hired = 'TBC'; // Default to TBC
      let walletCreditAmount = isPayer ? -Number(t.amount) : Number(t.amount); // Negative for payout, positive for receipt

      if (milestone) {
        switch (milestone.state) {
          case MILESTONE_STATE.ACCEPTED:
          case MILESTONE_STATE.ACTIVE:
          case MILESTONE_STATE.COMPLETED:
            hired = 'Yes';
            break;
          case MILESTONE_STATE.REJECTED:
            hired = 'No';
            break;
          default:
            hired = 'TBC';
            break;
        }
      }

      // Format date as '22 Jan 2024'
      const date = t.createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

      result.push({
        milestone,
        date,
        project,
        quote,
        hired,
        walletCredit: walletCreditAmount.toLocaleString(), // Format as currency
      });
    }
    const totalPages = Math.ceil(total / pageSize);
    return {
      data: result,
      page,
      pageSize,
      total,
      totalPages,
    };
  }

  static async getContractorWalletSummary(contractorId: number, entityManager: EntityManager) {
    // Wallet Receipts: sum of all paid milestones where contractor is the recipient
    const receivedMilestoneTransactions = await entityManager.getRepository(MilestoneTransaction).find({
      where: {
        recipient: { id: contractorId },
        status: MilestoneTransactionStatus.PAID,
      },
    });
    const walletReceipts = receivedMilestoneTransactions.reduce((sum, transaction) => {
      const amountMatch = transaction.amount ? transaction.amount.toString().match(/\d+(\.\d+)?/) : null;
      const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
      return sum + amount;
    }, 0);

    // Wallet Payouts: sum of all payouts made by contractor (if any, usually zero)
    const paidMilestoneTransactions = await entityManager.getRepository(MilestoneTransaction).find({
      where: {
        user: { id: contractorId }, // Where the contractor is the payer
        status: MilestoneTransactionStatus.PAID,
      },
    });
    const walletPayouts = paidMilestoneTransactions.reduce((sum, transaction) => {
      const amountMatch = transaction.amount ? transaction.amount.toString().match(/\d+(\.\d+)?/) : null;
      const amount = amountMatch ? parseFloat(amountMatch[0]) : 0;
      return sum + amount;
    }, 0);

    // Wallet Balance: total received minus payouts (should be receipts for contractor)
    const walletBalance = walletReceipts - walletPayouts;

    return {
      receipts: walletReceipts.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
      payouts: walletPayouts.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
      balance: walletBalance.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
    };
  }

  // static async getTransactionTable(userId: number, entityManager: EntityManager): Promise<WalletTransactionTableDTO[]> {
  //   // Get all transactions for user
  //   const transactions = await entityManager.getRepository(Transaction).find({
  //     where: { user: { id: userId } },
  //     order: { createdAt: 'DESC' },
  //     relations: ['user'],
  //   });

  //   // For each transaction, join related data for project, quote, hired, etc.
  //   const result: WalletTransactionTableDTO[] = [];
  //   for (const t of transactions) {
  //     let project = '';
  //     let quote = 'Basic Plan'; // Placeholder, adjust as needed
  //     let hired = 'TBC';
  //     if (t.referenceType === ReferenceType.MILESTONE) {
  //       const milestone = await entityManager.getRepository(Milestone).findOne({
  //         where: { id: t.referenceId },
  //         relations: ['job'],
  //       });
  //       project = milestone?.job?.title || 'Milestone';
  //       // You can add more logic to get quote/hired from milestone/job/bid
  //     } else if (t.referenceType === ReferenceType.ADS) {
  //       const ad = await entityManager.getRepository(Advertisement).findOne({ where: { id: t.referenceId } });
  //       project = ad?.headline || 'Advertisement';
  //     } else if (t.referenceType === ReferenceType.CATALOG) {
  //       // Catalogue.id is a number, so convert referenceId to number
  //       const catalog = await entityManager.getRepository(Catalogue).findOne({ where: { id: Number(t.referenceId) } });
  //       project = catalog?.title || 'Catalogue';
  //     }
  //     // Format date as '22 Jan 2024'
  //     const date = t.createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  //     result.push({
  //       date,
  //       project,
  //       quote,
  //       hired,
  //       walletCredit: Number(t.amount).toLocaleString(),
  //     });
  //   }
  //   return result;
  // }
}
