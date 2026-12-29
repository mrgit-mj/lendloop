"use client";

import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import UserSync from "@/components/features/UserSync";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const loading = <Skeleton className="h-9 w-48" />;

// The main button on the home page.
export default function HomeAction() {
  return (
    <>
      <AuthLoading>{loading}</AuthLoading>
      <Unauthenticated>
        <SignInButton mode="modal">
          <Button size="lg">Sign in to lend or borrow</Button>
        </SignInButton>
      </Unauthenticated>
      <Authenticated>
        <UserSync fallback={loading}>
          <Button size="lg" asChild>
            <Link href="/tools">Browse tools</Link>
          </Button>
        </UserSync>
      </Authenticated>
    </>
  );
}
