"use client";

import { ReactNode } from "react";
import { BadgeCheck, EyeOff, Handshake, PackageCheck, Users, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CardSkeletons from "@/components/views/CardSkeletons";
import CategoryIcon from "@/components/views/CategoryIcon";
import { categoryStyles } from "@/components/views/categoryStyles";
import ConfirmDialog from "@/components/views/ConfirmDialog";
import EmptyState from "@/components/views/EmptyState";
import LoanCard from "@/components/views/LoanCard";
import { isOut } from "@/components/views/loanGroups";
import PageLayout from "@/components/views/PageLayout";
import { AdminListing, AdminLoan, Lender } from "@/lib/types";

function Row({ children }: { children: ReactNode }) {
  return (
    <li>
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          {children}
        </CardContent>
      </Card>
    </li>
  );
}

export default function AdminView({
  loans,
  listings,
  lenders,
  onReturn,
  onRemoveListing,
  onSetTrusted,
}: {
  loans?: AdminLoan[];
  listings?: AdminListing[];
  lenders?: Lender[];
  onReturn: (loan: AdminLoan) => void;
  onRemoveListing: (listing: AdminListing) => void;
  onSetTrusted: (lender: Lender, isTrustedLender: boolean) => void;
}) {
  return (
    <PageLayout
      title="Admin"
      description="See all loans, remove listings and mark Trusted Lenders."
    >
      {!loans || !listings || !lenders ? (
        <CardSkeletons />
      ) : (
        <Tabs defaultValue="loans" className="gap-4">
          <TabsList>
            <TabsTrigger value="loans">Loans ({loans.length})</TabsTrigger>
            <TabsTrigger value="listings">
              Listings ({listings.length})
            </TabsTrigger>
            <TabsTrigger value="lenders">
              Lenders ({lenders.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="loans">
            {loans.length === 0 && (
              <EmptyState icon={Handshake} title="There are no loans yet." />
            )}
            <ul className="space-y-3">
              {loans.map((loan) => (
                <li key={loan._id}>
                  <LoanCard
                    loan={loan}
                    person={`${loan.ownerUsername}${loan.ownerDeleted ? " (deleted)" : ""} to ${loan.borrowerUsername}`}
                  >
                    {loan.ownerDeleted && isOut(loan) && (
                      <Button variant="outline" onClick={() => onReturn(loan)}>
                        <PackageCheck data-icon="inline-start" />
                        Mark as returned
                      </Button>
                    )}
                  </LoanCard>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="listings">
            {listings.length === 0 && (
              <EmptyState icon={Wrench} title="There are no listings." />
            )}
            <ul className="space-y-3">
              {listings.map((listing) => (
                <Row key={listing._id}>
                  <div className="flex min-w-0 items-center gap-3">
                    <CategoryIcon category={listing.category} />
                    <div className="min-w-0">
                      <h2 className="text-base font-medium break-words">
                        {listing.name}
                      </h2>
                      <p className="text-muted-foreground">
                        {categoryStyles[listing.category].label} · From{" "}
                        {listing.ownerUsername}
                      </p>
                    </div>
                  </div>
                  <ConfirmDialog
                    title={`Remove ${listing.name}?`}
                    description="Neighbors will no longer see this tool, and pending requests will be declined. Approved loans continue."
                    actionLabel="Remove listing"
                    destructive
                    onConfirm={() => onRemoveListing(listing)}
                    trigger={
                      <Button variant="destructive">
                        <EyeOff data-icon="inline-start" />
                        Remove listing
                      </Button>
                    }
                  />
                </Row>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="lenders">
            {lenders.length === 0 && (
              <EmptyState icon={Users} title="Nobody has added a tool yet." />
            )}
            <ul className="space-y-3">
              {lenders.map((lender) => (
                <Row key={lender._id}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="text-base font-medium">{lender.username}</h2>
                    {lender.isTrustedLender && (
                      <span className="flex items-center gap-1 font-medium text-primary">
                        <BadgeCheck aria-hidden className="size-4" />
                        Trusted Lender
                      </span>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => onSetTrusted(lender, !lender.isTrustedLender)}
                  >
                    {!lender.isTrustedLender && (
                      <BadgeCheck data-icon="inline-start" />
                    )}
                    {lender.isTrustedLender
                      ? "Remove trusted"
                      : "Mark as trusted"}
                  </Button>
                </Row>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      )}
    </PageLayout>
  );
}
