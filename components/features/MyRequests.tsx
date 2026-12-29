"use client";

import { useMutation, useQuery } from "convex/react";
import MyRequestsView from "@/components/views/MyRequestsView";
import { api } from "@/convex/_generated/api";
import { runAction } from "@/lib/runAction";
import { useToday } from "@/lib/useToday";

export default function MyRequests() {
  const today = useToday();
  const loans = useQuery(api.loans.listMyRequests, today ? { today } : "skip");
  const cancel = useMutation(api.loans.cancel);

  return (
    <MyRequestsView
      loans={loans}
      onCancel={(loan) =>
        runAction(cancel({ loanId: loan._id }), "Request cancelled.")
      }
    />
  );
}
