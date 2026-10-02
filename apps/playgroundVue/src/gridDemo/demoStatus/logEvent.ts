/**
 * Silent stand-in for the private Event Logger.
 * Public playgrounds use DemoStatus instead of a verbose event panel.
 */
export function logEvent(_entry: {
  source: string;
  summary: string;
  payload?: unknown;
}): void {
  // no-op
}

export function logGridDemoEvent(
  source: string,
  summary: string,
  payload?: unknown,
): void {
  logEvent({ source, summary, payload });
}
