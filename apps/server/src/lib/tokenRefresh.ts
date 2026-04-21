import { prisma, decrypt, encrypt } from "@omnichat/db";

/**
 * Returns a valid (non-expired) Google access token for a user.
 * If the stored token is expired, uses the refresh token to get a new one
 * and persists the new token in the database.
 */
export async function getValidGoogleToken(userId: string): Promise<string> {
  const integration = await prisma.integration.findUnique({
    where: { userId_service: { userId, service: "google" } },
  });

  if (!integration) {
    throw new Error("Google account not connected. Please sign in with Google.");
  }

  const now = new Date();
  const expiresAt = integration.expiresAt;
  const isExpired = expiresAt ? expiresAt <= now : false;

  // Token is still valid — return it
  if (!isExpired) {
    return decrypt(integration.accessToken);
  }

  // Token expired — refresh it
  if (!integration.refreshToken) {
    throw new Error(
      "Google token is expired and no refresh token is stored. Please sign out and sign in again."
    );
  }

  const refreshToken = decrypt(integration.refreshToken);
  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const data = await res.json() as any;

  if (!data.access_token) {
    throw new Error(
      `Google token refresh failed: ${data.error_description ?? data.error ?? JSON.stringify(data)}. Please sign out and sign in again.`
    );
  }

  const newExpiresAt = new Date(Date.now() + (data.expires_in ?? 3600) * 1000);

  // Persist the new access token
  await prisma.integration.update({
    where: { userId_service: { userId, service: "google" } },
    data: {
      accessToken: encrypt(data.access_token),
      expiresAt: newExpiresAt,
      // Google only sends a new refresh token occasionally — keep existing if not returned
      ...(data.refresh_token ? { refreshToken: encrypt(data.refresh_token) } : {}),
    },
  });

  console.log(`[TokenRefresh] Refreshed Google token for user ${userId}, expires at ${newExpiresAt.toISOString()}`);
  return data.access_token;
}
