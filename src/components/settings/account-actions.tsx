"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useI18n } from "@/i18n/client";
import { errorText } from "@/i18n/messages";
import { ApiError } from "@/lib/api";
import { authClient, authMessage } from "@/lib/auth-client";
import { NewPasswordField, PasswordField } from "@/components/auth/password-field";
import { currentPassword, newPassword } from "@/components/auth/rules";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useForm } from "@/components/ui/use-form";

export function SignOutButton() {
  const { m } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="secondary"
      busy={busy}
      onClick={async () => {
        setBusy(true);
        const { error } = await authClient.signOut();
        if (error) {
          setBusy(false);
          toast({ message: errorText(m, authMessage(error)) });
          return;
        }
        router.push("/sign-in");
        router.refresh();
      }}
    >
      {m.auth.signOut}
    </Button>
  );
}

export function ChangePassword() {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {m.auth.changePassword}
      </Button>
      {open && (
        <Dialog small title={m.auth.changePassword} onClose={() => setOpen(false)}>
          <ChangePasswordForm onDone={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}

function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const { m } = useI18n();
  const toast = useToast();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: { currentPassword: "", newPassword: "" },
    schema: z.object({ currentPassword, newPassword }),
    toInput: (form) => form,
    onSubmit: async (input) => {
      const { error } = await authClient.changePassword({ ...input, revokeOtherSessions: true });
      if (error) throw new ApiError(authMessage(error), error.status);
      toast({ message: m.auth.passwordChanged });
      onDone();
    },
  });
  return (
    <form {...formProps} className="space-y-5">
      <PasswordField
        label={m.auth.currentPassword}
        autoComplete="current-password"
        value={values.currentPassword}
        error={errors.currentPassword}
        onChange={(value) => set("currentPassword", value)}
      />
      <NewPasswordField
        label={m.auth.newPassword}
        value={values.newPassword}
        error={errors.newPassword}
        onChange={(value) => set("newPassword", value)}
      />
      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {m.auth.changePassword}
      </Button>
    </form>
  );
}

export function DeleteAccount() {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        {m.settings.deleteAccount}
      </Button>
      {open && (
        <Dialog small title={m.settings.deleteTitle} onClose={() => setOpen(false)}>
          <DeleteAccountForm onCancel={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}

function DeleteAccountForm({ onCancel }: { onCancel: () => void }) {
  const { m } = useI18n();
  const router = useRouter();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: { password: "" },
    schema: z.object({ password: currentPassword }),
    toInput: (form) => form,
    onSubmit: async ({ password }) => {
      const { error } = await authClient.deleteUser({ password });
      if (error) throw new ApiError(authMessage(error), error.status);
      router.push("/");
      router.refresh();
    },
  });
  return (
    <form {...formProps} className="space-y-5">
      <p className="text-ink-soft">{m.settings.deleteText}</p>
      <PasswordField
        label={m.settings.confirmPassword}
        autoComplete="current-password"
        value={values.password}
        error={errors.password}
        onChange={(value) => set("password", value)}
      />
      <FormError>{formError}</FormError>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>
          {m.common.cancel}
        </Button>
        <Button type="submit" variant="danger" busy={busy}>
          {m.settings.deleteAccount}
        </Button>
      </div>
    </form>
  );
}
