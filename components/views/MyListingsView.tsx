"use client";

import { Eye, EyeOff, Pencil, Plus, Trash2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import CardSkeletons from "@/components/views/CardSkeletons";
import ConfirmDialog from "@/components/views/ConfirmDialog";
import EmptyState from "@/components/views/EmptyState";
import ListingDialog from "@/components/views/ListingDialog";
import PageLayout from "@/components/views/PageLayout";
import ToolCard from "@/components/views/ToolCard";
import { ListingFields, MyItem } from "@/lib/types";

export default function MyListingsView({
  items,
  onCreate,
  onUpdate,
  onRelist,
  onUnlist,
  onDelete,
}: {
  items?: MyItem[];
  onCreate: (fields: ListingFields) => Promise<boolean>;
  onUpdate: (item: MyItem, fields: ListingFields) => Promise<boolean>;
  onRelist: (item: MyItem) => void;
  onUnlist: (item: MyItem) => void;
  onDelete: (item: MyItem) => void;
}) {
  return (
    <PageLayout
      title="My listings"
      description="The tools you lend to your neighbors."
      action={
        <ListingDialog
          onSave={onCreate}
          trigger={
            <Button>
              <Plus data-icon="inline-start" />
              List a tool
            </Button>
          }
        />
      }
    >
      {!items && <CardSkeletons />}
      {items?.length === 0 && (
        <EmptyState
          icon={Wrench}
          title="You have no tools here."
          description="List one you don’t use every day."
        />
      )}
      {items && items.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id}>
              <ToolCard
                tool={item}
                status={item.isListed ? "listed" : "not listed"}
              >
                <ListingDialog
                  item={item}
                  onSave={(fields) => onUpdate(item, fields)}
                  trigger={
                    <Button variant="outline">
                      <Pencil data-icon="inline-start" />
                      Edit
                    </Button>
                  }
                />
                {item.isListed ? (
                  <ConfirmDialog
                    title={`Unlist ${item.name}?`}
                    description="Neighbors will no longer see this tool, and pending requests will be declined. Approved loans continue. You can list it again later."
                    actionLabel="Unlist"
                    onConfirm={() => onUnlist(item)}
                    trigger={
                      <Button variant="outline">
                        <EyeOff data-icon="inline-start" />
                        Unlist
                      </Button>
                    }
                  />
                ) : (
                  <Button variant="outline" onClick={() => onRelist(item)}>
                    <Eye data-icon="inline-start" />
                    List again
                  </Button>
                )}
                <ConfirmDialog
                  title={`Delete ${item.name}?`}
                  description="Pending requests and approved loans that haven’t started will be declined. If the tool is borrowed right now, it is only unlisted."
                  actionLabel="Delete"
                  destructive
                  onConfirm={() => onDelete(item)}
                  trigger={
                    <Button variant="destructive">
                      <Trash2 data-icon="inline-start" />
                      Delete
                    </Button>
                  }
                />
              </ToolCard>
            </li>
          ))}
        </ul>
      )}
    </PageLayout>
  );
}
