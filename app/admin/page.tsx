import type { Metadata } from "next";
import AdminOnly from "@/components/AdminOnly";
import AdminPanel from "@/components/AdminPanel";
import AuthGate from "@/components/AuthGate";

export const metadata: Metadata = { title: "Admin | LendLoop" };

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-8">
      <h1 className="text-3xl font-bold">Admin</h1>
      <AuthGate>
        <AdminOnly fallback={<p>Only admins can see this page.</p>}>
          <AdminPanel />
        </AdminOnly>
      </AuthGate>
    </main>
  );
}
