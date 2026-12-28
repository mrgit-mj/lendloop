import Link from "next/link";
import AuthGate from "@/components/AuthGate";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-8">
      <h1 className="text-3xl font-bold">LendLoop</h1>
      <p>Borrow what you need. Lend what you don’t.</p>
      <AuthGate>
        <Link href="/my-listings" className="underline">
          Go to my listings
        </Link>
      </AuthGate>
    </main>
  );
}
