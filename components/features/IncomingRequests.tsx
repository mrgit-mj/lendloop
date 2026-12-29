"use client";

import { useMutation, useQuery } from "convex/react";
import IncomingRequestsView from "@/components/views/IncomingRequestsView";
import { api } from "@/convex/_generated/api";
import { runAction } from "@/lib/runAction";
import { useToday } from "@/lib/useToday";

export default function IncomingRequests() {
  const today = useToday();
  const loans = useQuery(api.loans.listIncoming, today ? { today } : "skip");
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);

  return (
    <IncomingRequestsView
      loans={loans}
      onApprove={(loan) =>
        runAction(approve({ loanId: loan._id }), "Request approved.")
      }
      onDecline={(loan) =>
        runAction(decline({ loanId: loan._id }), "Request declined.")
      }
      onReturn={(loan) =>
        runAction(
          markReturned({ loanId: loan._id }),
          `${loan.itemName} is marked as returned.`,
        )
      }
    />
  );
}
