import { PastClients } from '../../database/entity/PastClients'
import { buildContentUrl } from './urls'
export { buildPastClinetsResource, buildDocumentsResource }

function buildPastClinetsResource(pastClients: PastClients[]) {
  if (!pastClients || !Array.isArray(pastClients)) {
    return []
  }

  return pastClients.map((pastClient) => {
    if (pastClient.job) {
      const { author, documents, id, rating } = pastClient.job
      return {
        id: author.id,
        name: author?.firstName + ' ' + author?.lastName,
        email: author?.email,
        phoneNumber: author?.phoneNumber,
        jobId: id,
        rating: rating
          ? {
              id: rating.id,
              jobCompletionRating: rating.quality,
              jobTimelinessRating: rating.costing,
              serviceFeedbackPositive: rating.timelineMeeetings,
              serviceFeedbackNegative: rating.experince,
              likes: rating.likes,
              dislikes: rating.dislikes,
            }
          : null,
        document:
          documents && documents.length
            ? buildDocumentsResource(documents)
            : null,
      }
    } else {
      return {
        id: pastClient.id,
        name: pastClient.name,
        email: pastClient.email,
        phoneNumber: pastClient.phoneNumber,
        document:
          pastClient.document && pastClient.document.length
            ? buildDocumentsResource(pastClient.document)
            : null,
      }
    }
  })
}

function buildDocumentsResource(documents: string[]) {
  if (!documents || !Array.isArray(documents)) {
    return []
  }

  return documents.map((document) => {
    return buildContentUrl({ key: document })
  })
}