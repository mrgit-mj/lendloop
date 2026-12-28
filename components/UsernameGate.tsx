"use client";

import { FormEvent, ReactNode, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";

// Asks for a username before showing children. Convex enforces the rules.
export default function UsernameGate({ children }: { children: ReactNode }) {
  const user = useQuery(api.users.current);
  const setUsername = useMutation(api.users.setUsername);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;
  if (user.username) return children;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await setUsername({ username: value });
    } catch (e) {
      setError(
        e instanceof ConvexError
          ? String(e.data)
          : "Could not save your username. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="username" className="block font-medium">
        Choose a username
      </label>
      <p id="username-hint" className="text-sm text-gray-600">
        Your neighbors will see this name. You can’t change it later. Use 3 to
        20 letters, numbers or underscores, starting with a letter.
      </p>
      <div className="flex gap-2">
        <input
          id="username"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby="username-hint"
          autoComplete="off"
          autoCapitalize="none"
          minLength={3}
          maxLength={20}
          required
          className="rounded border px-3 py-2"
        />
        <button
          disabled={saving}
          className="cursor-pointer rounded bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          Save
        </button>
      </div>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
