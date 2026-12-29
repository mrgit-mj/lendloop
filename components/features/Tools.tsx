"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useUsername } from "@/components/features/useUsername";
import ToolsView from "@/components/views/ToolsView";
import { api } from "@/convex/_generated/api";
import { runAction } from "@/lib/runAction";
import { Category } from "@/lib/types";
import { useToday } from "@/lib/useToday";

export default function Tools() {
  const today = useToday();
  const [category, setCategory] = useState<Category>();
  const tools = useQuery(api.items.list, today ? { today, category } : "skip");
  const request = useMutation(api.loans.request);
  const { needsUsername, saveUsername } = useUsername();

  return (
    <ToolsView
      tools={tools}
      today={today}
      category={category}
      onCategoryChange={setCategory}
      needsUsername={needsUsername}
      onSaveUsername={saveUsername}
      onRequest={(itemId, startDate, endDate) =>
        runAction(
          request({ itemId, startDate, endDate }),
          "Request sent. You can follow it in My requests.",
        )
      }
    />
  );
}
