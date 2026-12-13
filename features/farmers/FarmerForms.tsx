"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import {
  setAvailabilityBlockAction,
  submitAccommodationAction,
  submitExperienceAction,
  toggleExperienceAction,
  updateFarmerSettingsAction,
  type FarmerActionState,
} from "./actions";

const INITIAL: FarmerActionState = {};

function Feedback({ state }: { state: FarmerActionState }) {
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

const fieldClass =
  "flex h-10 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40";

export function ExperienceForm() {
  const { t } = useTranslation();
  const copy = t.farmer.experiences;
  const [state, action, pending] = useActionState(submitExperienceAction, INITIAL);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.newExperience}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="exp-title">{copy.nameField}</Label>
            <Input id="exp-title" name="titleEn" required maxLength={140} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exp-category">{copy.category}</Label>
              <select
                id="exp-category"
                name="category"
                className={fieldClass}
                defaultValue="agricultural_learning"
              >
                <option value="agricultural_learning">Agricultural learning</option>
                <option value="seed_crop_knowledge">Seed &amp; crop knowledge</option>
                <option value="millet_food_workshop">Millet food workshop</option>
                <option value="traditional_craft">Traditional craft</option>
                <option value="indigenous_farming">Indigenous farming</option>
                <option value="culinary_cultural">Culinary &amp; cultural</option>
                <option value="ecological_nature">Ecological / nature</option>
                <option value="knowledge_sharing">Knowledge sharing</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-duration">{copy.duration}</Label>
              <Input
                id="exp-duration"
                name="durationHours"
                type="number"
                step="0.5"
                min="0.5"
                max="12"
                defaultValue="3"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-max">{copy.maxParticipants}</Label>
            <Input
              id="exp-max"
              name="maxParticipants"
              type="number"
              min="1"
              max="50"
              defaultValue="6"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-description">{copy.description}</Label>
            <textarea
              id="exp-description"
              name="descriptionEn"
              rows={4}
              minLength={20}
              maxLength={1200}
              required
              className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            />
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="photographyAllowed" className="h-4 w-4" />
              Photography allowed
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="requiresMitraTranslation"
                className="h-4 w-4"
              />
              A Mitra is needed for language support
            </label>
          </div>

          <Button type="submit" disabled={pending}>
            {copy.save}
          </Button>
          <Feedback state={state} />
        </form>
      </CardContent>
    </Card>
  );
}

export function AccommodationForm() {
  const [state, action, pending] = useActionState(submitAccommodationAction, INITIAL);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit a stay</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="acc-name">Name of the stay</Label>
            <Input id="acc-name" name="name" required maxLength={120} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="acc-type">Type</Label>
            <select
              id="acc-type"
              name="accommodationType"
              className={fieldClass}
              defaultValue="homestay"
            >
              <option value="homestay">Homestay</option>
              <option value="farm_stay">Farm stay</option>
              <option value="guesthouse">Guesthouse</option>
              <option value="hotel">Hotel</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="acc-guests">Maximum guests</Label>
            <Input
              id="acc-guests"
              name="maxGuests"
              type="number"
              min="1"
              max="30"
              defaultValue="4"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="acc-description">Description</Label>
            <textarea
              id="acc-description"
              name="description"
              rows={3}
              minLength={20}
              maxLength={1200}
              required
              className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="acc-amenities">Amenities (comma separated, optional)</Label>
            <Input id="acc-amenities" name="amenities" maxLength={300} />
          </div>

          <Button type="submit" disabled={pending}>
            Submit for verification
          </Button>
          <Feedback state={state} />
        </form>
      </CardContent>
    </Card>
  );
}

export function AvailabilitySettingsForm({
  maxVisitors,
  isAccepting,
}: {
  maxVisitors: number | null;
  isAccepting: boolean;
}) {
  const { t } = useTranslation();
  const copy = t.farmer.availability;
  const [state, action, pending] = useActionState(updateFarmerSettingsAction, INITIAL);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cap-max">{copy.capacityLabel}</Label>
            <Input
              id="cap-max"
              name="maxVisitorsPerSession"
              type="number"
              min="1"
              max="50"
              defaultValue={maxVisitors ?? 4}
              required
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="isAcceptingBookings"
              defaultChecked={isAccepting}
              className="h-4 w-4"
            />
            {copy.acceptingLabel}
          </label>

          <Button type="submit" disabled={pending}>
            {copy.saveCapacity}
          </Button>
          <Feedback state={state} />
        </form>
      </CardContent>
    </Card>
  );
}

export function BlockDateForm() {
  const { t } = useTranslation();
  const copy = t.farmer.availability;
  const [state, action, pending] = useActionState(setAvailabilityBlockAction, INITIAL);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.blockDate}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <input type="hidden" name="isBlocked" value="true" />
          <div className="space-y-1.5">
            <Label htmlFor="block-date">{copy.blockDate}</Label>
            <Input id="block-date" name="blockDate" type="date" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="block-reason">{copy.reason}</Label>
            <Input id="block-reason" name="reason" maxLength={200} />
          </div>
          <Button type="submit" variant="secondary" disabled={pending}>
            {copy.block}
          </Button>
          <Feedback state={state} />
        </form>
      </CardContent>
    </Card>
  );
}

export function ReopenDateForm({ blockDate }: { blockDate: string }) {
  const { t } = useTranslation();
  const [state, action, pending] = useActionState(setAvailabilityBlockAction, INITIAL);

  return (
    <form action={action} className="inline">
      <input type="hidden" name="isBlocked" value="false" />
      <input type="hidden" name="blockDate" value={blockDate} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {t.farmer.availability.unblock}
      </Button>
      {state.error ? <span className="ml-2 text-xs text-terracotta-deep">{state.error}</span> : null}
    </form>
  );
}

export function ToggleExperienceForm({
  experienceId,
  isActive,
}: {
  experienceId: string;
  isActive: boolean;
}) {
  const { t } = useTranslation();
  const [state, action, pending] = useActionState(toggleExperienceAction, INITIAL);

  return (
    <form action={action} className="inline">
      <input type="hidden" name="experienceId" value={experienceId} />
      <input type="hidden" name="nextActive" value={isActive ? "false" : "true"} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isActive ? t.farmer.experiences.paused : t.farmer.experiences.active}
      </Button>
      {state.error ? <span className="ml-2 text-xs text-terracotta-deep">{state.error}</span> : null}
    </form>
  );
}
