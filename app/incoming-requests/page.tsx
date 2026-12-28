import type { Metadata } from "next";
import AuthGate from "@/components/AuthGate";
import IncomingRequests from "@/components/IncomingRequests";

export const metadata: Metadata = { title: "Incoming requests | LendLoop" };

export default function IncomingRequestsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-8">
      <h1 className="text-3xl font-bold">Incoming requests</h1>
      <AuthGate>
        <IncomingRequests />
      </AuthGate>
    </main>
  );
}
