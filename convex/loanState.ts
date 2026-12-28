import { Infer, v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { QueryCtx } from "./_generated/server";
import { loanStatus } from "./validators";

// What users see. The states after loanStatus are calculated, never stored.
export const loanState = v.union(
  ...loanStatus.members,
  v.literal("borrowed"),
  v.literal("overdue"),
  v.literal("waiting for return"),
);

// Only one loan per item can be active: the earliest approved loan that has
// started. If it is returned late, the next one waits. Loans whose dates pass
// completely while waiting must be saved as "missed" when the tool is returned,
// or the next active loan would be one that never got the tool.
async function getActiveLoan(ctx: QueryCtx, itemId: Id<"items">, today: string) {
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_itemId_and_status", (q) =>
      q.eq("itemId", itemId).eq("status", "approved"),
    )
    .collect();
  return approved
    .filter((loan) => loan.startDate <= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .at(0);
}

export async function getItemStatus(
  ctx: QueryCtx,
  itemId: Id<"items">,
  today: string,
) {
  const active = await getActiveLoan(ctx, itemId, today);
  if (!active) return "available";
  return active.endDate < today ? "overdue" : "borrowed";
}

export async function getLoanState(
  ctx: QueryCtx,
  loan: Doc<"loans">,
  today: string,
): Promise<Infer<typeof loanState>> {
  if (loan.status !== "approved" || loan.startDate > today) return loan.status;
  const active = await getActiveLoan(ctx, loan.itemId, today);
  if (active?._id !== loan._id) {
    return loan.endDate < today ? "missed" : "waiting for return";
  }
  return loan.endDate < today ? "overdue" : "borrowed";
}
