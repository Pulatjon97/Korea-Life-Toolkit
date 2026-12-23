"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useI18n } from "@/i18n/client";
import { errorText } from "@/i18n/messages";
import { ApiError } from "@/lib/api";
import { authClient, authMessage } from "@/lib/auth-client";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useForm } from "@/components/ui/use-form";
import { NewPasswordField, PasswordField } from "./password-field";
import { currentPassword, email, newPassword, personName } from "./rules";

function useEnterApp() {
  const router = useRouter();
  return () => {
    router.push("/dashboard");
    router.refresh();
  };
}

type EmailFieldProps = { value: string; error?: string; onChange: (value: string) => void };

function EmailField({ value, error, onChange }: EmailFieldProps) {
  const { m } = useI18n();
  return (
    <Field label={m.auth.email} error={error}>
      {(control) => (
        <input
          {...control}
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

export function SignInForm() {
  const { m } = useI18n();
  const enter = useEnterApp();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: { email: "", password: "" },
    schema: z.object({ email, password: currentPassword }),
    toInput: (form) => form,
    onSubmit: async (input) => {
      const { error } = await authClient.signIn.email(input);
      if (error) throw new ApiError(authMessage(error), error.status);
      enter();
    },
  });
  return (
    <form {...formProps} className="space-y-5">
      <EmailField value={values.email} error={errors.email} onChange={(v) => set("email", v)} />
      <div>
        <PasswordField
          label={m.auth.password}
          autoComplete="current-password"
          value={values.password}
          error={errors.password}
          onChange={(v) => set("password", v)}
        />
        <Link
          href="/forgot-password"
          className="link mt-2 inline-flex min-h-9 items-center text-sm"
        >
          {m.auth.forgot}
        </Link>
      </div>
      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {m.auth.signIn}
      </Button>
    </form>
  );
}

export function SignUpForm() {
  const { m } = useI18n();
  const enter = useEnterApp();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: { name: "", email: "", password: "" },
    schema: z.object({
      name: personName,
      email,
      password: newPassword,
    }),
    toInput: (form) => form,
    onSubmit: async (input) => {
      const { error } = await authClient.signUp.email(input);
      if (error) throw new ApiError(authMessage(error), error.status);
      enter();
    },
  });
  return (
    <form {...formProps} className="space-y-5">
      <Field label={m.auth.name} error={errors.name} hint={m.auth.nameHint}>
        {(control) => (
          <input
            {...control}
            autoComplete="name"
            maxLength={80}
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
          />
        )}
      </Field>
      <EmailField value={values.email} error={errors.email} onChange={(v) => set("email", v)} />
      <NewPasswordField
        label={m.auth.password}
        value={values.password}
        error={errors.password}
        onChange={(v) => set("password", v)}
      />
      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {m.auth.createAccount}
      </Button>
    </form>
  );
}

export function DemoButton() {
  const { m } = useI18n();
  const enter = useEnterApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        busy={busy}
        className="w-full"
        onClick={async () => {
          setBusy(true);
          setError(null);
          const result = await authClient.signIn.email({
            email: DEMO_EMAIL,
            password: DEMO_PASSWORD,
          });
          if (!result.error) return enter();
          setBusy(false);
          setError(
            result.error.code === "INVALID_EMAIL_OR_PASSWORD"
              ? m.auth.demoMissing
              : errorText(m, authMessage(result.error)),
          );
        }}
      >
        {m.auth.tryDemo}
      </Button>
      <FormError>{error}</FormError>
    </div>
  );
}

export function ForgotPasswordForm() {
  const { m } = useI18n();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: { email: "" },
    schema: z.object({ email }),
    toInput: (form) => form,
    onSubmit: async (input) => {
      const { error } = await authClient.requestPasswordReset({
        ...input,
        redirectTo: "/reset-password",
      });
      if (error) throw new ApiError(authMessage(error), error.status);
      setSentTo(input.email);
    },
  });

  if (sentTo) {
    // The same answer whether or not the account exists, so this page can't be used to find out.
    return (
      <p role="status" className="rounded-lg bg-accent-wash px-4 py-4">
        {m.auth.linkSent.before}
        <strong className="wrap-anywhere">{sentTo}</strong>
        {m.auth.linkSent.after}
      </p>
    );
  }
  return (
    <form {...formProps} className="space-y-5">
      <EmailField value={values.email} error={errors.email} onChange={(v) => set("email", v)} />
      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {m.auth.sendLink}
      </Button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const { m } = useI18n();
  const [done, setDone] = useState(false);
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: { password: "" },
    schema: z.object({ password: newPassword }),
    toInput: (form) => form,
    onSubmit: async (input) => {
      const { error } = await authClient.resetPassword({ newPassword: input.password, token });
      if (error) throw new ApiError(authMessage(error), error.status);
      setDone(true);
    },
  });

  if (done) {
    return (
      <div role="status" className="space-y-5">
        <p>{m.auth.passwordReset}</p>
        <Link href="/sign-in" className={buttonClass("primary", "w-full")}>
          {m.auth.signIn}
        </Link>
      </div>
    );
  }
  return (
    <form {...formProps} className="space-y-5">
      <NewPasswordField
        label={m.auth.newPassword}
        value={values.password}
        error={errors.password}
        onChange={(v) => set("password", v)}
      />
      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {m.auth.changePassword}
      </Button>
    </form>
  );
}
