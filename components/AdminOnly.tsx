"use client";

import { ReactNode } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

// Hides admin UI from others. Convex checks the role in every admin function.
export default function AdminOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const user = useQuery(api.users.current);
  if (!user) return null;
  return user.role === "admin" ? children : fallback;
}
