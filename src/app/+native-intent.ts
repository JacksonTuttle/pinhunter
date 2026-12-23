// The native Google SDK handles this callback. Keep the credential out of
// navigation history and leave the current account screen in place.
export function redirectSystemPath({ path }: { path: string }) {
  return /^com\.googleusercontent\.apps\.[^:]+:/i.test(path) ? null : path;
}
