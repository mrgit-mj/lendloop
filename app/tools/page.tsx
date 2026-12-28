import type { Metadata } from "next";
import AuthGate from "@/components/AuthGate";
import ToolList from "@/components/ToolList";

export const metadata: Metadata = { title: "Tools | LendLoop" };

export default function ToolsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-8">
      <h1 className="text-3xl font-bold">Tools</h1>
      <AuthGate>
        <ToolList />
      </AuthGate>
    </main>
  );
}
