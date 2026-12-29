"use client";

import { ReactNode } from "react";
import { useUsername } from "@/components/features/useUsername";
import LoadingPage from "@/components/views/LoadingPage";
import MessagePage from "@/components/views/MessagePage";
import UsernameForm from "@/components/views/UsernameForm";

// Asks for a username before showing children. Convex enforces the rules.
export default function UsernameGate({ children }: { children: ReactNode }) {
  const { isLoading, needsUsername, saveUsername } = useUsername();

  if (isLoading) return <LoadingPage />;
  if (!needsUsername) return children;
  return (
    <MessagePage title="Choose a username first.">
      <UsernameForm onSave={saveUsername} />
    </MessagePage>
  );
}
