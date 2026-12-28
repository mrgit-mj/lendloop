"use client";

import { ReactNode } from "react";
import { SignInButton } from "@clerk/nextjs";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import UserSync from "@/components/UserSync";

// Shows children only to signed-in users. Convex enforces the real rules.
export default function AuthGate({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthLoading>
        <p>Loading…</p>
      </AuthLoading>
      <Unauthenticated>
        <SignInButton mode="modal">
          <button className="cursor-pointer rounded bg-black px-4 py-2 text-white">
            Sign in to lend or borrow
          </button>
        </SignInButton>
      </Unauthenticated>
      <Authenticated>
        <UserSync>{children}</UserSync>
      </Authenticated>
    </>
  );
}
