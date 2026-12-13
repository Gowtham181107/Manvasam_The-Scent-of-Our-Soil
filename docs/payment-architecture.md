# MANVASAM — Payment architecture

**Status: increment 1 of 4 — foundation.** Schema, money rules, state machines and
the provider contract are implemented and tested. The transactional service, the
checkout UI, the webhook route and the three dashboards are **not built yet**; see
§8. Live payments are disabled.

---

## 1. The model

**Tourist** pays the full confirmed amount once, after the farmer approves the
booking and confirms the price. Not before.

**Farmer** is owed the booking total minus a disclosed platform fee, paid in two
instalments:

| Instalment | Share of the farmer payout | Becomes eligible when |
|---|---|---|
| Advance | 50% | the tourist payment is verified server-side |
| Final | 50% | the visit is recorded complete and the dispute window has closed |

The two instalments always sum to the farmer payout **exactly**. The advance is
rounded to the nearest paisa; the final instalment takes the remainder, so an odd
payout cannot leak or invent a paisa. This is enforced in
`lib/payments/policy.ts` and covered by a test that walks four awkward amounts.

### This replaces the seeded 30/30/40 schedule

`platform_payment_policies` already held a proposed tourist milestone schedule
(30% before / 30% during / 40% after, 8% fee) from the original proposal. That row
is **not deleted and not overwritten**: the milestone columns stay exactly as they
were, and this model is expressed by new columns beside them.

New on the policy row: `tourist_payment_mode` (`full_after_approval` | `milestones`,
default `full_after_approval`), `farmer_advance_pct` (50), `farmer_final_pct` (50),
`dispute_window_hours` (72), with a database check that the two instalments total
100%.

**Decision for the owner:** if the 30/30/40 tourist schedule should remain available
for some villages, `tourist_payment_mode` is the switch — nothing else needs to
change. Until then every booking uses the full-payment model.

## 2. Schema added by `202612160001_payment_foundation.sql`

| Table | What it is | Anti-duplicate rule |
|---|---|---|
| `payment_orders` | one tourist payment per booking | unique `idempotency_key`, unique `order_reference`, at most one live order per booking, unique `(provider, provider_order_id)` and `(provider, provider_payment_id)` |
| `farmer_settlement_ledger` | what MANVASAM owes a farmer, per instalment | **unique `(booking_id, milestone)`** — one advance and one final per booking, ever |
| `payment_webhook_events` | every webhook delivery | unique `(provider, provider_event_id)` — a replay is a no-op |

Money is stored as **integer paise** (`bigint`), never a float, with
`CHECK (amount_minor > 0)` and `CHECK (currency = 'INR')`. The older `numeric(12,2)`
rupee columns on `payments` and `bookings` are untouched; nothing is converted.

### Writes are server-only

All three tables have **SELECT policies only**. There is no INSERT/UPDATE/DELETE
policy for `anon` or `authenticated`, so a compromised browser session cannot create
a payment, mark one paid, or move a settlement. Writes happen in server actions
through the service-role client, after an explicit `requirePortalRole` check. RLS
governs reading:

- a tourist reads the payment orders for their own bookings
- the assigned farmer reads the payment order for their booking, and only their own
  settlement rows
- administrators read everything; webhook records are administrator-only

## 3. State machines (`lib/payments/state-machine.ts`)

Payment order: `created → pending → paid | failed | expired | cancelled`. **`paid` is
terminal** — a refund is its own record, never a status rollback.

Settlement: `eligible → queued | processing → paid | failed`, `paid → reversed`,
and any live state → `on_hold`. A hold is lifted by an administrator, never by a
timeout.

Guards, all evaluated server-side before a write:

| Guard | Refuses |
|---|---|
| `guardCreateOrder` | a booking that is not approved, is cancelled, has no farmer, or has a non-positive amount |
| `guardVerifyPayment` | a second payment on a paid order, an expired order, an amount mismatch |
| `guardAdvanceEligibility` | an advance before the payment is paid, or a second advance (a *failed* attempt may retry) |
| `guardFinalEligibility` | a final instalment without a completed visit, with an open dispute, before payment, or twice |

## 4. Provider contract (`lib/payments/types.ts`)

Provider-independent. A provider declares what it can actually do —
`hostedCheckout`, `connectedAccounts`, `splitSettlement`, `delayedSettlement`,
`refunds`, `signedWebhooks` — and the workflow reads those flags rather than
assuming.

**The sandbox provider** (`providers/sandbox.ts`) is the only one enabled:

- deterministic order ids, no network
- real HMAC-SHA256 signatures over the same string a production webhook would sign,
  so verification code is exercised rather than stubbed
- `capabilities.connectedAccounts === false` and `settle()` returns **`unsupported`**.
  It never reports a farmer as paid. Payouts therefore go to a labelled manual
  queue until a provider with beneficiary payouts is onboarded.

Selection is environment-driven: `PAYMENT_PROVIDER=sandbox` (default),
`ENABLE_LIVE_PAYMENTS=false` (default). `livePaymentsEnabled()` requires the explicit
string `"true"`; nothing flips it automatically.

## 5. Environment

| Variable | Scope | Purpose |
|---|---|---|
| `PAYMENT_PROVIDER` | server | `sandbox` (default) or `razorpay` |
| `PAYMENT_SANDBOX_SECRET` | **server only** | HMAC secret for sandbox signatures, ≥16 chars |
| `ENABLE_LIVE_PAYMENTS` | server | must be exactly `true` to allow real money |

No key is ever committed, logged or sent to the browser. The browser never receives
a provider secret: the tourist is redirected to a provider-hosted checkout.

## 6. Tests — 28 for this layer

`tests/payments.test.ts` covers money conversion (including a value with three
decimals being refused rather than rounded), the split (including odd amounts that
must still sum exactly), policy validation, every state transition and guard, the
dispute window, idempotency keys, sandbox order determinism, valid/invalid/missing
signatures, webhook signature verification, and the sandbox's refusal to claim a
farmer was paid.

All 107 repository tests pass; typecheck, lint and build are clean.

## 7. What this increment does **not** do

- It does not create a payment for the live booking `MV-20261213-VK5CPB`.
- It does not move any money, and cannot: the only provider is the sandbox.
- It does not change the booking lifecycle. Farmer acceptance still moves a booking
  to `confirmed`; the payment order is then created against that confirmed booking.
  Whether acceptance should instead move to `payment_pending` and only become
  `confirmed` after payment is a **booking-lifecycle decision** that needs a
  reachability change in the database — see §9.

## 8. Remaining increments

1. **Service and repository** — `features/payments/repository.ts`, `service.ts`:
   create order (server-computed amount), verify and apply in one transaction,
   write the two ledger rows, notify both parties.
2. **Webhook route** — `/api/payments/webhook`: raw-body signature check, insert into
   `payment_webhook_events` (unique), process once, handle out-of-order delivery.
3. **UI** — tourist checkout (`PaymentSummaryCard`, `CheckoutBreakdown`), farmer
   earnings (`FarmerEarningsCard`, `AdvanceSettlementCard`, `FinalSettlementCard`),
   admin reconciliation (`PaymentHistoryTable`, settlement queue, refund queue).
   Visual language: MANVASAM editorial, with Brutopia's clarity — strong type,
   generous whitespace, plain-language amounts.
4. **Refunds and disputes** — admin-configurable cancellation policy, refund
   records reconciled against payment, fee, advance already settled, and the
   recovery obligation when an advance has already left.

## 9. Decisions needed before increment 2

1. **Provider for production.** Razorpay is assumed for India (hosted checkout, UPI,
   Route for connected accounts). It needs a merchant account, KYC and Route
   onboarding before any farmer payout can be automatic. Until then settlement is
   manual and labelled as such.
2. **Does acceptance move the booking to `payment_pending`?** Today: accept →
   `confirmed`, payment requested afterwards. The alternative — accept →
   `payment_pending`, `confirmed` only after payment — is closer to the written
   model but changes a working lifecycle and needs a database reachability change.
3. **Cancellation and refund percentages.** The repository has no defined refund
   policy. None were invented here; an admin-configurable policy is required before
   refunds can be automated.
4. **Platform fee.** Currently 8% on the seeded policy row, applied to the tourist
   total. Confirm the rate, and whether it varies per village.
