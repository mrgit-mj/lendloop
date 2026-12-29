import { Wrench } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import CardSkeletons from "@/components/views/CardSkeletons";
import CategoryIcon from "@/components/views/CategoryIcon";
import { categoryStyles } from "@/components/views/categoryStyles";
import EmptyState from "@/components/views/EmptyState";
import { PublicTool } from "@/lib/types";

export default function PublicToolsView({ tools }: { tools?: PublicTool[] }) {
  if (!tools) return <CardSkeletons />;
  if (tools.length === 0) {
    return (
      <EmptyState icon={Wrench} title="No tools are available right now." />
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool, i) => (
        <li key={i}>
          <Card>
            <CardContent className="flex items-center gap-3">
              <CategoryIcon category={tool.category} />
              <div className="min-w-0">
                <h3 className="font-medium break-words">{tool.name}</h3>
                <p className="text-muted-foreground">
                  {categoryStyles[tool.category].label}
                </p>
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
