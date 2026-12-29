import { Mail, MailCheck, MailX } from "lucide-react";
import { timeAgo } from "@/lib/dates";
import { LastEmail } from "@/lib/types";

const labels: Record<LastEmail["type"], string> = {
  requested: "Request email",
  approved: "Approval email",
  declined: "Decline email",
  cancelled: "Cancellation email",
  returned: "Return email",
  missed: "Missed loan email",
  overdue: "Reminder",
};

// What the automation last did for a loan, such as "Reminder sent 2 days ago".
export default function EmailActivity({ email }: { email: LastEmail }) {
  const label = labels[email.type];
  if (email.status === "failed") {
    return (
      <span className="flex items-center gap-1.5 text-destructive">
        <MailX aria-hidden className="size-4" />
        {label} failed
      </span>
    );
  }
  const Icon = email.status === "sent" ? MailCheck : Mail;
  return (
    <span className="flex items-center gap-1.5">
      <Icon aria-hidden className="size-4" />
      {email.sentAt
        ? `${label} sent ${timeAgo(email.sentAt)}`
        : `${label} not sent yet`}
    </span>
  );
}
