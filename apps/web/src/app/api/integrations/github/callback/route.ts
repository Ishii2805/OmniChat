import { auth } from "@/lib/auth";
import { encrypt, prisma } from "@omnichat/db";
import {
  GITHUB_OAUTH_STATE_COOKIE,
  verifyGitHubOAuthState,
} from "@/lib/githubOAuthState";
import { NextResponse, type NextRequest } from "next/server";

const GITHUB_CALLBACK_PATH = "/api/integrations/github/callback";

function redirectToIntegrations(appUrl: string, githubError?: string) {
  const destination = new URL("/integrations", appUrl);
  if (githubError) destination.searchParams.set("githubError", githubError);
  return NextResponse.redirect(destination);
}

function clearStateCookie(response: NextResponse, appUrl: string) {
  response.cookies.set(GITHUB_OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(appUrl).protocol === "https:",
    path: GITHUB_CALLBACK_PATH,
    maxAge: 0,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXTAUTH_URL;
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const stateSecret = process.env.NEXTAUTH_SECRET;
  if (!appUrl || !clientId || !clientSecret || !stateSecret) {
    return NextResponse.json(
      { error: "GitHub OAuth is not configured. Check NEXTAUTH_URL and GitHub client credentials." },
      { status: 503 }
    );
  }

  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return clearStateCookie(
      NextResponse.redirect(new URL("/login", appUrl)),
      appUrl
    );
  }

  const cookieValue = request.cookies.get(GITHUB_OAUTH_STATE_COOKIE)?.value;
  const returnedState = request.nextUrl.searchParams.get("state");
  if (
    !verifyGitHubOAuthState(cookieValue, returnedState, userId, stateSecret)
  ) {
    return clearStateCookie(
      redirectToIntegrations(appUrl, "state"),
      appUrl
    );
  }

  const authorizationError = request.nextUrl.searchParams.get("error");
  const code = request.nextUrl.searchParams.get("code");
  if (authorizationError || !code) {
    return clearStateCookie(
      redirectToIntegrations(appUrl, "authorization"),
      appUrl
    );
  }

  try {
    const callbackUrl = new URL(GITHUB_CALLBACK_PATH, appUrl).toString();
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callbackUrl,
      }),
    });
    const tokenData = await tokenResponse.json() as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      refresh_token_expires_in?: number;
      scope?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error(
        `GitHub token exchange failed (${tokenResponse.status}): ${tokenData.error_description ?? tokenData.error ?? "access token missing"}`
      );
    }

    const encryptedAccessToken = encrypt(tokenData.access_token);
    const encryptedRefreshToken = tokenData.refresh_token
      ? encrypt(tokenData.refresh_token)
      : null;
    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000)
      : null;
    const scopes = (tokenData.scope ?? "")
      .split(/[,\s]+/)
      .filter(Boolean);

    await prisma.integration.upsert({
      where: { userId_service: { userId, service: "github" } },
      create: {
        userId,
        service: "github",
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        expiresAt,
        scopes: JSON.stringify(scopes),
      },
      update: {
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        expiresAt,
        scopes: JSON.stringify(scopes),
      },
    });

    return clearStateCookie(
      redirectToIntegrations(appUrl),
      appUrl
    );
  } catch (error) {
    console.error("[GitHub OAuth] Connection failed:", error);
    return clearStateCookie(
      redirectToIntegrations(appUrl, "connection"),
      appUrl
    );
  }
}
