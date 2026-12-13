"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * The last-resort error boundary.
 *
 * Shows nothing from the exception itself — no message, no stack, no database
 * detail. Only the Next.js digest, which is the identifier support needs to find
 * the matching server log.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Server logs carry the detail; the browser gets the digest only.
    console.error("[manvasam] render error", error.digest ?? "no-digest");
  }, [error]);

  return (
    <main className="flex min-h-[70svh] flex-1 items-center bg-emerald-deep text-ivory-warm">
      <div className="editorial-shell py-16">
        <p className="font-label text-gold-bright">MANVASAM</p>
        <h1 className="mt-4 max-w-[26ch] font-serif text-[2rem] leading-[1.1] font-semibold sm:text-[2.75rem]">
          Something did not load.
        </h1>
        <p className="mt-4 max-w-[56ch] text-[14px] leading-7 text-ivory-warm/80">
          The page could not be prepared just now. Nothing was booked, cancelled or
          charged. Try again, and if it keeps happening send us the reference below.
        </p>

        {error.digest ? (
          <p className="mt-5 inline-flex rounded-[2px] border border-ivory-warm/25 px-3 py-1 font-mono text-[11px] text-ivory-warm/70">
            {error.digest}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center rounded-[2px] bg-terracotta-deep px-5 text-[13px] font-semibold text-ivory-cream transition-colors hover:bg-terracotta"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-[2px] border border-ivory-warm/35 px-5 text-[13px] font-medium text-ivory-warm transition-colors hover:border-gold/70 hover:text-gold-bright"
          >
            Back to the villages
          </Link>
        </div>
      </div>
    </main>
  );
}
