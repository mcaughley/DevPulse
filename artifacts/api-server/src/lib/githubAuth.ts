import { logger } from "./logger";

interface ConnectorSettings {
  access_token?: string;
  expires_at?: string;
  oauth?: { credentials?: { access_token?: string; expires_at?: string } };
}

let cached: { token: string | null; expiresAt: number } | null = null;

/**
 * Returns the user's GitHub OAuth token from the Replit GitHub connector, or
 * null when no connection exists. All GitHub calls must degrade gracefully to
 * unauthenticated access when this returns null.
 */
export async function getGitHubToken(): Promise<string | null> {
  if (cached && Date.now() < cached.expiresAt) return cached.token;

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? `repl ${process.env.REPL_IDENTITY}`
    : process.env.WEB_REPL_RENEWAL
      ? `depl ${process.env.WEB_REPL_RENEWAL}`
      : null;

  if (!hostname || !xReplitToken) {
    cached = { token: null, expiresAt: Date.now() + 60_000 };
    return null;
  }

  try {
    const res = await fetch(
      `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=github`,
      { headers: { Accept: "application/json", X_REPLIT_TOKEN: xReplitToken } },
    );
    if (!res.ok) throw new Error(`connector lookup failed: ${res.status}`);
    const data = (await res.json()) as {
      items?: Array<{ settings?: ConnectorSettings }>;
    };
    const settings = data.items?.[0]?.settings;
    const token =
      settings?.access_token ??
      settings?.oauth?.credentials?.access_token ??
      null;
    cached = { token, expiresAt: Date.now() + 4 * 60_000 };
    return token;
  } catch (err) {
    logger.warn({ err }, "GitHub connector unavailable, using anonymous API");
    cached = { token: null, expiresAt: Date.now() + 60_000 };
    return null;
  }
}
