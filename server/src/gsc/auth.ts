import { google } from "googleapis";
import { GSC_CLIENT_ID, GSC_CLIENT_SECRET, GSC_REDIRECT_URI } from "../config.js";
import { getDb } from "../db/connection.js";

function getOAuth2Client() {
  if (!GSC_CLIENT_ID || !GSC_CLIENT_SECRET) return null;
  return new google.auth.OAuth2(GSC_CLIENT_ID, GSC_CLIENT_SECRET, GSC_REDIRECT_URI);
}

export function getAuthUrl(siteKey: string): string | null {
  const client = getOAuth2Client();
  if (!client) return null;

  return client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/webmasters.readonly"],
    state: siteKey,
    prompt: "consent",
  });
}

export async function handleCallback(code: string, state: string): Promise<void> {
  const client = getOAuth2Client();
  if (!client) throw new Error("GSC credentials not configured");

  const { tokens } = await client.getToken(code);
  if (!tokens.access_token || !tokens.refresh_token) {
    throw new Error("Missing tokens from OAuth response");
  }

  const db = getDb();

  // Upsert tokens
  db.prepare("DELETE FROM gsc_tokens WHERE site_key = ?").run(state);
  db.prepare(
    "INSERT INTO gsc_tokens (site_key, access_token, refresh_token, expiry_date) VALUES (?, ?, ?, ?)"
  ).run(state, tokens.access_token, tokens.refresh_token, tokens.expiry_date?.toString() || null);

  console.log(`[GSC] Tokens stored for site: ${state}`);
}

export function getAuthenticatedClient(siteKey: string) {
  const db = getDb();
  const tokenRow = db.prepare(
    "SELECT access_token, refresh_token, expiry_date FROM gsc_tokens WHERE site_key = ? ORDER BY id DESC LIMIT 1"
  ).get(siteKey) as { access_token: string; refresh_token: string; expiry_date: string | null } | undefined;

  if (!tokenRow) return null;

  const client = getOAuth2Client();
  if (!client) return null;

  client.setCredentials({
    access_token: tokenRow.access_token,
    refresh_token: tokenRow.refresh_token,
    expiry_date: tokenRow.expiry_date ? parseInt(tokenRow.expiry_date) : undefined,
  });

  // Listen for token refresh
  client.on("tokens", (tokens) => {
    if (tokens.access_token) {
      db.prepare(
        "UPDATE gsc_tokens SET access_token = ?, expiry_date = ? WHERE site_key = ?"
      ).run(tokens.access_token, tokens.expiry_date?.toString() || null, siteKey);
    }
  });

  return client;
}
