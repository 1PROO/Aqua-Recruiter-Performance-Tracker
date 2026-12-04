"use client";

import * as React from "react";
import { AlertCircle, LogIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { signInAction, type SignInState } from "@/app/(auth)/login/actions";
import { Button, Input, PinInput } from "@/components/ui";

/**
 * Client login form for username + password or numeric PIN authentication.
 */
export function LoginForm() {
  const t = useTranslations("auth");
  const [state, formAction, isPending] = React.useActionState<SignInState, FormData>(
    signInAction,
    null,
  );

  const [username, setUsername] = React.useState("");
  const [pin, setPin] = React.useState("");

  return (
    <form action={formAction} noValidate className="flex min-w-0 flex-col gap-4">
      {state?.error && (
        <div
          role="alert"
          className="border-danger/30 bg-danger-bg text-danger flex items-start gap-2 rounded-md border px-3 py-2.5 text-start text-sm font-medium"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 leading-relaxed">{state.error}</span>
        </div>
      )}

      <Input
        name="username"
        label={t("usernameLabel")}
        placeholder={t("usernamePlaceholder")}
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        dir="ltr"
        className="text-start"
        disabled={isPending}
        required
        error={state?.fieldErrors?.username}
      />

      <PinInput
        name="pin"
        label={t("pinLabel")}
        placeholder={t("pinPlaceholder")}
        value={pin}
        onChange={setPin}
        allowAlphanumeric
        maxLength={72}
        disabled={isPending}
        required
        error={state?.fieldErrors?.pin}
      />

      <Button type="submit" variant="primary" size="lg" loading={isPending} className="mt-1 w-full">
        {!isPending && <LogIn className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />}
        <span>{isPending ? t("signingIn") : t("signInButton")}</span>
      </Button>
    </form>
  );
}
