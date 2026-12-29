import { ReactNode } from "react";

// A titled group of loans. Renders nothing when the group is empty.
export default function LoanSection<T extends { _id: string }>({
  title,
  loans,
  children,
}: {
  title: string;
  loans: T[];
  children: (loan: T) => ReactNode;
}) {
  if (loans.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold tracking-tight">
        {title}{" "}
        <span className="font-normal text-muted-foreground">
          {loans.length}
        </span>
      </h2>
      <ul className="space-y-3">
        {loans.map((loan) => (
          <li key={loan._id}>{children(loan)}</li>
        ))}
      </ul>
    </section>
  );
}
