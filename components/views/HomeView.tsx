import { ReactNode } from "react";

export default function HomeView({
  action,
  tools,
}: {
  action: ReactNode;
  tools: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-5xl px-4">
      <section className="flex flex-col items-center gap-5 py-16 text-center sm:py-24">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Borrow what you need. Lend what you don’t.
        </h1>
        <p className="max-w-md text-lg text-pretty text-muted-foreground">
          LendLoop is where neighbors share the tools they already own.
        </p>
        <div className="flex h-9 items-center">{action}</div>
      </section>
      <section className="space-y-4 pb-16">
        <h2 className="text-lg font-semibold tracking-tight">
          Available tools
        </h2>
        {tools}
      </section>
    </main>
  );
}
