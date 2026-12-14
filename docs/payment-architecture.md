# MANVASAM — Payment architecture

**Status: increment 4 of 4 — the 50/50 lifecycle is complete in sandbox.** Schema, money rules, state
machines, provider contract, the server service, the signed webhook and a sandbox
checkout are implemented. Refunds and disputes are **not built yet**; see §8. Live payments are
disabled.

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


---

## 10. Increment 2 — the workflow, as built

### Farmer confirms the price (`202612160002_booking_price_confirmation.sql`)

`confirm_booking_price(booking, actor, total, host_share, note)`:

- the actor must be the assigned host, or a field/super administrator
- only on an approved (`confirmed` / `payment_pending`), unpaid booking
- both amounts positive, host share ≤ total
- the platform fee is **computed by the database** as `total − host_share`
- writes an audit row and notifies the visitor that payment is due
- **EXECUTE granted to `service_role` only.** A SECURITY DEFINER function invoked
  by the farmer would still carry `auth.uid()`, and `guard_booking_updates` refuses
  every non-administrator financial write — verified by probe. So the server action
  checks that the caller owns the booking, then calls this with the service role and
  passes the actor explicitly.

Verified in a rolled-back transaction: tourist refused, host share above total
refused, the assigned host permitted (₹10,000 total / ₹8,500 share → ₹1,500 fee),
one `payment.requested` notification written.

### Service (`features/payments/service.ts`)

- `createPaymentOrder` — authorises the visitor, reads the booking row, computes the
  amount **from the database**, reuses a live order instead of duplicating it, asks
  the provider for an order, records it, audits it.
- `applyVerifiedPayment` — re-checks the guard (paid already, expired, amount
  mismatch), marks the order paid, creates the **advance** ledger row exactly once,
  notifies host and visitor, audits. Safe to call twice.
- `failOrder` — records a failure without touching any settlement.

The advance row is written as **`queued`**, never `paid`: the configured provider has
no connected accounts, so a human must make the transfer. This is the honest state
and it is labelled as such in the note.

### Webhook (`POST /api/payments/webhook`)

Raw body → signature check **before parsing a field** → record the event (unique
`(provider, event_id)` makes a replay a no-op) → apply. Bad signature: `401` and
recorded as unverified. Malformed but signed: `200` with an outcome so the provider
stops retrying. Processing error: `500` so it retries, which is safe because the
event row already exists.

### Sandbox checkout (`/pay/sandbox/[orderId]`)

`noindex`, says plainly that no money moves. The button builds the same signed
payload a provider would send and runs it through `verifyPayment` and
`applyVerifiedPayment` — the real verification path, not a bypass.

### Entry points

- farmer: `/farmer/requests` → **Confirm the price** on an approved request
- visitor: `/bookings/[reference]` → **Pay now** once a price exists

### Still missing (increment 3)

- farmer earnings screen reading `farmer_settlement_ledger` (the rows exist; nothing
  displays them yet)
- administrator settlement queue — rows land as `queued` with no screen to mark a
  real transfer done
- refunds, disputes, cancellation policy
- end-to-end browser run: needs `PAYMENT_SANDBOX_SECRET` set, both migrations
  applied, and a signed-in visitor


---

## 11. Increment 3 — the two dashboards

### Farmer earnings (`/farmer/earnings`)

A new **Your instalments** section reads `farmer_settlement_ledger` through the
farmer's own session, so RLS decides what is visible. Each row shows the booking,
the instalment, the amount in rupees, the status and the date. The copy states what
`queued` and `paid` mean, because the difference matters: queued means a bank
transfer has not happened yet.

### Administrator payments (`/admin/payments`)

Two registers on one page:

- **Settlement queue** — every ledger row in `queued`, `processing` or `failed`,
  with a mandatory **transfer reference** field. Recording a transfer moves the row
  to `paid`, writes the reference and an audit entry. The transition is refused if
  the row is already paid or not payable, so a double-click cannot record two
  payments.
- **Tourist payments** — recent orders with amount, status, verification source and
  date, for reconciliation.

The page says plainly that the provider cannot pay a host directly, so the transfer
is made by hand and recorded here. Nothing on this screen can mark a settlement paid
without a reference.

### Still missing (increment 4)

- refunds and the cancellation policy they depend on
- dispute handling for visit completion (the guard exists; no screen opens a dispute)
- final-instalment eligibility: the ledger supports `final`, but nothing yet sets
  the booking to `completed` and releases it
- a real browser run of the whole chain


---

## 12. Increment 4 — completion, confirmation, dispute, final instalment

### The missing column

The booking lifecycle already referenced a completion time, but
`bookings.completed_at` had **never been created**. The first probe caught it:
`record "v_booking" has no field "completed_at"`. Migration `202612160003` adds it
alongside the three dispute facts.

### Three server workflows (`202612160003_visit_completion.sql`)

| Function | Who | Effect |
|---|---|---|
| `mark_visit_completed` | assigned host, or admin | `confirmed`/`in_progress` → `completed`, stamps `completed_at`, notifies the visitor. Idempotent: a second call changes nothing and notifies nobody. |
| `confirm_visit_completion` | the visitor on the booking | stamps `completion_confirmed_at`, which closes the dispute window early |
| `open_visit_dispute` | the visitor on the booking | `completed` → `disputed`, records the reason, notifies the host and every administrator |

All three are `service_role` only, for the same reason as the price confirmation:
`guard_booking_updates` refuses non-administrator changes into financial states. The
server action authorises the caller and passes the actor explicitly.

Verified in a rolled-back transaction on the live booking: tourist marking completion
**denied**, host marking completion **allowed** (status `completed`, `completed_at`
set), host confirming as the visitor **denied**, visitor confirming **allowed**
(`completion_confirmed_at` set), and a separate probe opening a dispute **allowed**
(status `disputed`, `dispute_opened_at` set).

### Releasing the final instalment

`releaseFinalSettlement()` refuses unless: the order is paid, the visit is recorded
complete, no dispute is open, and the dispute window has closed — **or** the visitor
confirmed completion, which closes it early — **or** an administrator ticks the
override, which is written into the audit row with their id.

The row lands in the ledger as `queued`, never `paid`, and the host is notified.

### Screens

- host: **Mark visit complete** on `/farmer/requests`
- visitor: **Confirm the visit** / **Raise an issue** on `/bookings/[reference]`,
  and a paused-settlement notice when a dispute is open
- administrator: **Final settlements due** on `/admin/payments`, with the override
  checkbox and a release button

### What is still not built

- **Refunds.** No cancellation policy exists in the repository, so no refund
  percentages were invented. A refund record has to reconcile payment, platform fee,
  an advance already transferred, and any recovery obligation — that is a policy
  decision before it is code.
- **Dispute resolution.** A dispute pauses settlement and notifies administrators;
  there is no screen to resolve, refund or release.
- **A real browser run** of the whole chain.
