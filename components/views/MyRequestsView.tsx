import Link from "next/link";
import { Inbox, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import CardSkeletons from "@/components/views/CardSkeletons";
import EmptyState from "@/components/views/EmptyState";
import LoanCard from "@/components/views/LoanCard";
import { isCurrent, isPast, isPending } from "@/components/views/loanGroups";
import LoanSection from "@/components/views/LoanSection";
import PageLayout from "@/components/views/PageLayout";
import { MyRequest } from "@/lib/types";

export default function MyRequestsView({
  loans,
  onCancel,
}: {
  loans?: MyRequest[];
  onCancel: (loan: MyRequest) => void;
}) {
  const card = (loan: MyRequest) => (
    <LoanCard loan={loan} person={`From ${loan.ownerUsername}`}>
      {isPending(loan) && (
        <Button variant="outline" onClick={() => onCancel(loan)}>
          <X data-icon="inline-start" />
          Cancel request
        </Button>
      )}
    </LoanCard>
  );

  return (
    <PageLayout
      title="My requests"
      description="Tools you asked to borrow, and the ones you have now."
    >
      {!loans && <CardSkeletons />}
      {loans?.length === 0 && (
        <EmptyState icon={Inbox} title="You haven’t requested any tools yet.">
          <Button asChild>
            <Link href="/tools">Browse tools</Link>
          </Button>
        </EmptyState>
      )}
      {loans && loans.length > 0 && (
        <div className="space-y-8">
          <LoanSection title="Current" loans={loans.filter(isCurrent)}>
            {card}
          </LoanSection>
          <LoanSection
            title="Waiting for an answer"
            loans={loans.filter(isPending)}
          >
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
