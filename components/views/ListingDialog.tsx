"use client";

import { FormEvent, ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { categoryStyles } from "@/components/views/categoryStyles";
import {
  categories,
  Category,
  Condition,
  conditions,
  ListingFields,
} from "@/lib/types";

// Lists a new tool, or edits the given one.
export default function ListingDialog({
  trigger,
  item,
  onSave,
}: {
  trigger: ReactNode;
  item?: ListingFields;
  onSave: (fields: ListingFields) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    const saved = await onSave({
      name: String(data.get("name")),
      category: data.get("category") as Category,
      condition: data.get("condition") as Condition,
      description: String(data.get("description")),
    });
    setSaving(false);
    if (saved) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit tool" : "List a tool"}</DialogTitle>
          <DialogDescription>
            {item
              ? "Update what your neighbors see."
              : "Your neighbors can request it as soon as you save."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                name="name"
                defaultValue={item?.name}
                required
                maxLength={80}
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="category">Category</FieldLabel>
                <NativeSelect
                  id="category"
                  name="category"
                  defaultValue={item?.category}
                  className="w-full"
                >
                  {categories.map((value) => (
                    <NativeSelectOption key={value} value={value}>
                      {categoryStyles[value].label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="condition">Condition</FieldLabel>
                <NativeSelect
                  id="condition"
                  name="condition"
                  defaultValue={item?.condition}
                  className="w-full capitalize"
                >
                  {conditions.map((value) => (
                    <NativeSelectOption key={value} value={value}>
                      {value}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea
                id="description"
                name="description"
                defaultValue={item?.description}
                required
                maxLength={500}
                rows={3}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {item ? "Save changes" : "List tool"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
