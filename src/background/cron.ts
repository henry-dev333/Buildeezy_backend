import cron from 'node-cron'
import { EntityManager } from 'typeorm'
import { processExpiredInvitations } from '../routes/bidInvitations/rejectBidInvitation/autoRejectBidInvitation.ctrl'
import { FirebaseMessaging } from '../domain/Notification/sendNotification'

export function setupCronJobs({ entityManager, firebaseMessaging }: {
  entityManager: EntityManager
  firebaseMessaging: FirebaseMessaging
}) {
  // Run every day at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('Processing expired bid invitations...')
    await processExpiredInvitations({ entityManager, firebaseMessaging })
  })
}
