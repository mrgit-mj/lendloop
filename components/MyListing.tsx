"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import ListingForm, { MyItem } from "@/components/ListingForm";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errorMessage";

export default function MyListing({
  item,
  onNotice,
}: {
  item: MyItem;
  onNotice: (notice: string | null) => void;
}) {
  const removeListing = useMutation(api.items.removeListing);
  const relist = useMutation(api.items.relist);
  const [mode, setMode] = useState<"view" | "edit" | "remove">("view");
  const [deleteItem, setDeleteItem] = useState(true);
  const [saving, setSaving] = useState(false);

  async function run(action: () => Promise<string>) {
    setSaving(true);
    try {
      onNotice(await action());
      setMode("view");
    } catch (e) {
      onNotice(errorMessage(e, "Something went wrong. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  const remove = () =>
    run(async () => {
      const wantsDelete = deleteItem || !item.isListed;
      const { deleted } = await removeListing({
        itemId: item._id,
        deleteItem: wantsDelete,
      });
      if (deleted) return `${item.name} was deleted.`;
      if (wantsDelete) {
        return `${item.name} is not listed, but was kept because it is borrowed. You can delete it once it is returned.`;
      }
      return `${item.name} is no longer listed.`;
    });

  if (mode === "edit") {
    return (
      <li className="rounded border p-4">
        <ListingForm item={item} onDone={() => setMode("view")} />
      </li>
    );
  }
  return (
    <li className="space-y-2 rounded border p-4">
      <h2 className="font-medium">{item.name}</h2>
      <p className="text-sm text-gray-600">
        {item.category} · {item.condition} ·{" "}
        {item.isListed ? "listed" : "not listed"}
      </p>
      <p className="break-words">{item.description}</p>
      {mode === "view" ? (
        <div className="flex gap-4 text-sm underline">
          <button className="cursor-pointer" onClick={() => setMode("edit")}>
            Edit
          </button>
          {!item.isListed && (
            <button
              className="cursor-pointer"
              disabled={saving}
              onClick={() =>
                run(async () => {
                  await relist({ itemId: item._id });
                  return `${item.name} is listed again.`;
                })
              }
            >
              List again
            </button>
          )}
          <button className="cursor-pointer" onClick={() => setMode("remove")}>
            {item.isListed ? "Remove listing" : "Delete"}
          </button>
        </div>
      ) : (
        <div className="space-y-2 rounded bg-gray-100 p-3 text-sm text-black">
          <p>
            Pending requests will be declined. Deleting the tool also declines
            approved loans that haven’t started.
          </p>
          {item.isListed && (
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={deleteItem}
                onChange={(e) => setDeleteItem(e.target.checked)}
              />
              Also delete this item
            </label>
          )}
          <div className="flex gap-4">
            <button
              className="cursor-pointer font-medium text-red-700"
              disabled={saving}
              onClick={remove}
            >
              {item.isListed ? "Remove listing" : "Delete"}
            </button>
            <button className="cursor-pointer" onClick={() => setMode("view")}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
