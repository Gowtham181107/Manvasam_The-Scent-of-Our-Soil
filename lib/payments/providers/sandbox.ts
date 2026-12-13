import { createHmac, timingSafeEqual } from "node:crypto";

import type {
  CreateOrderInput,
  PaymentProvider,
  ProviderOrder,
  SettlementRequest,
  SettlementResult,
  VerifiedPayment,
  VerifyPaymentInput,
} from "../types";

/**
 * The sandbox provider.
 *
 * No network, no money, no third party. It exists so the whole payment lifecycle —
 * order, verification, webhook, settlement queue, refund — can be exercised and
 * tested deterministically before any gateway is onboarded.
 *
 * It is deliberately honest about its limits: it has no connected accounts and no
 * real settlement, so `settle()` returns `unsupported` and the workflow queues the
 * payout for a human. Nothing here ever reports a transfer as completed.
 *
 * Signatures are real HMAC-SHA256 over the same string the production webhook
 * would sign, so signature verification code is exercised rather than stubbed.
 */

export const SANDBOX_SIGNATURE_HEADER = "x-manvasam-sandbox-signature";

export function signSandboxPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function safeCompareHex(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function createSandboxProvider(secret: string): PaymentProvider {
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      "The sandbox provider needs PAYMENT_SANDBOX_SECRET of at least 16 characters."
    );
  }

  return {
    name: "sandbox",
    capabilities: {
      hostedCheckout: true,
      connectedAccounts: false,
      splitSettlement: false,
      delayedSettlement: false,
      refunds: true,
      signedWebhooks: true,
    },

    async createOrder(input: CreateOrderInput): Promise<ProviderOrder> {
      if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
        throw new Error("Sandbox order amount must be a positive number of paise.");
      }
      if (input.currency !== "INR") {
        throw new Error("The sandbox provider only issues INR orders.");
      }

      const providerOrderId = `sbx_order_${createHmac("sha256", secret)
        .update(`${input.receipt}:${input.amountMinor}`)
        .digest("hex")
        .slice(0, 20)}`;

      const expiresIn = input.expiresInSeconds ?? 30 * 60;

      return {
        providerOrderId,
        status: "created",
        amountMinor: input.amountMinor,
        currency: "INR",
        checkoutUrl: `/pay/sandbox/${providerOrderId}`,
        expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
      };
    },

    async verifyPayment(input: VerifyPaymentInput): Promise<VerifiedPayment> {
      // The signature covers order, payment and the amount the provider says it
      // captured; the caller compares the amount against its own record.
      const expected = signSandboxPayload(
        `${input.providerOrderId}:${input.providerPaymentId}`,
        secret
      );

      const verified = Boolean(input.signature) && safeCompareHex(input.signature as string, expected);

      if (!verified) {
        return {
          verified: false,
          amountMinor: 0,
          currency: "INR",
          providerPaymentId: input.providerPaymentId,
          reason: "signature_invalid",
        };
      }

      // A sandbox payment is only "captured" when the payment id encodes the
      // amount, so a mismatched amount is detectable rather than assumed.
      const match = /^sbx_pay_(\d+)_/.exec(input.providerPaymentId);
      const amountMinor = match ? Number(match[1]) : 0;

      return {
        verified: true,
        amountMinor,
        currency: "INR",
        providerPaymentId: input.providerPaymentId,
      };
    },

    verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
      if (!signature) return false;
      return safeCompareHex(signature, signSandboxPayload(rawBody, secret));
    },

    async settle(request: SettlementRequest): Promise<SettlementResult> {
      // The sandbox cannot move money to a farmer, and will not pretend to.
      return {
        outcome: "unsupported",
        providerReference: null,
        detail: `Sandbox has no connected accounts: ${request.amountMinor} paise for ${request.reference} must be recorded by an administrator against a real transfer.`,
      };
    },

    async refund(input) {
      return {
        outcome: "unsupported",
        providerReference: null,
        detail: `Sandbox refund of ${input.amountMinor} paise is recorded, not transferred.`,
      };
    },
  };
}
