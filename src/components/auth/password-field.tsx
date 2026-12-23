"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { IconButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { MIN_PASSWORD } from "./rules";

type Props = {
  label: string;
  value: string;
  error?: string;
  hint?: string;
  autoComplete: "current-password" | "new-password";
  onChange: (value: string) => void;
};

export function PasswordField({ label, value, error, hint, autoComplete, onChange }: Props) {
  const { m } = useI18n();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field label={label} error={error} hint={hint}>
      {(control) => (
        <div className="relative">
          <input
            {...control}
            type={visible ? "text" : "password"}
            className="field pr-13"
            autoComplete={autoComplete}
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
          <IconButton
            aria-label={visible ? m.auth.hidePassword : m.auth.showPassword}
            onClick={() => setVisible(!visible)}
            className="absolute top-0.5 right-0.5"
          >
            <Icon size={20} aria-hidden />
          </IconButton>
        </div>
      )}
    </Field>
  );
}

export function NewPasswordField(props: Omit<Props, "autoComplete" | "hint">) {
  const { m } = useI18n();
  return (
    <PasswordField
      {...props}
      autoComplete="new-password"
      hint={m.auth.passwordHint(MIN_PASSWORD)}
    />
  );
}
