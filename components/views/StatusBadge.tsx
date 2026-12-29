import {
  Ban,
  CalendarCheck,
  CalendarX,
  CircleCheck,
  CircleX,
  Clock,
  Eye,
  EyeOff,
  Handshake,
  Hourglass,
  LucideIcon,
  PackageCheck,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LoanState, Tool } from "@/lib/types";

export type Status = LoanState | Tool["status"] | "listed" | "not listed";

const green = "bg-emerald-100 text-emerald-800";
const amber = "bg-amber-100 text-amber-800";
const blue = "bg-blue-100 text-blue-800";
const red = "bg-red-100 text-red-800";
const gray = "bg-stone-200 text-stone-700";

// Green: good to go. Amber: waiting. Blue: in use. Red: a problem. Gray: over.
const styles: Record<
  Status,
  { icon: LucideIcon; label: string; className: string }
> = {
  available: { icon: CircleCheck, label: "Available", className: green },
  approved: { icon: CalendarCheck, label: "Approved", className: green },
  listed: { icon: Eye, label: "Listed", className: green },
  pending: { icon: Hourglass, label: "Pending", className: amber },
  "waiting for return": {
    icon: Clock,
    label: "Waiting for return",
    className: amber,
  },
  borrowed: { icon: Handshake, label: "Borrowed", className: blue },
  overdue: { icon: TriangleAlert, label: "Overdue", className: red },
  returned: { icon: PackageCheck, label: "Returned", className: gray },
  declined: { icon: CircleX, label: "Declined", className: gray },
  cancelled: { icon: Ban, label: "Cancelled", className: gray },
  missed: { icon: CalendarX, label: "Missed", className: gray },
  "not listed": { icon: EyeOff, label: "Not listed", className: gray },
};

export default function StatusBadge({ status }: { status: Status }) {
  const { icon: Icon, label, className } = styles[status];
  return (
    <Badge className={className}>
      <Icon aria-hidden />
      {label}
    </Badge>
  );
}
