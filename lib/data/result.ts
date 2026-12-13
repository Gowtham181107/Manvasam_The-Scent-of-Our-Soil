/** Uniform result shape for every server-side data access in Phase 2. */
export type DataResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: string };

export function failure<T>(
  error: string,
  code = "unknown"
): DataResult<T> {
  return { ok: false, error, code };
}

export function success<T>(data: T): DataResult<T> {
  return { ok: true, data };
}
