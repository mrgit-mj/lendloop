import type { Metadata } from "next";
import AuthGate from "@/components/AuthGate";
import ListingForm from "@/components/ListingForm";
import MyListings from "@/components/MyListings";
import UsernameGate from "@/components/UsernameGate";

export const metadata: Metadata = { title: "My listings | LendLoop" };

export default function MyListingsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-8">
      <h1 className="text-3xl font-bold">My listings</h1>
      <AuthGate>
        <UsernameGate>
          <ListingForm />
          <MyListings />
        </UsernameGate>
      </AuthGate>
    </main>
  );
}
