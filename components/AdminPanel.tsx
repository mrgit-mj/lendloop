"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import LoanCard from "@/components/LoanCard";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errorMessage";
import { useToday } from "@/lib/useToday";

export default function AdminPanel() {
  const today = useToday();
  const loans = useQuery(api.admin.listLoans, today ? { today } : "skip");
  const listings = useQuery(api.admin.listListings);
  const lenders = useQuery(api.admin.listLenders);
  const markReturned = useMutation(api.admin.markReturned);
  const removeListing = useMutation(api.admin.removeListing);
  const setTrustedLender = useMutation(api.admin.setTrustedLender);
  const [error, setError] = useState<string | null>(null);

  function run(action: Promise<null>) {
    setError(null);
    action.catch((e) =>
      setError(errorMessage(e, "Something went wrong. Please try again.")),
    );
  }

  if (!loans || !listings || !lenders) return <p>Loading…</p>;
  return (
    <div className="space-y-8">
      {error && <p role="alert">{error}</p>}

      <section className="space-y-4">
        <h2 className="text-xl font-medium">Lenders</h2>
        {lenders.length === 0 && <p>Nobody has added a tool yet.</p>}
        <ul className="divide-y">
          {lenders.map((lender) => (
            <li key={lender._id} className="flex justify-between gap-4 py-2">
              <span>
                {lender.username}
                {lender.isTrustedLender && " · Trusted Lender"}
              </span>
              <button
                onClick={() =>
                  run(
                    setTrustedLender({
                      userId: lender._id,
                      isTrustedLender: !lender.isTrustedLender,
                    }),
                  )
                }
                className="cursor-pointer text-sm underline"
              >
                {lender.isTrustedLender ? "Remove trusted" : "Mark as trusted"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-medium">Listings</h2>
        {listings.length === 0 && <p>There are no listings.</p>}
        <ul className="divide-y">
          {listings.map((item) => (
            <li key={item._id} className="flex justify-between gap-4 py-2">
              <span className="min-w-0 break-words">
                {item.name} · {item.category} · from {item.ownerUsername}
              </span>
              <button
                onClick={() => run(removeListing({ itemId: item._id }))}
                className="shrink-0 cursor-pointer text-sm underline"
              >
                Remove listing
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-medium">Loans</h2>
        {loans.length === 0 && <p>There are no loans yet.</p>}
        <ul className="space-y-4">
          {loans.map((loan) => (
            <LoanCard
              key={loan._id}
              loan={loan}
              person={`${loan.ownerUsername}${loan.ownerDeleted ? " (deleted)" : ""} to ${loan.borrowerUsername}`}
            >
              {loan.ownerDeleted &&
                (loan.state === "borrowed" || loan.state === "overdue") && (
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
    </div>
  );
}
