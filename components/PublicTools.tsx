"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useToday } from "@/lib/useToday";

export default function PublicTools() {
  const today = useToday();
  const tools = useQuery(api.items.listPublic, today ? { today } : "skip");

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-medium">Available tools</h2>
      {!tools && <p>Loading…</p>}
      {tools?.length === 0 && <p>No tools are available right now.</p>}
      <ul className="divide-y">
        {tools?.map((tool, i) => (
          <li key={i} className="flex justify-between gap-4 py-2">
            <span className="min-w-0 break-words">{tool.name}</span>
            <span className="text-gray-600">{tool.category}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
