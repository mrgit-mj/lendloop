"use client";

import { SignInButton, UserButton } from "@clerk/nextjs";
import { useConvexAuth, useQuery } from "convex/react";
import { Button } from "@/components/ui/button";
import HeaderView from "@/components/views/HeaderView";
import { api } from "@/convex/_generated/api";

export default function Header() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const user = useQuery(api.users.current, isAuthenticated ? {} : "skip");

  return (
    <HeaderView
      showLinks={isAuthenticated}
      isAdmin={user?.role === "admin"}
      account={
        isAuthenticated ? (
          <UserButton />
        ) : (
          !isLoading && (
            <SignInButton mode="modal">
              <Button variant="outline">Sign in</Button>
            </SignInButton>
          )
        )
      }
    />
  );
}
