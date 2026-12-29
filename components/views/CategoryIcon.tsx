import { categoryStyles } from "@/components/views/categoryStyles";
import { cn } from "@/lib/utils";
import { Category } from "@/lib/types";

export default function CategoryIcon({ category }: { category: Category }) {
  const { icon: Icon, className } = categoryStyles[category];
  return (
    <div
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-lg",
        className,
      )}
    >
      <Icon aria-hidden className="size-5" />
    </div>
  );
}
