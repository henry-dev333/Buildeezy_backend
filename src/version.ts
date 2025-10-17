export { KNOWN_VERSIONS, ACCEPTED_VERSIONS }

const KNOWN_VERSIONS: [string, ...string[]] = ['0.1']
const DEPRECATED_VERSIONS: string[] = []
const ACCEPTED_VERSIONS = KNOWN_VERSIONS.filter(
  (version) => !DEPRECATED_VERSIONS.includes(version)
) as [string, ...string[]]
