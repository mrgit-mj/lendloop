import type { FunctionReturnType } from "convex/server";
import type { Infer } from "convex/values";
import type { api } from "@/convex/_generated/api";
import type { loanState } from "@/convex/loanState";
import type { lastEmail } from "@/convex/notifications";
import { category, condition } from "@/convex/validators";

// The data shapes that features pass to views.
export type Category = Infer<typeof category>;
export type Condition = Infer<typeof condition>;
export type LoanState = Infer<typeof loanState>;
export type LastEmail = NonNullable<Infer<typeof lastEmail>>;
export type PublicTool = FunctionReturnType<typeof api.items.listPublic>[number];
export type Tool = FunctionReturnType<typeof api.items.list>[number];
export type MyItem = FunctionReturnType<typeof api.items.listMine>[number];
export type MyRequest = FunctionReturnType<
  typeof api.loans.listMyRequests
>[number];
export type IncomingRequest = FunctionReturnType<
  typeof api.loans.listIncoming
>[number];
export type AdminLoan = FunctionReturnType<typeof api.admin.listLoans>[number];
export type AdminListing = FunctionReturnType<
  typeof api.admin.listListings
>[number];
export type Lender = FunctionReturnType<typeof api.admin.listLenders>[number];

export type ListingFields = {
  name: string;
  category: Category;
  condition: Condition;
  description: string;
};

export const categories = category.members.map(({ value }) => value);
export const conditions = condition.members.map(({ value }) => value);
