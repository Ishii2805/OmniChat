import assert from "node:assert/strict";
import { test } from "node:test";
import { searchRelevantContext } from "./rag.js";

test("skips vector search when real embeddings are not configured", async (t) => {
  if (process.env.OPENAI_API_KEY) {
    t.skip("OPENAI_API_KEY is configured; this test targets the unconfigured path.");
    return;
  }

  assert.deepEqual(await searchRelevantContext("test-user", "test query"), []);
});
