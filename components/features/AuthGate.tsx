"use client";

import { ReactNode } from "react";
import { SignInButton } from "@clerk/nextjs";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import UserSync from "@/components/features/UserSync";
import { Button } from "@/components/ui/button";
import LoadingPage from "@/components/views/LoadingPage";
import MessagePage from "@/components/views/MessagePage";

// Shows children only to signed-in users. Convex enforces the real rules.
export default function AuthGate({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthLoading>
        <LoadingPage />
      </AuthLoading>
      <Unauthenticated>
        <MessagePage title="Sign in to see this page.">
          <SignInButton mode="modal">
            <Button size="lg">Sign in to lend or borrow</Button>
          </SignInButton>
        </MessagePage>
      </Unauthenticated>
      <Authenticated>
        <UserSync fallback={<LoadingPage />}>{children}</UserSync>
      </Authenticated>
    </>
  );
}
