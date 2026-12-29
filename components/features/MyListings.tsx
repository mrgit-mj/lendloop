"use client";

import { useMutation, useQuery } from "convex/react";
import MyListingsView from "@/components/views/MyListingsView";
import { api } from "@/convex/_generated/api";
import { runAction } from "@/lib/runAction";

export default function MyListings() {
  const items = useQuery(api.items.listMine);
  const create = useMutation(api.items.create);
  const update = useMutation(api.items.update);
  const relist = useMutation(api.items.relist);
  const removeListing = useMutation(api.items.removeListing);

  return (
    <MyListingsView
      items={items}
      onCreate={(fields) =>
        runAction(create(fields), `${fields.name} is listed.`)
      }
      onUpdate={(item, fields) =>
        runAction(
          update({ itemId: item._id, ...fields }),
          `${fields.name} was updated.`,
        )
      }
      onRelist={(item) =>
        runAction(relist({ itemId: item._id }), `${item.name} is listed again.`)
      }
      onUnlist={(item) =>
        runAction(
          removeListing({ itemId: item._id, deleteItem: false }),
          `${item.name} is no longer listed.`,
        )
      }
      onDelete={(item) =>
        runAction(
          removeListing({ itemId: item._id, deleteItem: true }),
          ({ deleted }) =>
            deleted
              ? `${item.name} was deleted.`
              : `${item.name} is not listed, but was kept because it is borrowed. You can delete it once it is returned.`,
        )
      }
    />
  );
}
