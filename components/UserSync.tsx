"use client";

import { ReactNode, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";

// Syncs the user on page load and shows children once their record exists.
export default function UserSync({ children }: { children: ReactNode }) {
  const user = useQuery(api.users.current);
  const syncCurrent = useMutation(api.users.syncCurrent);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    syncCurrent().catch((e) => {
      console.error(e);
      setError(
        e instanceof ConvexError
          ? String(e.data)
          : "Could not load your account. Please refresh the page.",
      );
    });
  }, [syncCurrent]);

  if (user) return children;
  if (error) return <p role="alert">{error}</p>;
  return <p>Setting up your account…</p>;
}
