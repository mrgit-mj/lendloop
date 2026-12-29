import { ReactNode } from "react";
import { CalendarDays, User } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import EmailActivity from "@/components/views/EmailActivity";
import StatusBadge from "@/components/views/StatusBadge";
import { formatDateRange } from "@/lib/dates";
import { LastEmail, LoanState } from "@/lib/types";

// Used on My requests, Incoming requests and Admin. Buttons go in as children.
export default function LoanCard({
  loan,
  person,
  children,
}: {
  loan: {
    itemName: string;
    startDate: string;
    endDate: string;
    state: LoanState;
    lastEmail: LastEmail | null;
  };
  person: string;
  children?: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-medium break-words">
              {loan.itemName}
            </h3>
            <StatusBadge status={loan.state} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <User aria-hidden className="size-4" />
              {person}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays aria-hidden className="size-4" />
              {formatDateRange(loan.startDate, loan.endDate)}
            </span>
            {loan.lastEmail && <EmailActivity email={loan.lastEmail} />}
          </div>
        </div>
        <div className="flex shrink-0 gap-2 empty:hidden">{children}</div>
      </CardContent>
    </Card>
  );
}
