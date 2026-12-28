import AuthControls from "@/components/AuthControls";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-8">
      <h1 className="text-3xl font-bold">LendLoop</h1>
      <p>Borrow what you need. Lend what you don’t.</p>
      <AuthControls />
    </main>
  );
}
