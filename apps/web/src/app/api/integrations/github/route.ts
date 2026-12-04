import { auth } from "@/lib/auth";
import {
  createGitHubOAuthState,
  GITHUB_OAUTH_STATE_COOKIE,
  GITHUB_OAUTH_STATE_MAX_AGE_SECONDS,
} from "@/lib/githubOAuthState";
import { NextResponse, type NextRequest } from "next/server";

const GITHUB_CALLBACK_PATH = "/api/integrations/github/callback";

export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const appUrl = process.env.NEXTAUTH_URL;
  const clientId = process.env.GITHUB_CLIENT_ID;
  const secret = process.env.NEXTAUTH_SECRET;
  if (!appUrl || !clientId || !secret) {
    return NextResponse.json(
      { error: "GitHub OAuth is not configured. Check NEXTAUTH_URL and GitHub client credentials." },
      { status: 503 }
    );
  }

  const { state, cookieValue } = createGitHubOAuthState(userId, secret);
  const callbackUrl = new URL(GITHUB_CALLBACK_PATH, appUrl).toString();
  const authorizationUrl = new URL("https://github.com/login/oauth/authorize");
  authorizationUrl.searchParams.set("client_id", clientId);
  authorizationUrl.searchParams.set("redirect_uri", callbackUrl);
  authorizationUrl.searchParams.set("scope", "read:user user:email public_repo");
  authorizationUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizationUrl);
  response.cookies.set(GITHUB_OAUTH_STATE_COOKIE, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(appUrl).protocol === "https:",
    path: GITHUB_CALLBACK_PATH,
    maxAge: GITHUB_OAUTH_STATE_MAX_AGE_SECONDS,
  });
  return response;
}
