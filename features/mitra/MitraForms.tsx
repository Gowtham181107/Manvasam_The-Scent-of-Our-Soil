"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import type { AssignmentStatus } from "@/types/domain";
import {
  updateAssignmentCoordinationAction,
  updateAssignmentStatusAction,
  type MitraActionState,
} from "./actions";

const INITIAL: MitraActionState = {};

export function AssignmentStatusForm({
  assignmentId,
  bookingReference,
  actions,
}: {
  assignmentId: string;
  bookingReference: string;
  actions: AssignmentStatus[];
}) {
  const { t } = useTranslation();
  const copy = t.mitra.actions;
  const [state, action, pending] = useActionState(updateAssignmentStatusAction, INITIAL);

  const label: Record<string, string> = {
    accepted: copy.accept,
    rejected: copy.decline,
    in_progress: copy.start,
    completed: copy.complete,
  };

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <input type="hidden" name="bookingReference" value={bookingReference} />
      <div className="flex flex-wrap gap-2">
        {actions.map((next) => (
          <Button
            key={next}
            type="submit"
            name="status"
            value={next}
            size="sm"
            variant={next === "rejected" ? "outline" : "default"}
            disabled={pending}
          >
            {label[next] ?? next}
          </Button>
        ))}
      </div>
      {state.error ? (
        <Alert variant="error">{state.error}</Alert>
      ) : state.successMessage ? (
        <Alert variant="success">{state.successMessage}</Alert>
      ) : null}
    </form>
  );
}

export function CoordinationForm({
  assignmentId,
  bookingReference,
  meetingPoint,
  transportNotes,
}: {
  assignmentId: string;
  bookingReference: string;
  meetingPoint: string | null;
  transportNotes: string | null;
}) {
  const { t } = useTranslation();
  const copy = t.mitra.assignments;
  const [state, action, pending] = useActionState(
    updateAssignmentCoordinationAction,
    INITIAL
  );

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <input type="hidden" name="bookingReference" value={bookingReference} />

      <div className="space-y-1.5">
        <Label htmlFor="meeting-point">{copy.meetingPoint}</Label>
        <Input
          id="meeting-point"
          name="meetingPoint"
          defaultValue={meetingPoint ?? ""}
          maxLength={200}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="transport-notes">{copy.transportNotes}</Label>
        <textarea
          id="transport-notes"
          name="transportNotes"
          rows={3}
          maxLength={400}
          defaultValue={transportNotes ?? ""}
          className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
        />
      </div>

      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {copy.save}
      </Button>

      {state.error ? (
        <Alert variant="error">{state.error}</Alert>
      ) : state.successMessage ? (
        <Alert variant="success">{state.successMessage}</Alert>
      ) : null}
    </form>
  );
}
