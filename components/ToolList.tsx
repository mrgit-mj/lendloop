"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { Infer } from "convex/values";
import RequestForm from "@/components/RequestForm";
import { api } from "@/convex/_generated/api";
import { category } from "@/convex/validators";
import { useToday } from "@/lib/useToday";

type Category = Infer<typeof category>;

export default function ToolList() {
  const today = useToday();
  const [filter, setFilter] = useState<Category | "">("");
  const tools = useQuery(
    api.items.list,
    today ? { today, category: filter || undefined } : "skip",
  );

  return (
    <section className="space-y-4">
      <label className="block">
        Category
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Category | "")}
          className="ml-2 rounded border px-3 py-2"
        >
          <option value="">all</option>
          {category.members.map(({ value }) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      {!tools && <p>Loading…</p>}
      {tools?.length === 0 && <p>No tools found.</p>}
      <ul className="space-y-4">
        {tools?.map((tool) => (
          <li key={tool._id} className="rounded border p-4">
            <div className="flex justify-between gap-4">
              <h2 className="min-w-0 break-words font-medium">{tool.name}</h2>
              <span>{tool.status}</span>
            </div>
            <p className="text-sm text-gray-600">
              {tool.category} · {tool.condition} ·{" "}
              {tool.isMine ? "yours" : `from ${tool.ownerUsername}`}
              {tool.isTrustedLender && " · Trusted Lender"}
            </p>
            <p className="break-words">{tool.description}</p>
            {!tool.isMine && today && (
              <RequestForm itemId={tool._id} today={today} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
