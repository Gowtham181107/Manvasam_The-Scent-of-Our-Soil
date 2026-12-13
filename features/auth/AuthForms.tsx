"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslation } from "@/hooks/useTranslation";
import { SELF_REGISTRABLE_ROLES } from "@/lib/rbac/roles";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  registerAction,
  signInAction,
  type AuthActionState,
} from "./actions";

const initialState: AuthActionState = {};

export function LoginForm({
  redirectTo,
  supabaseConfigured,
  reason,
}: {
  redirectTo?: string;
  supabaseConfigured: boolean;
  reason?: string;
}) {
  const { t } = useTranslation();
  const [state, formAction, pending] = useActionState(signInAction, initialState);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">{t.auth.loginTitle}</CardTitle>
        <CardDescription>{t.auth.loginSubtitle}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!supabaseConfigured ? (
          <Alert variant="warning">{t.auth.demoNotice}</Alert>
        ) : null}
        {reason === "auth_required" ? (
          <Alert variant="info">{t.auth.loginSubtitle}</Alert>
        ) : null}
        {reason === "account_inactive" ? (
          <Alert variant="warning">
            {t.status.accountStatus}: {t.status.suspended} / {t.status.deactivated}
          </Alert>
        ) : null}
        {reason === "callback_failed" ? (
          <Alert variant="error">
            Authentication callback could not be verified. Please sign in again.
          </Alert>
        ) : null}
        {state.error ? <Alert variant="error">{state.error}</Alert> : null}

        <form action={formAction} className="space-y-4">
          {redirectTo ? (
            <input type="hidden" name="redirectTo" value={redirectTo} />
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="login-email">{t.auth.emailLabel}</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">{t.auth.passwordLabel}</Label>
            <Input
              id="login-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
            />
          </div>

          <Button type="submit" disabled={pending} className="w-full" size="lg">
            {t.auth.submitSignIn}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-between text-xs text-muted-foreground">
        <span>{t.auth.noAccount}</span>
        <Link href="/register" className="font-semibold text-forest hover:underline">
          {t.nav.register}
        </Link>
      </CardFooter>
    </Card>
  );
}

export function RegisterForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const { t, locale } = useTranslation();
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle className="text-2xl">{t.auth.registerTitle}</CardTitle>
        <CardDescription>{t.auth.registerSubtitle}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!supabaseConfigured ? (
          <Alert variant="warning">{t.auth.demoNotice}</Alert>
        ) : null}
        {state.error ? <Alert variant="error">{state.error}</Alert> : null}
        {state.successMessage ? (
          <Alert variant="success">{state.successMessage}</Alert>
        ) : null}

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="preferredLanguage" value={locale} />

          <div className="space-y-1.5">
            <Label htmlFor="reg-name">{t.auth.fullNameLabel}</Label>
            <Input id="reg-name" name="fullName" type="text" required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">{t.auth.emailLabel}</Label>
            <Input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="reg-code">{t.auth.phoneCountryLabel}</Label>
              <Input
                id="reg-code"
                name="phoneCountryCode"
                type="text"
                defaultValue="+91"
                required
              />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="reg-phone">{t.auth.phoneNumberLabel}</Label>
              <Input
                id="reg-phone"
                name="phoneNumber"
                type="tel"
                inputMode="numeric"
                placeholder="9876543210"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-role">{t.auth.roleLabel}</Label>
            <select
              id="reg-role"
              name="intendedRole"
              defaultValue="tourist"
              className="flex h-10 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            >
              {SELF_REGISTRABLE_ROLES.map((role) => (
                <option key={role} value={role}>
                  {t.auth.roles[role]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">{t.auth.passwordLabel}</Label>
            <Input
              id="reg-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-3 text-xs leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              name="consentAccepted"
              required
              className="mt-0.5 h-4 w-4 rounded border-border accent-forest"
            />
            <span>{t.auth.consentLabel}</span>
          </label>

          <Button type="submit" disabled={pending} className="w-full" size="lg">
            {t.auth.submitRegister}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-between text-xs text-muted-foreground">
        <span>{t.auth.hasAccount}</span>
        <Link href="/login" className="font-semibold text-forest hover:underline">
          {t.nav.signIn}
        </Link>
      </CardFooter>
    </Card>
  );
}
