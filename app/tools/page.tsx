import type { Metadata } from "next";
import AuthGate from "@/components/features/AuthGate";
import Tools from "@/components/features/Tools";

export const metadata: Metadata = { title: "Tools | LendLoop" };

export default function ToolsPage() {
  return (
    <AuthGate>
      <Tools />
    </AuthGate>
  );
}
