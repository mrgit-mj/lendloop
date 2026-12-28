import { ReactNode } from "react";

export default function LoanCard({
  loan,
  person,
  children,
}: {
  loan: { itemName: string; startDate: string; endDate: string; state: string };
  person: string;
  children?: ReactNode;
}) {
  return (
    <li className="rounded border p-4">
      <div className="flex justify-between gap-4">
        <h2 className="min-w-0 break-words font-medium">{loan.itemName}</h2>
        <span>{loan.state}</span>
      </div>
      <p className="text-sm text-gray-600">
        {person} · {loan.startDate} to {loan.endDate}
      </p>
      {children}
    </li>
  );
}
