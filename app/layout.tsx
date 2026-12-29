import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import ConvexClientProvider from "@/components/features/ConvexClientProvider";
import Header from "@/components/features/Header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "LendLoop",
  description: "Borrow what you need. Lend what you don’t.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-svh antialiased">
        <ClerkProvider appearance={{ theme: shadcn }}>
          <ConvexClientProvider>
            <Header />
            {children}
            <Toaster position="bottom-center" />
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
