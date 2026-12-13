/**
 * A bounded Supabase fetch.
 *
 * Every repository call goes through this so a database that is configured but
 * unreachable degrades in seconds instead of hanging the render. Without it, a
 * blocked network path made the village discovery page take 56 seconds to fall
 * back, because each of its queries waited on the socket default.
 *
 * The timeout only aborts the request; callers already treat a failed query as an
 * empty result, so the pages keep their honest empty states.
 */
const DEFAULT_TIMEOUT_MS = 6000;

export function createTimedFetch(timeoutMs: number = DEFAULT_TIMEOUT_MS): typeof fetch {
  return async function timedFetch(input, init) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const external = init?.signal;
    const onAbort = () => controller.abort();
    if (external) {
      if (external.aborted) controller.abort();
      else external.addEventListener("abort", onAbort, { once: true });
    }

    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
      external?.removeEventListener("abort", onAbort);
    }
  };
}
