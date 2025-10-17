import { EntityManager } from 'typeorm'
import {
  PAYMENT_AND_DISPUTE_STATE,
  PaymentAndDispute,
} from '../../database/entity/PaymentAndDispute'
import { findOneOrFailMilestone } from './findMilestone'
import { Milestone, MILESTONE_STATE } from '../../database/entity/Milestone'

type RaiseDisputeArgs = {
  sourceOfQuery: string
  resolutionOptions: string
  optionsDiscussed: string
  compromiseAreas: string
  nonCompromisableItems: string
  rectificationProcedureAgreed: string
  anyUnmovableDeadlines: string
  statement: string
  documents?: string[]
}

export function raiseDispute({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    milestoneId,
    payload,
    payandDisputedId,
  }: {
    payandDisputedId: string | null
    milestoneId: string
    payload: RaiseDisputeArgs
  }) => {
    const PaymentAndDisputeRepo = entityManager.getRepository(PaymentAndDispute)
    const MilestoneRepo = entityManager.getRepository(Milestone)

    await MilestoneRepo.update(
      { id: milestoneId },
      { state: MILESTONE_STATE.DISPUTED }
    )

    if (payandDisputedId) {
      await PaymentAndDisputeRepo.update(
        { id: payandDisputedId, milestoneId },
        {
          ...payload,
          state: PAYMENT_AND_DISPUTE_STATE.DISPUTED,
        }
      )
    } else {
      await PaymentAndDisputeRepo.insert({
        ...payload,
        state: PAYMENT_AND_DISPUTE_STATE.DISPUTED,
        milestoneId,
      })
    }

    const milestone = await findOneOrFailMilestone({ entityManager })({
      milestoneId,
    })
    return milestone
  }
}
