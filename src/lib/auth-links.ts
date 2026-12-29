export interface AuthLinkParams {
  /** One-time code (PKCE flow). */
  code?: string;
  /** Tokens (implicit flow), sent in the URL fragment. */
  accessToken?: string;
  refreshToken?: string;
  /** Set when the auth server rejected the link, e.g. because it expired. */
  error?: string;
}

function readParams(part: string | undefined, into: Map<string, string>) {
  if (!part) return;
  for (const pair of part.split('&')) {
    const [rawKey, ...rest] = pair.split('=');
    if (!rawKey) continue;
    into.set(decodeURIComponent(rawKey), decodeURIComponent(rest.join('=').replace(/\+/g, ' ')));
  }
}

/** Reads what Supabase puts in a sign-in, confirmation or password-reset redirect (query or fragment). */
export function parseAuthLink(url: string): AuthLinkParams {
  const [beforeHash, fragment] = url.split('#', 2);
  const query = beforeHash.includes('?') ? beforeHash.slice(beforeHash.indexOf('?') + 1) : undefined;
  const params = new Map<string, string>();
  readParams(query, params);
  readParams(fragment, params);
  return {
    code: params.get('code'),
    accessToken: params.get('access_token'),
    refreshToken: params.get('refresh_token'),
    error: params.get('error_description') ?? params.get('error_code') ?? params.get('error'),
  };
}
