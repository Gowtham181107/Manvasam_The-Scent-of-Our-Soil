"use client";

import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatMinorUnits } from "@/lib/payments/money";
import {
  completeSandboxPaymentAction,
  quoteBookingAction,
  confirmCompletionAction,
  confirmPriceAction,
  markSettlementPaidAction,
  markVisitCompletedAction,
  openDisputeAction,
  releaseFinalSettlementAction,
  startPaymentAction,
  type PaymentActionState,
} from "./actions";

const INITIAL: PaymentActionState = {};

function Feedback({ state }: { state: PaymentActionState }) {
  if (state.error) {
    return (
      <Alert variant="error" className="mt-3">
        {state.error}
      </Alert>
    );
  }
  if (state.successMessage) {
    return (
      <Alert variant="success" className="mt-3">
        {state.successMessage}
      </Alert>
    );
  }
  return null;
}

/** The visitor's entry point to checkout. */
export function StartPaymentForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(startPaymentAction, INITIAL);

  return (
    <div>
      <form action={action}>
        <input type="hidden" name="bookingId" value={bookingId} />
        <Button type="submit" disabled={pending}>
          {pending ? "Opening checkout…" : "Pay now"}
        </Button>
      </form>
      <Feedback state={state} />
    </div>
  );
}

/**
 * The sandbox checkout button.
 *
 * The page around it says plainly that this is a simulation; the button performs
 * the same signed verification a real provider webhook would.
 */
export function SandboxPayForm({
  providerOrderId,
  amountMinor,
}: {
  providerOrderId: string;
  amountMinor: number;
}) {
  const [state, action, pending] = useActionState(completeSandboxPaymentAction, INITIAL);

  return (
    <div>
      <form action={action}>
        <input type="hidden" name="providerOrderId" value={providerOrderId} />
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Verifying…" : `Pay ${formatMinorUnits(amountMinor)} (sandbox)`}
        </Button>
      </form>
      <Feedback state={state} />
    </div>
  );
}

/**
 * The host confirms the agreed total and their own share.
 *
 * Both figures are entered here but neither is trusted: the server re-reads the
 * booking, checks the caller is the assigned host, and the database computes the
 * platform fee from the two numbers.
 */
export function ConfirmPriceForm({
  bookingId,
  totalAmountInr,
  farmerAllocationInr,
}: {
  bookingId: string;
  totalAmountInr: number;
  farmerAllocationInr: number;
}) {
  const [state, action, pending] = useActionState(confirmPriceAction, INITIAL);
  const priced = totalAmountInr > 0;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="bookingId" value={bookingId} />

      <p className="font-label text-terracotta-deep">
        {priced ? "Agreed price (you may correct it until payment)" : "Confirm the price"}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`total-${bookingId}`}>Total the visitor pays (₹)</Label>
          <Input
            id={`total-${bookingId}`}
            name="totalInr"
            type="number"
            min={1}
            step="0.01"
            inputMode="decimal"
            required
            defaultValue={priced ? totalAmountInr.toFixed(2) : ""}
            className="field"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`share-${bookingId}`}>Your share (₹)</Label>
          <Input
            id={`share-${bookingId}`}
            name="farmerShareInr"
            type="number"
            min={1}
            step="0.01"
            inputMode="decimal"
            required
            defaultValue={priced ? farmerAllocationInr.toFixed(2) : ""}
            className="field"
          />
        </div>
      </div>

      <Input name="note" maxLength={200} placeholder="Note to yourself (optional)" className="field" />

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving…" : priced ? "Update price" : "Confirm price and request payment"}
      </Button>

      <Feedback state={state} />
    </form>
  );
}

/**
 * Records a transfer an administrator has actually made.
 *
 * The reference is mandatory: a settlement marked paid without a UTR or bank
 * reference is unverifiable later, which is exactly the situation this screen
 * exists to prevent.
 */
export function SettlementPaidForm({ settlementId }: { settlementId: string }) {
  const [state, action, pending] = useActionState(markSettlementPaidAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="settlementId" value={settlementId} />
      <div className="min-w-[180px] flex-1">
        <Label htmlFor={`utr-${settlementId}`} className="text-[11px]">
          Transfer reference
        </Label>
        <Input
          id={`utr-${settlementId}`}
          name="providerReference"
          required
          minLength={4}
          maxLength={64}
          placeholder="UTR / bank reference"
          className="field mt-1"
        />
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Recording…" : "Record transfer"}
      </Button>
      <div className="w-full">
        <Feedback state={state} />
      </div>
    </form>
  );
}

/** The host records that the visit happened. */
export function MarkVisitCompletedForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(markVisitCompletedAction, INITIAL);

  return (
    <form action={action} className="mt-4 border-t border-outline/20 pt-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <p className="font-label text-terracotta-deep">After the visit</p>
      <p className="mt-1 mb-3 text-[12px] leading-5 text-muted-foreground">
        Record that the visit took place. Your final instalment becomes eligible once
        the visitor confirms, or the dispute window closes.
      </p>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Recording…" : "Mark visit complete"}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

/** The visitor confirms the visit, or raises an issue. */
export function CompletionForms({ bookingId }: { bookingId: string }) {
  const [confirmState, confirmForm, confirmPending] = useActionState(confirmCompletionAction, INITIAL);
  const [disputeState, disputeForm, disputePending] = useActionState(openDisputeAction, INITIAL);

  return (
    <div className="mt-4 rounded-[2px] border border-outline/25 bg-surface-elevated p-4">
      <p className="font-label text-terracotta-deep">Your visit is recorded as complete</p>
      <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
        Confirm it, or tell us if something went wrong. Raising an issue pauses the
        host&apos;s final payment while an administrator reviews it.
      </p>

      <form action={confirmForm} className="mt-3">
        <input type="hidden" name="bookingId" value={bookingId} />
        <Button type="submit" size="sm" disabled={confirmPending}>
          {confirmPending ? "Confirming…" : "Confirm the visit"}
        </Button>
      </form>
      <Feedback state={confirmState} />

      <form action={disputeForm} className="mt-4 border-t border-outline/20 pt-4">
        <input type="hidden" name="bookingId" value={bookingId} />
        <Label htmlFor={`dispute-${bookingId}`} className="text-[11px]">
          Something went wrong?
        </Label>
        <textarea
          id={`dispute-${bookingId}`}
          name="reason"
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          className="field mt-1"
          placeholder="What happened, in your own words"
        />
        <Button type="submit" size="sm" variant="outline" className="mt-2" disabled={disputePending}>
          {disputePending ? "Sending…" : "Raise an issue"}
        </Button>
        <Feedback state={disputeState} />
      </form>
    </div>
  );
}

/** An administrator releases the final instalment. */
export function ReleaseFinalForm({
  bookingId,
  disputeOpen,
}: {
  bookingId: string;
  disputeOpen: boolean;
}) {
  const [state, action, pending] = useActionState(releaseFinalSettlementAction, INITIAL);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <input type="checkbox" name="overrideWindow" className="h-3.5 w-3.5" />
        Release before the dispute window closes
      </label>
      <Button type="submit" size="sm" disabled={pending || disputeOpen}>
        {pending ? "Releasing…" : "Release final instalment"}
      </Button>
      {disputeOpen ? (
        <p className="text-[11px] text-terracotta-deep">
          A dispute is open. Resolve it before releasing.
        </p>
      ) : null}
      <Feedback state={state} />
    </form>
  );
}

/** Asks the platform to price an accepted booking that has no amount yet. */
export function QuoteBookingForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(quoteBookingAction, INITIAL);

  return (
    <div className="mt-3">
      <form action={action}>
        <input type="hidden" name="bookingId" value={bookingId} />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Pricing…" : "Get the platform quote"}
        </Button>
      </form>
      <Feedback state={state} />
    </div>
  );
}
