"use client";

import { useQuery } from "convex/react";
import PublicToolsView from "@/components/views/PublicToolsView";
import { api } from "@/convex/_generated/api";
import { useToday } from "@/lib/useToday";

export default function PublicTools() {
  const today = useToday();
  const tools = useQuery(api.items.listPublic, today ? { today } : "skip");

  return <PublicToolsView tools={tools} />;
}
