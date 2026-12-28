"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import MyListing from "@/components/MyListing";
import { api } from "@/convex/_generated/api";

export default function MyListings() {
  const items = useQuery(api.items.listMine);
  const [notice, setNotice] = useState<string | null>(null);

  if (!items) return <p>Loading…</p>;
  return (
    <section className="space-y-4">
      {notice && <p role="status">{notice}</p>}
      {items.length === 0 && <p>You have no tools here.</p>}
      <ul className="space-y-4">
        {items.map((item) => (
          <MyListing key={item._id} item={item} onNotice={setNotice} />
        ))}
      </ul>
    </section>
  );
}
