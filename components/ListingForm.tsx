"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { FunctionReturnType } from "convex/server";
import { Infer } from "convex/values";
import { api } from "@/convex/_generated/api";
import { category, condition } from "@/convex/validators";
import { errorMessage } from "@/lib/errorMessage";

const fieldClass = "mt-1 block w-full rounded border px-3 py-2";

export type MyItem = FunctionReturnType<typeof api.items.listMine>[number];

// Lists a new tool, or edits the given one.
export default function ListingForm({
  item,
  onDone,
}: {
  item?: MyItem;
  onDone?: () => void;
}) {
  const create = useMutation(api.items.create);
  const update = useMutation(api.items.update);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    setError(null);
    try {
      const fields = {
        name: String(data.get("name")),
        category: data.get("category") as Infer<typeof category>,
        condition: data.get("condition") as Infer<typeof condition>,
        description: String(data.get("description")),
      };
      if (item) await update({ itemId: item._id, ...fields });
      else await create(fields);
      form.reset();
      onDone?.();
    } catch (e) {
      setError(errorMessage(e, "Could not save your tool. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-medium">{item ? "Edit tool" : "List a tool"}</h2>
      <label className="block">
        Name
        <input
          name="name"
          defaultValue={item?.name}
          required
          maxLength={80}
          className={fieldClass}
        />
      </label>
      <label className="block">
        Category
        <select
          name="category"
          defaultValue={item?.category}
          className={fieldClass}
        >
          {category.members.map(({ value }) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className="block">
        Condition
        <select
          name="condition"
          defaultValue={item?.condition}
          className={fieldClass}
        >
          {condition.members.map(({ value }) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className="block">
        Description
        <textarea
          name="description"
          defaultValue={item?.description}
          required
          maxLength={500}
          rows={3}
          className={fieldClass}
        />
      </label>
      <button
        disabled={saving}
        className="cursor-pointer rounded bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {item ? "Save" : "List tool"}
      </button>
      {onDone && (
        <button type="button" onClick={onDone} className="ml-4 cursor-pointer">
          Cancel
        </button>
      )}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
