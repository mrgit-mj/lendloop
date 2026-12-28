"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Authenticated } from "convex/react";
import AdminOnly from "@/components/AdminOnly";

export default function Header() {
  return (
    <header className="mx-auto flex max-w-2xl items-center gap-6 px-8 py-4">
      <Link href="/" className="font-bold">
        LendLoop
      </Link>
      <Authenticated>
        <nav className="flex gap-4">
          <Link href="/tools">Tools</Link>
          <Link href="/my-listings">My listings</Link>
          <Link href="/my-requests">My requests</Link>
          <Link href="/incoming-requests">Incoming requests</Link>
          <AdminOnly>
            <Link href="/admin">Admin</Link>
          </AdminOnly>
        </nav>
        <div className="ml-auto">
          <UserButton />
        </div>
      </Authenticated>
    </header>
  );
}
