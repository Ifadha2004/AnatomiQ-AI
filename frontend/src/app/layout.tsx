import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import QueryProvider from "@/providers/QueryProvider";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AnatomiQ AI",
    template: "%s | AnatomiQ AI",
  },
  description:
    "AI-powered anatomical recognition and medical imaging verification.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${geistMono.variable}`}
    >
      <body
        className={`${inter.className} min-h-screen antialiased`}
      >
        <QueryProvider>
          {children}

          <Toaster
            theme="dark"
            position="bottom-right"
          />
        </QueryProvider>
      </body>
    </html>
  );
}