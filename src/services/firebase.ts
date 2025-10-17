import firebaseAdmin from 'firebase-admin'
import { config } from '../domain/token/key'

export { firebaseMessagingFactory }

function firebaseMessagingFactory() {
  const firebase = firebaseAdmin.initializeApp({
    credential: firebaseAdmin.credential.cert({
      clientEmail: config.firebaseClientEmail,
      privateKey: config.firebasePrivateKey,
      projectId: config.firebaseProjectId,
    }),
  })

  return firebase.messaging()
}
