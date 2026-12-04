import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const GITHUB_OAUTH_STATE_COOKIE = "omnichat_github_oauth_state";
export const GITHUB_OAUTH_STATE_MAX_AGE_SECONDS = 600;

interface GitHubOAuthState {
  state: string;
  userId: string;
  issuedAt: number;
}

function signature(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createGitHubOAuthState(userId: string, secret: string) {
  const state = randomBytes(32).toString("base64url");
  const encodedState = Buffer.from(
    JSON.stringify({ state, userId, issuedAt: Date.now() } satisfies GitHubOAuthState)
  ).toString("base64url");

  return {
    state,
    cookieValue: `${encodedState}.${signature(encodedState, secret)}`,
  };
}

export function verifyGitHubOAuthState(
  cookieValue: string | undefined,
  returnedState: string | null,
  userId: string,
  secret: string
): boolean {
  if (!cookieValue || !returnedState) return false;

  const [encodedState, providedSignature, ...extraParts] = cookieValue.split(".");
  if (!encodedState || !providedSignature || extraParts.length > 0) return false;

  const expectedSignature = Buffer.from(signature(encodedState, secret), "base64url");
  const actualSignature = Buffer.from(providedSignature, "base64url");
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return false;
  }

  try {
    const storedState = JSON.parse(
      Buffer.from(encodedState, "base64url").toString("utf8")
    ) as Partial<GitHubOAuthState>;
    const age = Date.now() - (storedState.issuedAt ?? 0);

    return (
      storedState.state === returnedState &&
      storedState.userId === userId &&
      age >= 0 &&
      age <= GITHUB_OAUTH_STATE_MAX_AGE_SECONDS * 1000
    );
  } catch {
    return false;
  }
}
