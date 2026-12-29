import type { Metadata } from "next";
import AuthGate from "@/components/features/AuthGate";
import IncomingRequests from "@/components/features/IncomingRequests";

export const metadata: Metadata = { title: "Incoming requests | LendLoop" };

export default function IncomingRequestsPage() {
  return (
    <AuthGate>
      <IncomingRequests />
    </AuthGate>
  );
}
