import assert from "node:assert/strict";
import test from "node:test";

import { MoneyError, formatMinorUnits, percentOfMinor, toMinorUnits } from "../lib/payments/money";
import {
  DEFAULT_POLICY,
  buildPaymentBreakdown,
  validatePolicy,
} from "../lib/payments/policy";
import {
  canTransitionPayment,
  canTransitionSettlement,
  disputeWindowClosed,
  guardAdvanceEligibility,
  guardCreateOrder,
  guardFinalEligibility,
  guardVerifyPayment,
} from "../lib/payments/state-machine";
import {
  orderReference,
  paymentOrderKey,
  settlementKey,
  webhookKey,
} from "../lib/payments/idempotency";
import {
  createSandboxProvider,
  safeCompareHex,
  signSandboxPayload,
} from "../lib/payments/providers/sandbox";

const SECRET = "sandbox-secret-for-tests-0123456789";

/* ------------------------------------------------------------------ money */

test("rupee strings convert to paise without float drift", () => {
  assert.equal(toMinorUnits("19.99"), 1999);
  assert.equal(toMinorUnits("0.01"), 1);
  assert.equal(toMinorUnits("8500"), 850000);
  assert.equal(toMinorUnits("8500.5"), 850050);
  assert.equal(toMinorUnits(8500), 850000);
});

test("a value with more than two decimals is refused, not rounded silently", () => {
  assert.throws(() => toMinorUnits("19.999"), MoneyError);
  assert.throws(() => toMinorUnits("abc"), MoneyError);
});

test("minor units format back as Indian rupees", () => {
  assert.equal(formatMinorUnits(123456), "₹1,234.56");
  assert.equal(formatMinorUnits(5), "₹0.05");
});

test("percentOfMinor rounds to the nearest paisa", () => {
  assert.equal(percentOfMinor(1000, 8), 80);
  assert.equal(percentOfMinor(999, 50), 500); // 499.5 → 500
});

/* ----------------------------------------------------------------- policy */

test("the default policy is the agreed 50/50 farmer split with a disclosed fee", () => {
  assert.equal(DEFAULT_POLICY.farmerAdvancePct, 50);
  assert.equal(DEFAULT_POLICY.farmerFinalPct, 50);
  assert.equal(validatePolicy(DEFAULT_POLICY), DEFAULT_POLICY);
});

test("a farmer split that does not total 100% is refused", () => {
  assert.throws(
    () => validatePolicy({ ...DEFAULT_POLICY, farmerAdvancePct: 60, farmerFinalPct: 30 }),
    MoneyError
  );
});

test("the illustrative ₹10,000 booking splits as the policy says", () => {
  const breakdown = buildPaymentBreakdown({
    touristTotalMinor: toMinorUnits("10000"),
    policy: { ...DEFAULT_POLICY, platformFeePct: 15 }, // 8500 to the farmer
  });

  assert.equal(breakdown.touristTotalMinor, 1_000_000);
  assert.equal(breakdown.platformFeeMinor, 150_000);
  assert.equal(breakdown.farmerPayoutMinor, 850_000);
  assert.equal(breakdown.farmerAdvanceMinor, 425_000);
  assert.equal(breakdown.farmerFinalMinor, 425_000);
});

test("an odd payout never loses or invents a paisa", () => {
  for (const total of ["1001", "3333.33", "7", "12345.67"]) {
    const breakdown = buildPaymentBreakdown({
      touristTotalMinor: toMinorUnits(total),
      policy: DEFAULT_POLICY,
    });
    assert.equal(
      breakdown.farmerAdvanceMinor + breakdown.farmerFinalMinor,
      breakdown.farmerPayoutMinor,
      `instalments must sum to the payout for ${total}`
    );
    assert.ok(breakdown.farmerPayoutMinor <= breakdown.touristTotalMinor);
  }
});

test("an agreed farmer allocation is used instead of the derived share", () => {
  const breakdown = buildPaymentBreakdown({
    touristTotalMinor: 1_000_000,
    farmerAllocationMinor: 700_000,
    policy: DEFAULT_POLICY,
  });
  assert.equal(breakdown.farmerPayoutMinor, 700_000);
  assert.equal(breakdown.farmerAdvanceMinor, 350_000);
  assert.equal(breakdown.farmerFinalMinor, 350_000);
});

test("a payout larger than the tourist payment is refused", () => {
  assert.throws(
    () =>
      buildPaymentBreakdown({
        touristTotalMinor: 100_000,
        farmerAllocationMinor: 200_000,
        policy: DEFAULT_POLICY,
      }),
    MoneyError
  );
});

test("a zero or negative total is refused", () => {
  assert.throws(
    () => buildPaymentBreakdown({ touristTotalMinor: 0, policy: DEFAULT_POLICY }),
    MoneyError
  );
});

/* --------------------------------------------------------- state machines */

test("a paid order cannot move back to pending", () => {
  assert.equal(canTransitionPayment("paid", "pending"), false);
  assert.equal(canTransitionPayment("pending", "paid"), true);
});

test("settlement transitions allow the legal path and refuse the rest", () => {
  assert.equal(canTransitionSettlement("eligible", "queued"), true);
  assert.equal(canTransitionSettlement("queued", "paid"), true);
  assert.equal(canTransitionSettlement("paid", "reversed"), true);
  assert.equal(canTransitionSettlement("paid", "eligible"), false);
});

test("no order may be created for an unapproved or cancelled booking", () => {
  const base = { amountMinor: 1000, farmerId: "f1" };
  assert.equal(guardCreateOrder({ ...base, bookingStatus: "awaiting_host_response" }).ok, false);
  assert.equal(guardCreateOrder({ ...base, bookingStatus: "cancelled" }).ok, false);
  assert.equal(guardCreateOrder({ ...base, bookingStatus: "confirmed" }).ok, true);
});

test("no order may be created without a farmer or without a positive amount", () => {
  assert.equal(
    guardCreateOrder({ bookingStatus: "confirmed", amountMinor: 1000, farmerId: null }).ok,
    false
  );
  assert.equal(
    guardCreateOrder({ bookingStatus: "confirmed", amountMinor: 0, farmerId: "f1" }).ok,
    false
  );
});

test("a paid order cannot be paid again, and a mismatched amount is refused", () => {
  const base = { orderAmountMinor: 1000, reportedAmountMinor: 1000, orderExpired: false };
  assert.equal(guardVerifyPayment({ ...base, orderStatus: "paid" }).ok, false);
  assert.equal(guardVerifyPayment({ ...base, orderStatus: "pending" }).ok, true);
  assert.equal(
    guardVerifyPayment({ ...base, orderStatus: "pending", reportedAmountMinor: 999 }).ok,
    false
  );
  assert.equal(
    guardVerifyPayment({ ...base, orderStatus: "pending", orderExpired: true }).ok,
    false
  );
});

test("the advance is only eligible once the payment is paid, and only once", () => {
  assert.equal(guardAdvanceEligibility({ paymentStatus: "pending" }).ok, false);
  assert.equal(guardAdvanceEligibility({ paymentStatus: "paid" }).ok, true);
  assert.equal(
    guardAdvanceEligibility({ paymentStatus: "paid", existingSettlementStatus: "paid" }).ok,
    false
  );
  assert.equal(
    guardAdvanceEligibility({ paymentStatus: "paid", existingSettlementStatus: "failed" }).ok,
    true,
    "a failed attempt may be retried"
  );
});

test("the final instalment needs a completed visit, a paid order and no dispute", () => {
  const base = {
    paymentStatus: "paid" as const,
    bookingStatus: "completed",
    visitCompletedAt: new Date().toISOString(),
    disputeOpen: false,
  };
  assert.equal(guardFinalEligibility(base).ok, true);
  assert.equal(
    guardFinalEligibility({ ...base, visitCompletedAt: null }).ok,
    false,
    "no completion, no final"
  );
  assert.equal(guardFinalEligibility({ ...base, disputeOpen: true }).ok, false);
  assert.equal(guardFinalEligibility({ ...base, paymentStatus: "pending" }).ok, false);
  assert.equal(
    guardFinalEligibility({ ...base, bookingStatus: "confirmed" }).ok,
    false,
    "the visit must be recorded as completed"
  );
  assert.equal(
    guardFinalEligibility({ ...base, existingSettlementStatus: "paid" }).ok,
    false,
    "the final can only be paid once"
  );
});

test("the dispute window closes on schedule", () => {
  const completed = "2026-12-10T10:00:00.000Z";
  assert.equal(disputeWindowClosed(completed, 72, new Date("2026-12-12T10:00:00.000Z")), false);
  assert.equal(disputeWindowClosed(completed, 72, new Date("2026-12-13T11:00:00.000Z")), true);
  assert.equal(disputeWindowClosed(null, 72), false);
});

/* ------------------------------------------------------------ idempotency */

test("keys are deterministic per subject and stable across calls", () => {
  assert.equal(paymentOrderKey("abc-123"), paymentOrderKey("abc-123"));
  assert.equal(settlementKey("abc", "advance"), settlementKey("abc", "advance"));
  assert.notEqual(settlementKey("abc", "advance"), settlementKey("abc", "final"));
  assert.notEqual(paymentOrderKey("a"), paymentOrderKey("b"));
  assert.equal(webhookKey("sandbox", "evt_1"), webhookKey("sandbox", "evt_1"));
});

test("a receipt reference is readable and per-attempt", () => {
  assert.equal(orderReference("MV-20261213-VK5CPB", 1), "MV-20261213-VK5CPB-PAY01");
});

/* --------------------------------------------------------- sandbox provider */

test("the sandbox provider refuses to exist without a secret", () => {
  assert.throws(() => createSandboxProvider("short"));
});

test("a sandbox order is deterministic and priced in paise", async () => {
  const provider = createSandboxProvider(SECRET);
  const input = {
    amountMinor: 425_000,
    currency: "INR" as const,
    receipt: "MV-1-PAY01",
    notes: {},
  };
  const first = await provider.createOrder(input);
  const second = await provider.createOrder(input);

  assert.equal(first.providerOrderId, second.providerOrderId);
  assert.equal(first.amountMinor, 425_000);
  assert.match(first.checkoutUrl ?? "", /^\/pay\/sandbox\//);
});

test("a wrong or missing signature is not verified", async () => {
  const provider = createSandboxProvider(SECRET);
  const order = await provider.createOrder({
    amountMinor: 1000,
    currency: "INR",
    receipt: "R1",
    notes: {},
  });
  const paymentId = "sbx_pay_1000_abc";

  const bad = await provider.verifyPayment({
    providerOrderId: order.providerOrderId,
    providerPaymentId: paymentId,
    signature: "deadbeef",
  });
  assert.equal(bad.verified, false);

  const missing = await provider.verifyPayment({
    providerOrderId: order.providerOrderId,
    providerPaymentId: paymentId,
    signature: null,
  });
  assert.equal(missing.verified, false);
});

test("a correctly signed payment verifies and reports its amount", async () => {
  const provider = createSandboxProvider(SECRET);
  const order = await provider.createOrder({
    amountMinor: 2500,
    currency: "INR",
    receipt: "R2",
    notes: {},
  });
  const paymentId = "sbx_pay_2500_xyz";
  const signature = signSandboxPayload(`${order.providerOrderId}:${paymentId}`, SECRET);

  const result = await provider.verifyPayment({
    providerOrderId: order.providerOrderId,
    providerPaymentId: paymentId,
    signature,
  });

  assert.equal(result.verified, true);
  assert.equal(result.amountMinor, 2500);
});

test("webhook signatures are verified against the raw body", () => {
  const provider = createSandboxProvider(SECRET);
  const body = JSON.stringify({ event: "payment.captured", id: "evt_1" });
  const signature = signSandboxPayload(body, SECRET);

  assert.equal(provider.verifyWebhookSignature(body, signature), true);
  assert.equal(provider.verifyWebhookSignature(body, "nope"), false);
  assert.equal(provider.verifyWebhookSignature(body, null), false);
  assert.equal(provider.verifyWebhookSignature(body + " ", signature), false);
});

test("the sandbox never claims to have paid a farmer", async () => {
  const provider = createSandboxProvider(SECRET);
  assert.equal(provider.capabilities.connectedAccounts, false);

  const result = await provider.settle({
    reference: "st-1-advance",
    amountMinor: 100,
    currency: "INR",
    beneficiaryReference: "farmer-1",
  });

  assert.equal(result.outcome, "unsupported");
  assert.equal(result.providerReference, null);
});

test("constant-time comparison rejects different lengths without throwing", () => {
  assert.equal(safeCompareHex("abc", "abcd"), false);
  assert.equal(safeCompareHex("abcd", "abcd"), true);
});
