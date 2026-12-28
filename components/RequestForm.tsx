"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import UsernameGate from "@/components/UsernameGate";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { errorMessage } from "@/lib/errorMessage";

export default function RequestForm({
  itemId,
  today,
}: {
  itemId: Id<"items">;
  today: string;
}) {
  const request = useMutation(api.loans.request);
  const [open, setOpen] = useState(false);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await request({ itemId, startDate, endDate });
      setMessage("Request sent. You can follow it in My requests.");
      setOpen(false);
    } catch (e) {
      setMessage(
        errorMessage(e, "Could not send your request. Please try again."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-2 space-y-2 text-sm">
      {open ? (
        <UsernameGate>
          <form
            onSubmit={handleSubmit}
            className="flex flex-wrap items-end gap-4"
          >
            <label>
              From
              <input
                type="date"
                required
                min={today}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 block rounded border px-3 py-2"
              />
            </label>
            <label>
              To
              <input
                type="date"
                required
                min={startDate || today}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 block rounded border px-3 py-2"
              />
            </label>
            <button
              disabled={saving}
              className="cursor-pointer rounded bg-black px-4 py-2 text-white disabled:opacity-50"
            >
              Send request
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer py-2"
            >
              Cancel
            </button>
          </form>
        </UsernameGate>
      ) : (
        <button
          onClick={() => {
            setMessage(null);
            setOpen(true);
          }}
          className="cursor-pointer underline"
        >
          Request to borrow
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
