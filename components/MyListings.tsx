"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function MyListings() {
  const items = useQuery(api.items.listMine);

  if (!items) return <p>Loading…</p>;
  if (items.length === 0) return <p>You haven’t listed any tools yet.</p>;
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item._id} className="rounded border p-4">
          <h2 className="font-medium">{item.name}</h2>
          <p className="text-sm text-gray-600">
            {item.category} · {item.condition} ·{" "}
            {item.isListed ? "listed" : "not listed"}
          </p>
          <p className="break-words">{item.description}</p>
        </li>
      ))}
    </ul>
  );
}
