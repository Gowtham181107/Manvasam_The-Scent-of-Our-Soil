"use client";

import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatMinorUnits } from "@/lib/payments/money";
import {
  completeSandboxPaymentAction,
  confirmPriceAction,
  markSettlementPaidAction,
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
