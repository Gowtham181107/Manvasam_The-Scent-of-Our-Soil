import "server-only";

import { createSandboxProvider } from "./providers/sandbox";
import { livePaymentsEnabled, resolveProviderName, type PaymentProvider } from "./types";

/**
 * Provider selection.
 *
 * Sandbox is the default and the only implementation that exists. Asking for a
 * production provider fails loudly rather than falling back silently to sandbox —
 * a live checkout must never be served by a provider that cannot move money.
 */
export function getPaymentProvider(): PaymentProvider {
  const name = resolveProviderName(process.env);

  if (name === "razorpay") {
    throw new Error(
      "The Razorpay provider is not implemented yet. Set PAYMENT_PROVIDER=sandbox until the merchant account, KYC and Route onboarding are complete."
    );
  }

  const secret = process.env.PAYMENT_SANDBOX_SECRET;
  if (!secret) {
    throw new Error(
      "PAYMENT_SANDBOX_SECRET is not set. Payments stay disabled until it is configured."
    );
  }

  return createSandboxProvider(secret);
}

export function assertSandboxOnly(): void {
  if (livePaymentsEnabled(process.env)) {
    throw new Error(
      "ENABLE_LIVE_PAYMENTS is true but no live provider is implemented. Refusing to start a payment."
    );
  }
}
