"use client";

import { useMutation, useQuery } from "convex/react";
import AdminView from "@/components/views/AdminView";
import { api } from "@/convex/_generated/api";
import { runAction } from "@/lib/runAction";
import { useToday } from "@/lib/useToday";

export default function Admin() {
  const today = useToday();
  const loans = useQuery(api.admin.listLoans, today ? { today } : "skip");
  const listings = useQuery(api.admin.listListings);
  const lenders = useQuery(api.admin.listLenders);
  const markReturned = useMutation(api.admin.markReturned);
  const removeListing = useMutation(api.admin.removeListing);
  const setTrustedLender = useMutation(api.admin.setTrustedLender);

  return (
    <AdminView
      loans={loans}
      listings={listings}
      lenders={lenders}
      onReturn={(loan) =>
        runAction(
          markReturned({ loanId: loan._id }),
          `${loan.itemName} is marked as returned.`,
        )
      }
      onRemoveListing={(listing) =>
        runAction(
          removeListing({ itemId: listing._id }),
          `${listing.name} is no longer listed.`,
        )
      }
      onSetTrusted={(lender, isTrustedLender) =>
        runAction(
          setTrustedLender({ userId: lender._id, isTrustedLender }),
          isTrustedLender
            ? `${lender.username} is now a Trusted Lender.`
            : `${lender.username} is no longer a Trusted Lender.`,
        )
      }
    />
  );
}
