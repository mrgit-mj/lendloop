"use client";

import { ReactNode, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errorMessage";

// Syncs the user on page load and shows children once their record exists.
export default function UserSync({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const user = useQuery(api.users.current);
  const syncCurrent = useMutation(api.users.syncCurrent);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    syncCurrent().catch((e) => {
      console.error(e);
      setError(
        errorMessage(
          e,
          "Could not load your account. Please refresh the page.",
        ),
      );
    });
  }, [syncCurrent]);

  if (user) return children;
  if (error) {
    return (
      <p role="alert" className="p-4 text-center">
        {error}
      </p>
    );
  }
  return fallback;
}
