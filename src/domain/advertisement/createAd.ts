import { EntityManager } from "typeorm";
import { Advertisement } from "../../database/entity/Advertisement";

export type CreateAdArgs = {
  adType?: string;
  businessName?: string;
  headline?: string;
  description?: string;
  duration?: string;
  expireAt?: Date;
  startAt?: Date;
  audience?: string[];
  professionalType?: string[];
  documents?: string[];
  webinar?: { id: string };
  url?: string;
  logo?: string;
  totalDays?: number;
  totalBudget?: number;
  totalServiceFees?: number;
  banner?: string;
  theme?: string;
  font?: string;
  approach?: string;
  highlightReview?: string;
  callToAction?: string;
  displayOnDashboard?: boolean;
  faq?: {
    id?: number;
    userId?: number;
    question: string;
    answer: string;
    displayOrder: number;
  }[];
};

export function createAd({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    userId,
    payload,
  }: {
    userId: number;
    payload: CreateAdArgs;
  }) => {
    const job = await entityManager.save(Advertisement, {
      authorId: userId,
      paymentMethodProvider: "stripe",
      ...payload,
    });
    return job;
  };
}
