import type { Metadata } from "next";
import AuthGate from "@/components/features/AuthGate";
import MyListings from "@/components/features/MyListings";
import UsernameGate from "@/components/features/UsernameGate";

export const metadata: Metadata = { title: "My listings | LendLoop" };

export default function MyListingsPage() {
  return (
    <AuthGate>
      <UsernameGate>
        <MyListings />
      </UsernameGate>
    </AuthGate>
  );
}
