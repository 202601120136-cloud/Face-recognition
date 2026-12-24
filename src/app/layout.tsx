import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "katex/dist/katex.min.css";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { ClickRipples } from "@/components/site/ClickRipples";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FACE MATH AI — Mathematics Behind AI-Based Face Recognition",
  description:
    "Discover how mathematics, linear algebra, vectors, matrices, geometry and similarity calculations make AI-based face recognition possible. Register a face, verify identity and watch live mathematical calculations on your own photograph.",
  applicationName: "FACE MATH AI",
  keywords: [
    "face recognition",
    "mathematics",
    "linear algebra",
    "cosine similarity",
    "embeddings",
    "SFace",
    "YuNet",
    "OpenCV",
    "educational",
  ],
};

export const viewport: Viewport = {
  themeColor: "#0b0d11",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col font-sans antialiased`}>
        <TooltipProvider>
          <Toaster />
          <ClickRipples />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </TooltipProvider>
        {/* WARNING FOR AGENT: DO NOT REMOVE THIS SCRIPT */}
        <Script src="https://cdn.jsdelivr.net/gh/IdeavoAI/ideavo-scripts@latest/scripts/ideavo.min.js" />
      </body>
    </html>
  );
}
