/**
 * Validates that a post-auth redirect target is strictly an internal relative path
 * (rejects protocol-relative URLs like `//evil.com`, backslash variants like `/\evil.com`,
 * absolute URLs, and control characters).
 */
export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback = "/"
): string {
  if (!rawPath) {
    return fallback;
  }

  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\u0000-\u001f\u007f\\]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "http://manvasam.local");
    if (parsed.origin !== "http://manvasam.local") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
