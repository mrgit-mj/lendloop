import { ReactNode } from "react";
import { BadgeCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import CategoryIcon from "@/components/views/CategoryIcon";
import { categoryStyles } from "@/components/views/categoryStyles";
import StatusBadge, { Status } from "@/components/views/StatusBadge";
import { ListingFields } from "@/lib/types";

// Used on Tools and My listings. Buttons go in as children.
export default function ToolCard({
  tool,
  status,
  owner,
  isTrustedLender,
  children,
}: {
  tool: ListingFields;
  status: Status;
  owner?: string;
  isTrustedLender?: boolean;
  children?: ReactNode;
}) {
  return (
    <Card className="h-full">
      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <CategoryIcon category={tool.category} />
          <StatusBadge status={status} />
        </div>
        <div className="space-y-0.5">
          <h2 className="text-base font-medium break-words">{tool.name}</h2>
          <p className="text-muted-foreground">
            {categoryStyles[tool.category].label} · Condition: {tool.condition}
          </p>
        </div>
        <p className="break-words">{tool.description}</p>
        {owner && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
            {owner}
            {isTrustedLender && (
              <span className="flex items-center gap-1 font-medium text-primary">
                <BadgeCheck aria-hidden className="size-4" />
                Trusted Lender
              </span>
            )}
          </p>
        )}
        {children && (
          <div className="mt-auto flex flex-wrap gap-2 pt-1">{children}</div>
        )}
      </CardContent>
    </Card>
  );
}
