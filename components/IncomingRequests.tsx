"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import LoanCard from "@/components/LoanCard";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errorMessage";
import { useToday } from "@/lib/useToday";

export default function IncomingRequests() {
  const today = useToday();
  const loans = useQuery(api.loans.listIncoming, today ? { today } : "skip");
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);
  const [error, setError] = useState<string | null>(null);

  function run(action: Promise<null>) {
    setError(null);
    action.catch((e) =>
      setError(errorMessage(e, "Something went wrong. Please try again.")),
    );
  }

  if (!loans) return <p>Loading…</p>;
  if (loans.length === 0) return <p>Nobody has requested your tools yet.</p>;
  return (
    <section className="space-y-4">
      {error && <p role="alert">{error}</p>}
      <ul className="space-y-4">
        {loans.map((loan) => (
          <LoanCard
            key={loan._id}
            loan={loan}
            person={`to ${loan.borrowerUsername}`}
          >
            {loan.state === "pending" && (
              <div className="flex gap-4 text-sm underline">
                <button
                  onClick={() => run(approve({ loanId: loan._id }))}
                  className="cursor-pointer"
                >
                  Approve
                </button>
                <button
                  onClick={() => run(decline({ loanId: loan._id }))}
                  className="cursor-pointer"
                >
                  Decline
                </button>
              </div>
            )}
            {(loan.state === "borrowed" || loan.state === "overdue") && (
              <button
                onClick={() => run(markReturned({ loanId: loan._id }))}
                className="cursor-pointer text-sm underline"
              >
                Mark as returned
              </button>
            )}
          </LoanCard>
        ))}
      </ul>
    </section>
  );
}
