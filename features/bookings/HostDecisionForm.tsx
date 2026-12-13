"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import { hostDecisionAction, type BookingActionState } from "./actions";

const INITIAL: BookingActionState = {};

/**
 * Accept or decline. The visitor's note and the decision travel in one submit,
 * and the database re-checks that this user is the host of this booking.
 */
export function HostDecisionForm({ bookingReference }: { bookingReference: string }) {
  const { t } = useTranslation();
  const copy = t.farmer.requests;
  const [state, action, pending] = useActionState(hostDecisionAction, INITIAL);

  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="bookingReference" value={bookingReference} />
      <Input name="note" placeholder={copy.decisionNote} maxLength={500} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="accepted" size="sm" disabled={pending}>
          {copy.accept}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="rejected"
          size="sm"
          variant="outline"
          disabled={pending}
        >
          {copy.reject}
        </Button>
      </div>
      {state.error ? (
        <Alert variant="error">{state.error}</Alert>
      ) : state.successMessage ? (
        <Alert variant="success">{state.successMessage}</Alert>
      ) : null}
    </form>
  );
}
