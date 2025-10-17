import { EntityManager } from 'typeorm'
import {
  PAYMENT_AND_DISPUTE_STATE,
  PaymentAndDispute,
} from '../../database/entity/PaymentAndDispute'
import { findOneOrFailMilestone } from './findMilestone'
import { Milestone, MILESTONE_STATE } from '../../database/entity/Milestone'

type PayMilestoneArgs = {
  hasDeliveredReportsAndCertifications: string
  satisfiedWithMilestone: string
  fullPaymentReleased: string
  amount?: string
  isCompleted: string
  hasWorkChecked: string
}

export function payMilestone({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    milestoneId,
    payload,
    state,
    paymentAndDisputeId,
  }: {
    paymentAndDisputeId: string | null
    milestoneId: string
    payload: PayMilestoneArgs
    state:
      | PAYMENT_AND_DISPUTE_STATE.PARTIAL
      | PAYMENT_AND_DISPUTE_STATE.COMPLETED
  }) => {
    const PaymentAndDisputeRepo = entityManager.getRepository(PaymentAndDispute)
    const MilestoneRepo = entityManager.getRepository(Milestone)

    const updatedState =
      state === PAYMENT_AND_DISPUTE_STATE.PARTIAL
        ? MILESTONE_STATE.PARTIAL
        : MILESTONE_STATE.COMPLETED

    await MilestoneRepo.update({ id: milestoneId }, { state: updatedState })

    if (paymentAndDisputeId) {
      await PaymentAndDisputeRepo.update(
        { id: paymentAndDisputeId, milestoneId },
        {
          ...payload,
          state,
        }
      )
    } else {
      await PaymentAndDisputeRepo.create({
        ...payload,
        state,
        milestoneId,
      })
    }

    const milestone = await findOneOrFailMilestone({ entityManager })({
      milestoneId,
    })
    return milestone
  }
}

export function requestPaymentForMilestone({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({ milestoneId }: { milestoneId: string }) => {
    const MilestoneRepo = entityManager.getRepository(Milestone)
    await MilestoneRepo.update(
      { id: milestoneId },
      { state: MILESTONE_STATE.PAYMENT_REQUESTED }
    )
    const milestone = await findOneOrFailMilestone({ entityManager })({
      milestoneId,
    })
    return milestone
  }
}
