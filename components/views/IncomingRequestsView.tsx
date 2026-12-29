import { Check, Inbox, PackageCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import CardSkeletons from "@/components/views/CardSkeletons";
import EmptyState from "@/components/views/EmptyState";
import LoanCard from "@/components/views/LoanCard";
import {
  isCurrent,
  isOut,
  isPast,
  isPending,
} from "@/components/views/loanGroups";
import LoanSection from "@/components/views/LoanSection";
import PageLayout from "@/components/views/PageLayout";
import { IncomingRequest } from "@/lib/types";

export default function IncomingRequestsView({
  loans,
  onApprove,
  onDecline,
  onReturn,
}: {
  loans?: IncomingRequest[];
  onApprove: (loan: IncomingRequest) => void;
  onDecline: (loan: IncomingRequest) => void;
  onReturn: (loan: IncomingRequest) => void;
}) {
  const card = (loan: IncomingRequest) => (
    <LoanCard loan={loan} person={`To ${loan.borrowerUsername}`}>
      {isPending(loan) && (
        <>
          <Button onClick={() => onApprove(loan)}>
            <Check data-icon="inline-start" />
            Approve
          </Button>
          <Button variant="outline" onClick={() => onDecline(loan)}>
            <X data-icon="inline-start" />
            Decline
          </Button>
        </>
      )}
      {isOut(loan) && (
        <Button variant="outline" onClick={() => onReturn(loan)}>
          <PackageCheck data-icon="inline-start" />
          Mark as returned
        </Button>
      )}
    </LoanCard>
  );

  return (
    <PageLayout
      title="Incoming requests"
      description="Neighbors who want to borrow your tools."
    >
      {!loans && <CardSkeletons />}
      {loans?.length === 0 && (
        <EmptyState icon={Inbox} title="Nobody has requested your tools yet." />
      )}
      {loans && loans.length > 0 && (
        <div className="space-y-8">
          <LoanSection
            title="Waiting for your answer"
            loans={loans.filter(isPending)}
          >
            {card}
          </LoanSection>
          <LoanSection title="Current" loans={loans.filter(isCurrent)}>
            {card}
          </LoanSection>
          <LoanSection title="Past" loans={loans.filter(isPast)}>
            {card}
          </LoanSection>
        </div>
      )}
    </PageLayout>
  );
}
