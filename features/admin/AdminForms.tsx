"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import type { VerifiableKind, MitraOption } from "./repository";
import {
  assignMitraAction,
  issueItineraryAction,
  recordVerificationAction,
  updateGrievanceAction,
  type AdminActionState,
} from "./actions";

const INITIAL: AdminActionState = {};

const fieldClass =
  "flex h-10 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40";

function Feedback({ state }: { state: AdminActionState }) {
  if (state.error) return <Alert variant="error" className="mt-2">{state.error}</Alert>;
  if (state.successMessage) return <Alert variant="success" className="mt-2">{state.successMessage}</Alert>;
  return null;
}

export function VerificationDecisionForm({
  kind,
  id,
}: {
  kind: VerifiableKind;
  id: string;
}) {
  const { t } = useTranslation();
  const copy = t.admin.verifications;
  const [state, action, pending] = useActionState(recordVerificationAction, INITIAL);

  return (
    <div>
      <form action={action} className="flex flex-wrap gap-2">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <Button type="submit" name="decision" value="verified" size="sm" disabled={pending}>
          {copy.verify}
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
        <Button
          type="submit"
          name="decision"
          value="suspended"
          size="sm"
          variant="ghost"
          disabled={pending}
        >
          {copy.suspend}
        </Button>
      </form>
      <Feedback state={state} />
    </div>
  );
}

export function AssignMitraForm({
  bookingId,
  farmerId,
  mitras,
}: {
  bookingId: string;
  farmerId: string | null;
  mitras: MitraOption[];
}) {
  const { t } = useTranslation();
  const copy = t.admin.bookings;
  const [state, action, pending] = useActionState(assignMitraAction, INITIAL);

  return (
    <div>
      <form action={action} className="space-y-2">
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="farmerId" value={farmerId ?? ""} />

        <div className="space-y-1.5">
          <Label htmlFor={`mitra-${bookingId}`}>{copy.assignMitra}</Label>
          <select
            id={`mitra-${bookingId}`}
            name="mitraId"
            className={fieldClass}
            required
            defaultValue=""
          >
            <option value="" disabled>
              {copy.chooseMitra}
            </option>
            {mitras
              .filter((mitra) => mitra.isActive)
              .map((mitra) => (
                <option key={mitra.id} value={mitra.id}>
                  {mitra.name}
                  {mitra.villageName ? ` · ${mitra.villageName}` : ""}
                  {mitra.languages.length ? ` · ${mitra.languages.join("/")}` : ""}
                </option>
              ))}
          </select>
        </div>

        <Input name="instructions" placeholder={copy.instructions} maxLength={500} />

        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {copy.assign}
        </Button>
      </form>
      <Feedback state={state} />
    </div>
  );
}

export function GrievanceUpdateForm({
  grievanceId,
  currentStatus,
}: {
  grievanceId: string;
  currentStatus: string;
}) {
  const { t } = useTranslation();
  const copy = t.admin.grievances;
  const [state, action, pending] = useActionState(updateGrievanceAction, INITIAL);

  return (
    <div>
      <form action={action} className="space-y-2">
        <input type="hidden" name="id" value={grievanceId} />

        <select name="status" className={fieldClass} defaultValue={currentStatus}>
          <option value="open">open</option>
          <option value="in_review">in review</option>
          <option value="escalated">escalated</option>
          <option value="resolved">resolved</option>
          <option value="closed">closed</option>
        </select>

        <Input name="resolutionNotes" placeholder={copy.notes} maxLength={1000} />

        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {copy.update}
        </Button>
      </form>
      <Feedback state={state} />
    </div>
  );
}

export function IssueItineraryForm({ bookingId }: { bookingId: string }) {
  const { t } = useTranslation();
  const copy = t.admin.itinerary;
  const [state, action, pending] = useActionState(issueItineraryAction, INITIAL);

  const slots = [
    { name: "morning", label: copy.morning },
    { name: "afternoon", label: copy.afternoon },
    { name: "evening", label: copy.evening },
    { name: "night", label: copy.night },
  ] as const;

  return (
    <div className="mt-4 border-t border-border pt-3">
      <form action={action} className="space-y-2">
        <input type="hidden" name="bookingId" value={bookingId} />
        {slots.map((slot) => (
          <div key={slot.name} className="space-y-1">
            <Label htmlFor={`${bookingId}-${slot.name}`} className="text-xs">
              {slot.label}
            </Label>
            <Input
              id={`${bookingId}-${slot.name}`}
              name={slot.name}
              maxLength={200}
              placeholder={slot.label}
            />
          </div>
        ))}
        <Button type="submit" size="sm" disabled={pending}>
          {copy.issueAction}
        </Button>
      </form>
      <Feedback state={state} />
    </div>
  );
}
