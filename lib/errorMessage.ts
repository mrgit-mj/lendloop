import { ConvexError } from "convex/values";

// ConvexError messages are written for users. Anything else stays hidden.
export function errorMessage(error: unknown, fallback: string) {
  return error instanceof ConvexError ? String(error.data) : fallback;
}
