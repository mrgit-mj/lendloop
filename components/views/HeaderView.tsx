"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Repeat } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/tools", label: "Tools" },
  { href: "/my-listings", label: "My listings" },
  { href: "/my-requests", label: "My requests" },
  { href: "/incoming-requests", label: "Incoming requests" },
];
const adminLink = { href: "/admin", label: "Admin" };

export default function HeaderView({
  showLinks,
  isAdmin,
  account,
}: {
  showLinks: boolean;
  isAdmin: boolean;
  account: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 px-4">
        <Link
          href="/"
          className="flex h-14 items-center gap-2 font-semibold tracking-tight"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Repeat aria-hidden className="size-4" />
          </span>
          LendLoop
        </Link>
        <div className="ml-auto flex h-14 items-center md:order-last">
          {account}
        </div>
        {showLinks && (
          <nav className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 pb-2 md:mx-0 md:w-auto md:p-0">
            {(isAdmin ? [...links, adminLink] : links).map(
              ({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-sm whitespace-nowrap text-muted-foreground hover:text-foreground",
                    pathname === href && "bg-muted font-medium text-foreground",
                  )}
                >
                  {label}
                </Link>
              ),
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
