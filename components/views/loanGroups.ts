import { LoanState } from "@/lib/types";

const closed: LoanState[] = ["declined", "cancelled", "returned", "missed"];

export const isPending = (loan: { state: LoanState }) =>
  loan.state === "pending";
export const isPast = (loan: { state: LoanState }) =>
  closed.includes(loan.state);
export const isCurrent = (loan: { state: LoanState }) =>
  !isPending(loan) && !isPast(loan);
// The tool is with the borrower, so it can be returned.
export const isOut = (loan: { state: LoanState }) =>
  loan.state === "borrowed" || loan.state === "overdue";
