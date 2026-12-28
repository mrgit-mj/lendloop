"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import LoanCard from "@/components/LoanCard";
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
          <LoanCard
            key={loan._id}
            loan={loan}
            person={`from ${loan.ownerUsername}`}
          >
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
          </LoanCard>
        ))}
      </ul>
    </section>
  );
}
