import type { Metadata } from "next";
import AuthGate from "@/components/AuthGate";
import MyRequests from "@/components/MyRequests";

export const metadata: Metadata = { title: "My requests | LendLoop" };

export default function MyRequestsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-8">
      <h1 className="text-3xl font-bold">My requests</h1>
      <AuthGate>
        <MyRequests />
      </AuthGate>
    </main>
  );
}
