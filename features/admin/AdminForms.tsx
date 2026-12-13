"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import type { VerifiableKind, MitraOption } from "./repository";
import {
  assignMitraAction,
  configureVillageCapacityAction,
  issueItineraryAction,
  recordVerificationAction,
  setVillageVerificationAction,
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

/**
 * Village capacity configuration.
 *
 * Capacity is a field decision, so the field starts empty and the reason is
 * mandatory: an administrator has to say why this number was approved. Leaving
 * it empty clears the configuration, and bookings then cannot be confirmed.
 */
export function CapacityConfigForm({
  villageId,
  currentCapacity,
}: {
  villageId: string;
  currentCapacity: number | null;
}) {
  const { t } = useTranslation();
  const [state, action, pending] = useActionState(configureVillageCapacityAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="villageId" value={villageId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`capacity-${villageId}`}>
            {t.admin.capacity.dailyLimit}
          </Label>
          <Input
            id={`capacity-${villageId}`}
            name="capacity"
            type="number"
            min={1}
            max={500}
            inputMode="numeric"
            defaultValue={currentCapacity ?? ""}
            placeholder={t.admin.capacity.notConfigured}
            className="field"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`reason-${villageId}`}>{t.admin.capacity.reason}</Label>
          <Input
            id={`reason-${villageId}`}
            name="reason"
            required
            minLength={5}
            maxLength={200}
            placeholder={t.admin.capacity.reasonHint}
            className="field"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? t.admin.capacity.saving : t.admin.capacity.save}
        </Button>
        <span className="text-[11px] leading-5 text-muted-foreground">
          {currentCapacity === null
            ? t.admin.capacity.notConfigured
            : `${t.admin.capacity.current}: ${currentCapacity}`}
        </span>
      </div>

      <Feedback state={state} />
    </form>
  );
}

/** Village verification state, refused while capacity is unconfigured. */
export function VillageVerificationForm({
  villageId,
  currentStatus,
}: {
  villageId: string;
  currentStatus: string;
}) {
  const { t } = useTranslation();
  const [state, action, pending] = useActionState(setVillageVerificationAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="villageId" value={villageId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`status-${villageId}`}>{t.admin.verifications.status}</Label>
          <select
            id={`status-${villageId}`}
            name="status"
            defaultValue={currentStatus}
            className="field"
          >
            <option value="pending_verification">
              {t.villages.verificationBadge.pending_verification}
            </option>
            <option value="under_review">{t.villages.verificationBadge.under_review}</option>
            <option value="verified">{t.villages.verificationBadge.verified}</option>
            <option value="rejected">{t.villages.verificationBadge.rejected}</option>
            <option value="suspended">{t.villages.verificationBadge.suspended}</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`note-${villageId}`}>{t.admin.verifications.note}</Label>
          <Input
            id={`note-${villageId}`}
            name="note"
            maxLength={400}
            placeholder={t.admin.verifications.noteHint}
            className="field"
          />
        </div>
      </div>

      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? t.admin.capacity.saving : t.admin.verifications.record}
      </Button>

      <Feedback state={state} />
    </form>
  );
}
