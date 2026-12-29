import type { Metadata } from "next";
import Admin from "@/components/features/Admin";
import AdminOnly from "@/components/features/AdminOnly";
import AuthGate from "@/components/features/AuthGate";
import MessagePage from "@/components/views/MessagePage";

export const metadata: Metadata = { title: "Admin | LendLoop" };

export default function AdminPage() {
  return (
    <AuthGate>
      <AdminOnly fallback={<MessagePage title="Only admins can see this page." />}>
        <Admin />
      </AdminOnly>
    </AuthGate>
  );
}
