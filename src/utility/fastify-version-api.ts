import { FastifyPluginCallback } from 'fastify'
import fp from 'fastify-plugin'
import { ConstraintStrategy, Handler, HTTPVersion } from 'find-my-way'

export {
  fastifyVersionedApi,
  createVersionConstraint,
  VERSIONING_HEADER_NAME,
  ACCEPTED_VERSIONS_HEADER_NAME,
}

type FastifyVersionedApiOptions = {
  acceptedVersions: string[]
}

const httpUpgradeNeededStatusCode = 426
const versionNamingRegex = /^[0-9]+\.[0-9]+/

const VERSIONING_HEADER_NAME = 'X-Api-Version'
const ACCEPTED_VERSIONS_HEADER_NAME = 'X-Api-Version-Accept'

function createFastifyVersionedApi(): FastifyPluginCallback<FastifyVersionedApiOptions> {
  return (app, { acceptedVersions }, done) => {
    validateAcceptedVersions(acceptedVersions)

    app.addHook('onRequest', async (request, reply) => {
      const versioningHeaderValue =
        request.headers[VERSIONING_HEADER_NAME.toLowerCase()]

      reply.header(ACCEPTED_VERSIONS_HEADER_NAME, acceptedVersions.join(','))

      if (typeof versioningHeaderValue !== 'string') {
        reply.status(httpUpgradeNeededStatusCode)

        return reply.send({
          errors: [
            {
              title: 'Missing version header',
              detail: `API version not specified in request header "${VERSIONING_HEADER_NAME}".`,
            },
          ],
        })
      }

      const isRequestingLatestApiVersion = versioningHeaderValue === 'latest'

      if (isRequestingLatestApiVersion) {
        reply.header(VERSIONING_HEADER_NAME, acceptedVersions[0])

        return done()
      }

      const isRequestingAcceptedApiVersion = acceptedVersions.includes(
        versioningHeaderValue
      )

      if (!isRequestingAcceptedApiVersion) {
        reply.status(httpUpgradeNeededStatusCode)

        return reply.send({
          errors: [
            {
              title: 'Version not accepted',
              detail:
                'Requested API version is not accepted, use one of the accepted versions to access this resource.',
            },
          ],
        })
      }

      const newestAvailableMinorVersion = findNewestAvailableMinorVersion(
        acceptedVersions,
        versioningHeaderValue
      )

      reply.header(VERSIONING_HEADER_NAME, newestAvailableMinorVersion)
    })

    done()
  }
}

const fastifyVersionedApi = fp(createFastifyVersionedApi())

function validateAcceptedVersions(acceptedVersions: string[]) {
  if (!acceptedVersions.length) {
    throw new Error('At least one version has to be accepted by the API.')
  }

  if (!acceptedVersions.every((version) => versionNamingRegex.test(version))) {
    throw new Error(
      'One or more known or deprecated versions do not follow the requested semantic version. See docs for details.'
    )
  }
}

function createVersionConstraint(
  acceptedVersions: [string, ...string[]]
): ConstraintStrategy<HTTPVersion.V1> {
  return {
    name: 'version',
    validate: () => true,
    storage: function () {
      let versions: Record<string, Handler<HTTPVersion.V1>> = {}
      return {
        get: (version) => {
          return versions[version] || null
        },
        set: (version, store) => {
          versions[version] = store
        },
        del: (version) => {
          delete versions[version]
        },
        empty: () => {
          versions = {}
        },
      }
    },
    deriveConstraint: (req) => {
      const versioningHeaderValue =
        req.headers[VERSIONING_HEADER_NAME.toLowerCase()]

      if (typeof versioningHeaderValue === 'string') {
        if (versioningHeaderValue === 'latest') {
          return acceptedVersions[0]
        }

        return versioningHeaderValue
      }

      return acceptedVersions[0]
    },
  }
}

function findNewestAvailableMinorVersion(
  acceptedVersions: string[],
  requestedVersion: string
) {
  const requestedMajorVersion = requestedVersion.split('.')[0]

  return acceptedVersions.find((version) =>
    version.startsWith(`${requestedMajorVersion}.`)
  )
}
