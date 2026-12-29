import type { Metadata } from "next";
import AuthGate from "@/components/features/AuthGate";
import MyRequests from "@/components/features/MyRequests";

export const metadata: Metadata = { title: "My requests | LendLoop" };

export default function MyRequestsPage() {
  return (
    <AuthGate>
      <MyRequests />
    </AuthGate>
  );
}
