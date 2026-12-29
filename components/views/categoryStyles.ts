import { CookingPot, Drill, LucideIcon, Shovel, Tent, Wrench } from "lucide-react";
import { Category } from "@/lib/types";

export const categoryStyles: Record<
  Category,
  { icon: LucideIcon; label: string; className: string }
> = {
  "power tools": {
    icon: Drill,
    label: "Power tools",
    className: "bg-orange-100 text-orange-700",
  },
  garden: {
    icon: Shovel,
    label: "Garden",
    className: "bg-lime-100 text-lime-700",
  },
  kitchen: {
    icon: CookingPot,
    label: "Kitchen",
    className: "bg-rose-100 text-rose-700",
  },
  camping: {
    icon: Tent,
    label: "Camping",
    className: "bg-sky-100 text-sky-700",
  },
  other: {
    icon: Wrench,
    label: "Other",
    className: "bg-stone-200 text-stone-700",
  },
};
