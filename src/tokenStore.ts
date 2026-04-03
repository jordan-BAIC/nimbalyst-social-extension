// Module-level cache for the Apify token.
// Written by the settings panel and editor on load, read by AI tool handlers.
let cachedToken: string | null = null;

export function setApifyToken(token: string | null) {
  cachedToken = token;
}

export function getApifyToken(): string | null {
  return cachedToken;
}
