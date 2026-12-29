"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export default function UsernameForm({
  onSave,
}: {
  onSave: (username: string) => Promise<boolean>;
}) {
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    await onSave(String(data.get("username")));
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
      <Field>
        <FieldLabel htmlFor="username">Username</FieldLabel>
        <Input
          id="username"
          name="username"
          aria-describedby="username-hint"
          autoComplete="off"
          autoCapitalize="none"
          minLength={3}
          maxLength={20}
          required
        />
        <FieldDescription id="username-hint">
          Your neighbors will see this name. You can’t change it later. Use 3 to
          20 letters, numbers or underscores, starting with a letter.
        </FieldDescription>
      </Field>
      <Button type="submit" disabled={saving}>
        Save username
      </Button>
    </form>
  );
}
