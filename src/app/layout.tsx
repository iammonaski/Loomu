import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { TRPCReactProvider } from "@/client/trpc";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const appUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  applicationName: "Loomu",
  title: {
    default: "Loomu",
    template: "%s — Loomu",
  },
  description:
    "A calm collaborative workspace for your team's docs. Live cursors, Koda AI assistant, voice calls, public sharing, export, and offline support.",
  openGraph: {
    type: "website",
    siteName: "Loomu",
    title: "Loomu — Write together, always in sync",
    description:
      "A calm collaborative workspace for your team's docs. Live cursors, Koda AI assistant, voice calls, public sharing, export, and offline support.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Loomu — Write together, always in sync",
    description:
      "A calm collaborative workspace for your team's docs. Live cursors, Koda AI assistant, voice calls, public sharing, export, and offline support.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <TRPCReactProvider>
            <TooltipProvider>
              {children}
              <Toaster />
            </TooltipProvider>
          </TRPCReactProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
