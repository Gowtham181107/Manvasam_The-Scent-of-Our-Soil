/**
 * The payment provider contract.
 *
 * MANVASAM must not depend on one gateway. Everything the application needs is
 * expressed here, and a provider either implements it or reports honestly that it
 * cannot. The `capabilities` block is not decoration: the settlement workflow reads
 * it to decide between an automatic payout and a labelled manual queue, and never
 * pretends a transfer happened because an API returned 200.
 */

export interface ProviderCapabilities {
  /** Provider can hold a payment order before the tourist pays. */
  hostedCheckout: boolean;
  /** Provider can pay a farmer directly as a connected/sub-merchant. */
  connectedAccounts: boolean;
  /** Provider supports splitting one payment across beneficiaries. */
  splitSettlement: boolean;
  /** Provider can delay a settlement until a later trigger. */
  delayedSettlement: boolean;
  /** Provider supports refunds and their status. */
  refunds: boolean;
  /** Provider signs webhooks with a verifiable secret. */
  signedWebhooks: boolean;
}

export interface CreateOrderInput {
  amountMinor: number;
  currency: "INR";
  receipt: string;
  notes: Record<string, string>;
  expiresInSeconds?: number;
}

export interface ProviderOrder {
  providerOrderId: string;
  status: "created" | "pending";
  amountMinor: number;
  currency: "INR";
  /** Where to send the tourist, when the provider hosts the checkout. */
  checkoutUrl: string | null;
  expiresAt: string | null;
}

export interface VerifyPaymentInput {
  providerOrderId: string;
  providerPaymentId: string;
  signature: string | null;
}

export interface VerifiedPayment {
  verified: boolean;
  amountMinor: number;
  currency: string;
  providerPaymentId: string;
  reason?: string;
}

export interface SettlementRequest {
  /** The ledger row this transfer is for. */
  reference: string;
  amountMinor: number;
  currency: "INR";
  beneficiaryReference: string;
}

export interface SettlementResult {
  /** What the provider actually did — not what we asked for. */
  outcome: "accepted" | "paid" | "failed" | "unsupported";
  providerReference: string | null;
  detail?: string;
}

export interface PaymentProvider {
  readonly name: string;
  readonly capabilities: ProviderCapabilities;
  createOrder(input: CreateOrderInput): Promise<ProviderOrder>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifiedPayment>;
  verifyWebhookSignature(rawBody: string, signature: string | null): boolean;
  settle(request: SettlementRequest): Promise<SettlementResult>;
  refund?(input: {
    providerPaymentId: string;
    amountMinor: number;
    reason: string;
  }): Promise<{ outcome: "accepted" | "failed" | "unsupported"; providerReference: string | null }>;
}

export type ProviderName = "sandbox" | "razorpay";

/**
 * Which provider to use. Sandbox is the default and the only one enabled until
 * live payments are separately authorised; see docs/payment-operations-runbook.md.
 */
export function resolveProviderName(env: Record<string, string | undefined>): ProviderName {
  const requested = (env.PAYMENT_PROVIDER ?? "sandbox").trim().toLowerCase();
  return requested === "razorpay" ? "razorpay" : "sandbox";
}

/** Live money is off unless someone explicitly turns it on. */
export function livePaymentsEnabled(env: Record<string, string | undefined>): boolean {
  return (env.ENABLE_LIVE_PAYMENTS ?? "false").trim().toLowerCase() === "true";
}
