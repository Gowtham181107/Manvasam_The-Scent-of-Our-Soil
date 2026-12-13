"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import { raiseGrievanceAction, submitReviewAction, type FeedbackActionState } from "./actions";

const INITIAL: FeedbackActionState = {};

const fieldClass =
  "flex h-10 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40";

export function ReviewForm({ bookingReference }: { bookingReference: string }) {
  const { t } = useTranslation();
  const copy = t.feedback;
  const [state, action, pending] = useActionState(submitReviewAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="bookingReference" value={bookingReference} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="rating">{copy.rating}</Label>
          <select id="rating" name="rating" className={fieldClass} defaultValue="5">
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="authenticity">{copy.authenticity}</Label>
          <select
            id="authenticity"
            name="heritageAuthenticityRating"
            className={fieldClass}
            defaultValue="5"
          >
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="comment">{copy.comment}</Label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          maxLength={1000}
          className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
        />
      </div>

      <Button type="submit" size="sm" disabled={pending}>
        {copy.submitReview}
      </Button>

      {state.error ? (
        <Alert variant="error">{state.error}</Alert>
      ) : state.successMessage ? (
        <Alert variant="success">{state.successMessage}</Alert>
      ) : null}
    </form>
  );
}

export function GrievanceForm({ bookingReference }: { bookingReference?: string }) {
  const { t } = useTranslation();
  const copy = t.feedback;
  const [state, action, pending] = useActionState(raiseGrievanceAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      {bookingReference ? (
        <input type="hidden" name="bookingReference" value={bookingReference} />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category">{copy.category}</Label>
          <select id="category" name="category" className={fieldClass} defaultValue="booking">
            <option value="booking">booking</option>
            <option value="safety">safety</option>
            <option value="payment">payment</option>
            <option value="conduct">conduct</option>
            <option value="other">other</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="severity">{copy.severity}</Label>
          <select id="severity" name="severity" className={fieldClass} defaultValue="medium">
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
            <option value="emergency">emergency</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subject">{copy.subject}</Label>
        <Input id="subject" name="subject" required minLength={5} maxLength={140} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">{copy.description}</Label>
        <textarea
          id="description"
          name="description"
          rows={3}
          required
          minLength={10}
          maxLength={1000}
          className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
        />
      </div>

      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {copy.raise}
      </Button>

      {state.error ? (
        <Alert variant="error">{state.error}</Alert>
      ) : state.successMessage ? (
        <Alert variant="success">{state.successMessage}</Alert>
      ) : null}
    </form>
  );
}
