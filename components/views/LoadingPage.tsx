import CardSkeletons from "@/components/views/CardSkeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:py-10">
      <Skeleton className="h-8 w-48" />
      <CardSkeletons />
    </main>
  );
}
