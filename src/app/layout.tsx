import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from "next/font/google";
import { Agentation } from "agentation";
import { Sidebar } from "@/components/layout/Sidebar";
import "./globals.css";

/* ── Font Configuration ──────────────────────────────────────────────────── */

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-data",
});

/* ── Metadata ────────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: "Instagram Command Center",
  description:
    "Advanced Instagram analytics dashboard for laser engraving business. Track engagement, analyze post performance, and optimize your content strategy with AI-powered insights.",
  icons: {
    icon: "/favicon.ico",
  },
};

/* ── Root Layout ─────────────────────────────────────────────────────────── */

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh bg-bg-deep text-text-primary">
        <div className="flex min-h-dvh">
          {/* Sidebar navigation */}
          <Sidebar />

          {/* Main content area — offset by collapsed sidebar width */}
          <main
            className="main-content flex-1 min-w-0 transition-normal"
            style={{ marginLeft: "var(--spacing-sidebar-collapsed)" }}
          >
            <div className="p-4 lg:p-6 max-w-[1600px] mx-auto">
              {children}
            </div>
          </main>
        </div>
        {process.env.NODE_ENV === "development" && <Agentation />}
      </body>
    </html>
  );
}
