// Support drafts may contain only fixed labels. Never interpolate exceptions,
// routes, sync payloads, device IDs, user input or credentials.
export function problemKind(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
  const message = error instanceof Error ? error.message : '';
  if (
    code === 'ENOSPC' ||
    /ENOSPC|SQLITE_FULL|disk (?:is )?full|out of (?:disk )?space|no space left|QuotaExceededError/i.test(
      message,
    ) ||
    (error instanceof Error && error.name === 'QuotaExceededError')
  )
    return 'Storage full';
  if (
    code === 'unavailable' ||
    code === 'auth/network-request-failed' ||
    /network request failed|failed to fetch/i.test(message)
  )
    return 'Connection issue';
  return 'Screen failed to open';
}
