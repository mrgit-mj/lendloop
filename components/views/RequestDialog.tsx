"use client";

import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import UsernameForm from "@/components/views/UsernameForm";
import { formatDateRange, toDateString, toLocalDate } from "@/lib/dates";

export default function RequestDialog({
  toolName,
  today,
  needsUsername,
  onSaveUsername,
  onRequest,
}: {
  toolName: string;
  today: string;
  needsUsername: boolean;
  onSaveUsername: (username: string) => Promise<boolean>;
  onRequest: (startDate: string, endDate: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<DateRange>();
  const [saving, setSaving] = useState(false);

  const start = range?.from && toDateString(range.from);
  const end = range?.to ? toDateString(range.to) : start;

  async function send() {
    if (!start || !end) return;
    setSaving(true);
    if (await onRequest(start, end)) {
      setOpen(false);
      setRange(undefined);
    }
    setSaving(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <CalendarPlus data-icon="inline-start" />
          Request to borrow
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Borrow {toolName}</DialogTitle>
          <DialogDescription>
            {needsUsername
              ? "Choose a username first, so the owner knows who is asking."
              : "Pick the first and last day you need it."}
          </DialogDescription>
        </DialogHeader>
        {needsUsername ? (
          <UsernameForm onSave={onSaveUsername} />
        ) : (
          <>
            <Calendar
              mode="range"
              selected={range}
              onSelect={setRange}
              defaultMonth={toLocalDate(today)}
              today={toLocalDate(today)}
              disabled={{ before: toLocalDate(today) }}
              className="mx-auto bg-transparent [--cell-size:--spacing(9)]"
            />
            <p aria-live="polite" className="text-center text-sm font-medium">
              {start && end ? formatDateRange(start, end) : "No dates selected"}
            </p>
            <DialogFooter>
              <Button disabled={!start || saving} onClick={send}>
                Send request
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
