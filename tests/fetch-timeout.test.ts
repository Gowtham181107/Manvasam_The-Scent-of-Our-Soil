import assert from "node:assert/strict";
import test from "node:test";

import { createTimedFetch } from "../lib/supabase/fetch-timeout";

/**
 * The bounded fetch is what stops a configured-but-unreachable database from
 * hanging a render: without it, the village discovery page took 56 seconds to
 * fall back. These tests pin the abort behaviour.
 */
test("a stalled request is aborted after the timeout", async () => {
  const original = globalThis.fetch;

  globalThis.fetch = ((_input: string, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () =>
        reject(new Error("This operation was aborted"))
      );
    })) as typeof fetch;

  const started = Date.now();
  try {
    await assert.rejects(createTimedFetch(30)("https://example.invalid/slow"), /aborted/);
    assert.ok(
      Date.now() - started >= 20,
      "the request should have been allowed to run until the timeout"
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("a request that answers in time is passed through untouched", async () => {
  const original = globalThis.fetch;
  const response = new Response("ok", { status: 200 });

  globalThis.fetch = (async () => response) as typeof fetch;

  try {
    const result = await createTimedFetch(50)("https://example.invalid/fast");
    assert.equal(result.status, 200);
    assert.equal(await result.text(), "ok");
  } finally {
    globalThis.fetch = original;
  }
});

test("an already-aborted caller signal stays aborted", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = ((_input: string, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      if (init?.signal?.aborted) {
        reject(new Error("This operation was aborted"));
        return;
      }
      init?.signal?.addEventListener("abort", () =>
        reject(new Error("This operation was aborted"))
      );
    })) as typeof fetch;

  const controller = new AbortController();
  controller.abort();

  try {
    await assert.rejects(
      createTimedFetch(5000)("https://example.invalid/aborted", {
        signal: controller.signal,
      }),
      /aborted/
    );
  } finally {
    globalThis.fetch = original;
  }
});
