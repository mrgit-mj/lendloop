"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { runAction } from "@/lib/runAction";

// Whether the user still has to choose a username, and how to save it.
export function useUsername() {
  const user = useQuery(api.users.current);
  const setUsername = useMutation(api.users.setUsername);

  return {
    isLoading: !user,
    needsUsername: !!user && !user.username,
    saveUsername: (username: string) =>
      runAction(setUsername({ username }), "Username saved."),
  };
}
