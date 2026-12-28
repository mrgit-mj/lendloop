"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errorMessage";
import { useToday } from "@/lib/useToday";

export default function MyRequests() {
  const today = useToday();
  const loans = useQuery(
    api.loans.listMyRequests,
    today ? { today } : "skip",
  );
  const cancel = useMutation(api.loans.cancel);
  const [error, setError] = useState<string | null>(null);

  if (!loans) return <p>Loading…</p>;
  if (loans.length === 0) return <p>You haven’t requested any tools yet.</p>;
  return (
    <section className="space-y-4">
      {error && <p role="alert">{error}</p>}
      <ul className="space-y-4">
        {loans.map((loan) => (
          <li key={loan._id} className="rounded border p-4">
            <div className="flex justify-between gap-4">
              <h2 className="min-w-0 break-words font-medium">
                {loan.itemName}
              </h2>
              <span>{loan.state}</span>
            </div>
            <p className="text-sm text-gray-600">
              from {loan.ownerUsername} · {loan.startDate} to {loan.endDate}
            </p>
            {loan.state === "pending" && (
              <button
                onClick={() => {
                  setError(null);
                  cancel({ loanId: loan._id }).catch((e) =>
                    setError(
                      errorMessage(e, "Could not cancel. Please try again."),
                    ),
                  );
                }}
                className="cursor-pointer text-sm underline"
              >
                Cancel request
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
