"use client";

import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import CardSkeletons from "@/components/views/CardSkeletons";
import { categoryStyles } from "@/components/views/categoryStyles";
import EmptyState from "@/components/views/EmptyState";
import PageLayout from "@/components/views/PageLayout";
import RequestDialog from "@/components/views/RequestDialog";
import ToolCard from "@/components/views/ToolCard";
import { categories, Category, Tool } from "@/lib/types";

export default function ToolsView({
  tools,
  today,
  category,
  onCategoryChange,
  needsUsername,
  onSaveUsername,
  onRequest,
}: {
  tools?: Tool[];
  today: string | null;
  category?: Category;
  onCategoryChange: (category?: Category) => void;
  needsUsername: boolean;
  onSaveUsername: (username: string) => Promise<boolean>;
  onRequest: (
    itemId: Tool["_id"],
    startDate: string,
    endDate: string,
  ) => Promise<boolean>;
}) {
  return (
    <PageLayout title="Tools" description="Find a tool to borrow.">
      <div
        role="group"
        aria-label="Filter by category"
        className="flex flex-wrap gap-2"
      >
        <Button
          variant={category ? "outline" : "default"}
          aria-pressed={!category}
          onClick={() => onCategoryChange(undefined)}
        >
          All
        </Button>
        {categories.map((value) => {
          const { icon: Icon, label } = categoryStyles[value];
          return (
            <Button
              key={value}
              variant={category === value ? "default" : "outline"}
              aria-pressed={category === value}
              onClick={() => onCategoryChange(value)}
            >
              <Icon data-icon="inline-start" />
              {label}
            </Button>
          );
        })}
      </div>
      {!tools && <CardSkeletons />}
      {tools?.length === 0 && (
        <EmptyState
          icon={SearchX}
          title="No tools found."
          description={category && "Try another category."}
        />
      )}
      {tools && tools.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <li key={tool._id}>
              <ToolCard
                tool={tool}
                status={tool.status}
                owner={tool.isMine ? "Your tool" : `From ${tool.ownerUsername}`}
                isTrustedLender={tool.isTrustedLender}
              >
                {!tool.isMine && today && (
                  <RequestDialog
                    toolName={tool.name}
                    today={today}
                    needsUsername={needsUsername}
                    onSaveUsername={onSaveUsername}
                    onRequest={(start, end) => onRequest(tool._id, start, end)}
                  />
                )}
              </ToolCard>
            </li>
          ))}
        </ul>
      )}
    </PageLayout>
  );
}
