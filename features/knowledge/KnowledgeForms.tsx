"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import type { KnowledgePermissionLevel } from "@/types/domain";
import {
  createKnowledgeEntryAction,
  withdrawKnowledgeEntryAction,
  type KnowledgeActionState,
} from "./actions";

const INITIAL: KnowledgeActionState = {};

const fieldClass =
  "flex h-10 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40";

export interface ConsentOption {
  id: string;
  scopeSummary: string;
  agreementType: string;
}

export function KnowledgeEntryForm({
  villageId,
  consents,
}: {
  villageId: string;
  consents: ConsentOption[];
}) {
  const { t } = useTranslation();
  const copy = t.farmer.knowledge;
  const [state, action, pending] = useActionState(createKnowledgeEntryAction, INITIAL);

  const levels: { value: KnowledgePermissionLevel; label: string }[] = [
    { value: "public", label: copy.levelPublic },
    { value: "attributed_public", label: copy.levelAttributed },
    { value: "on_request", label: copy.levelOnRequest },
    { value: "restricted", label: copy.levelRestricted },
    { value: "sacred_excluded", label: copy.levelSacred },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.newEntry}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <input type="hidden" name="villageId" value={villageId} />

          <div className="space-y-1.5">
            <Label htmlFor="kn-title">{copy.titleField}</Label>
            <Input id="kn-title" name="titleEn" required maxLength={160} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="kn-summary">{copy.summaryField}</Label>
            <textarea
              id="kn-summary"
              name="summary"
              rows={3}
              minLength={10}
              maxLength={600}
              required
              className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="kn-body">{copy.bodyField}</Label>
            <textarea
              id="kn-body"
              name="body"
              rows={4}
              maxLength={4000}
              className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="kn-level">{copy.permissionLevel}</Label>
            <select
              id="kn-level"
              name="permissionLevel"
              className={fieldClass}
              defaultValue="restricted"
            >
              {levels.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">{copy.consentRequired}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="kn-attribution">{copy.attribution}</Label>
              <Input id="kn-attribution" name="attributionName" required maxLength={120} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kn-role">{copy.attributionRole}</Label>
              <Input id="kn-role" name="attributionRole" maxLength={120} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="kn-consent">{copy.consentAgreement}</Label>
            <select id="kn-consent" name="consentAgreementId" className={fieldClass} defaultValue="">
              <option value="">— none recorded —</option>
              {consents.map((consent) => (
                <option key={consent.id} value={consent.id}>
                  {consent.agreementType} · {consent.scopeSummary.slice(0, 60)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="attributionConsent" className="h-4 w-4" />
              {copy.attributionConsent}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="photographyAllowed" className="h-4 w-4" />
              {copy.photography}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="recordingAllowed" className="h-4 w-4" />
              {copy.recording}
            </label>
          </div>

          <Button type="submit" disabled={pending}>
            {copy.save}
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

export function WithdrawKnowledgeForm({ entryId }: { entryId: string }) {
  const { t } = useTranslation();
  const copy = t.farmer.knowledge;
  const [state, action, pending] = useActionState(withdrawKnowledgeEntryAction, INITIAL);

  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="entryId" value={entryId} />
      <Input
        name="reason"
        placeholder={copy.withdrawReason}
        minLength={5}
        maxLength={400}
        required
      />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {copy.withdraw}
      </Button>
      {state.error ? (
        <p className="text-xs text-terracotta-deep">{state.error}</p>
      ) : state.successMessage ? (
        <p className="text-xs text-forest">{state.successMessage}</p>
      ) : null}
    </form>
  );
}
