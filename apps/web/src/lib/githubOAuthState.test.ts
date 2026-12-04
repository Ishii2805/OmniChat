import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createGitHubOAuthState,
  verifyGitHubOAuthState,
} from "./githubOAuthState.js";

test("validates GitHub OAuth state for the originating user", () => {
  const { state, cookieValue } = createGitHubOAuthState("user-123", "test-secret");

  assert.equal(
    verifyGitHubOAuthState(cookieValue, state, "user-123", "test-secret"),
    true
  );
  assert.equal(
    verifyGitHubOAuthState(cookieValue, state, "user-456", "test-secret"),
    false
  );
  assert.equal(
    verifyGitHubOAuthState(cookieValue, "different-state", "user-123", "test-secret"),
    false
  );
});
