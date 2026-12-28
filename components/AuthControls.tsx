"use client";

import { SignInButton, UserButton } from "@clerk/nextjs";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import UserSync from "@/components/UserSync";

export default function AuthControls() {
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
        <UserButton />
        <UserSync>
          <p>You’re signed in.</p>
        </UserSync>
      </Authenticated>
    </>
  );
}
