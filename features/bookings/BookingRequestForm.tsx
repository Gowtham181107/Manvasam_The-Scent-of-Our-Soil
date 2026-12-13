"use client";

import { useActionState, useId, useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import { isAwaitingCapacityConfiguration } from "@/lib/bookings/capacity-policy";
import { idempotencyKeyFromFormId } from "@/lib/bookings/idempotency";
import type { SupportedLocale } from "@/types/i18n";
import type { CapacitySnapshot } from "@/types/domain";
import {
  cancelBookingAction,
  checkAvailabilityAction,
  createBookingRequestAction,
  type BookingActionState,
} from "./actions";

const INITIAL: BookingActionState = {};

const fieldClass =
  "flex h-11 w-full rounded border border-border bg-surface-elevated px-3 py-2 text-[15px] text-foreground focus-visible:border-forest-soft focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-forest/30";

export interface BookingOption {
  id: string;
  label: string;
  meta?: string;
}

export interface BookingFormProps {
  villageId: string;
  villageName: string;
  locale: SupportedLocale;
  hosts: BookingOption[];
  experiences: BookingOption[];
  stays: BookingOption[];
  food: BookingOption[];
}

export function BookingRequestForm({
  villageId,
  villageName,
  locale,
  hosts,
  experiences,
  stays,
  food,
}: BookingFormProps) {
  const { t } = useTranslation();
  const copy = t.tourist.book;

  const [state, action, pending] = useActionState(createBookingRequestAction, INITIAL);
  const [availability, setAvailability] = useState<CapacitySnapshot[] | null>(null);
  const [checked, setChecked] = useState(false);

  // One key per attempt. `useId()` is stable between the server render and
  // hydration, so a retried submit of the same attempt reuses the key and the
  // database returns the original request. Once a request has been accepted its
  // reference is folded in, so the next submission is a new attempt rather than
  // a retry of the last one.
  const formId = useId();
  const idempotencyKey = idempotencyKeyFromFormId(
    `${formId}-${state.bookingReference ?? "new"}`
  );
  const [checking, startChecking] = useTransition();

  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const [hostId, setHostId] = useState(hosts[0]?.id ?? "");

  function onCheck() {
    if (!arrival || !departure) return;
    startChecking(async () => {
      const snapshot = await checkAvailabilityAction(
        villageId,
        arrival,
        departure,
        hostId || null
      );
      setAvailability(snapshot);
      setChecked(true);
    });
  }

  const capacityUnconfigured = isAwaitingCapacityConfiguration(null, availability ?? []);

  const blockedNights = (availability ?? []).filter(
    (night) => night.isBlocked || (night.remaining !== null && night.remaining < 1)
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif text-[1.25rem] font-semibold">
          {copy.title} · {villageName}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">{copy.subtitle}</p>

        <form action={action} className="space-y-5">
          <input type="hidden" name="villageId" value={villageId} />
          <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

          {hosts.length > 0 ? (
            <div className="space-y-1.5">
              <Label htmlFor="host">{t.tourist.discover.custodians}</Label>
              <select
                id="host"
                name="farmerId"
                className={fieldClass}
                value={hostId}
                onChange={(event) => setHostId(event.target.value)}
              >
                {hosts.map((host) => (
                  <option key={host.id} value={host.id}>
                    {host.label}
                    {host.meta ? ` · ${host.meta}` : ""}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-foreground">{copy.dates}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="arrival">{copy.arrival}</Label>
                <Input
                  id="arrival"
                  name="arrivalDate"
                  type="date"
                  required
                  value={arrival}
                  onChange={(event) => {
                    setArrival(event.target.value);
                    setChecked(false);
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="departure">{copy.departure}</Label>
                <Input
                  id="departure"
                  name="departureDate"
                  type="date"
                  required
                  value={departure}
                  onChange={(event) => {
                    setDeparture(event.target.value);
                    setChecked(false);
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCheck}
                disabled={checking || !arrival || !departure}
              >
                {checking ? copy.checking : copy.check}
              </Button>
              {checked ? (
                blockedNights.length === 0 ? (
                  <span className="text-sm font-semibold text-forest">{copy.available}</span>
                ) : (
                  <span className="text-sm font-semibold text-terracotta-deep">
                    {copy.unavailable}
                  </span>
                )
              ) : null}
            </div>

            {checked && capacityUnconfigured ? (
              <Alert variant="warning">
                {t.explore.pendingVerificationNote}
              </Alert>
            ) : null}

            {checked && availability ? (
              <ul className="space-y-1 text-xs text-muted-foreground">
                {availability.map((night) => (
                  <li key={night.holdDate} className="flex justify-between gap-4">
                    <span>{night.holdDate}</span>
                    <span>
                      {night.isBlocked
                        ? copy.unavailable
                        : night.remaining === null
                          ? copy.available
                          : `${night.remaining} / ${night.capacity ?? "—"}`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="visitors">{copy.visitors}</Label>
            <Input
              id="visitors"
              name="visitorCount"
              type="number"
              min="1"
              max="20"
              defaultValue="2"
              required
            />
          </div>

          {experiences.length > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                {copy.experiences}
              </legend>
              {experiences.map((experience) => (
                <label key={experience.id} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="experienceIds"
                    value={experience.id}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    {experience.label}
                    {experience.meta ? (
                      <span className="ml-1 text-xs text-muted-foreground">
                        ({experience.meta})
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </fieldset>
          ) : null}

          {stays.length > 0 ? (
            <div className="space-y-1.5">
              <Label htmlFor="stay">{copy.stay}</Label>
              <select id="stay" name="accommodationId" className={fieldClass} defaultValue="">
                <option value="">{copy.noStay}</option>
                {stays.map((stay) => (
                  <option key={stay.id} value={stay.id}>
                    {stay.label}
                    {stay.meta ? ` · ${stay.meta}` : ""}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {food.length > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">{copy.food}</legend>
              {food.map((meal) => (
                <label key={meal.id} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="foodIds"
                    value={meal.id}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    {meal.label}
                    {meal.meta ? (
                      <span className="ml-1 text-xs text-muted-foreground">
                        ({meal.meta})
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </fieldset>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="language">{copy.language}</Label>
            <select
              id="language"
              name="preferredLanguage"
              className={fieldClass}
              defaultValue={locale}
            >
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="languageAssistanceRequired"
              className="h-4 w-4"
            />
            {copy.assistance}
          </label>

          <div className="space-y-1.5">
            <Label htmlFor="dietary">{copy.dietary}</Label>
            <Input id="dietary" name="dietaryNotes" maxLength={500} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="requests">{copy.requests}</Label>
            <textarea
              id="requests"
              name="specialRequests"
              rows={3}
              maxLength={1000}
              className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            />
          </div>

          <Alert variant="info">{copy.sandbox}</Alert>
          <p className="text-xs text-muted-foreground">{copy.hostNote}</p>

          <Button type="submit" disabled={pending || (checked && blockedNights.length > 0)}>
            {copy.submit}
          </Button>

          {state.error ? (
            <Alert variant="error">{state.error}</Alert>
          ) : state.successMessage ? (
            <Alert variant="success">{state.successMessage}</Alert>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

export function CancelBookingForm({ bookingReference }: { bookingReference: string }) {
  const { t } = useTranslation();
  const copy = t.tourist.detail;
  const [state, action, pending] = useActionState(cancelBookingAction, INITIAL);

  return (
    <form action={action} className="mt-4 space-y-2">
      <input type="hidden" name="bookingReference" value={bookingReference} />
      <Input name="reason" placeholder={copy.cancelReason} minLength={5} maxLength={400} required />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {copy.cancel}
      </Button>
      {state.error ? (
        <p className="text-xs text-terracotta-deep">{state.error}</p>
      ) : state.successMessage ? (
        <p className="text-xs text-forest">{state.successMessage}</p>
      ) : null}
    </form>
  );
}
