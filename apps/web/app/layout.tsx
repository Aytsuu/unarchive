import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { cn } from "@/lib/utils";
import { QueryProvider } from "@/components/query-provider";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { themeBootScript } from "@/lib/theme/boot-script";
import { DevAutofillToolbar } from "@/components/dev-tools/autofill-toolbar";
import { VercelInsights } from "@/components/vercel-insights";
import { stripExtensionHydrationAttributesScript } from "@/lib/hydration/extension-attributes";

const googleSans = localFont({
  src: "./fonts/google-sans-latin.woff2",
  variable: "--font-google-sans",
  weight: "400 700",
  display: "swap",
  adjustFontFallback: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Unarchive",
  description: "",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", googleSans.variable, geistMono.variable, "font-sans")}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: stripExtensionHydrationAttributesScript }} />
        <QueryProvider><ThemeProvider><TooltipProvider>{children}<Toaster />{process.env.NODE_ENV === "development" && <Suspense fallback={null}><DevAutofillToolbar /></Suspense>}</TooltipProvider></ThemeProvider></QueryProvider>
        <Suspense fallback={null}><VercelInsights /></Suspense>
      </body>
    </html>
  );
}
