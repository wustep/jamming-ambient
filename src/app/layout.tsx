import type { Metadata } from "next";
import { Caveat, Patrick_Hand } from "next/font/google";
import "./globals.css";

const hand = Patrick_Hand({ variable: "--font-hand", subsets: ["latin"], weight: "400" });
const script = Caveat({ variable: "--font-script", subsets: ["latin"], weight: ["500", "700"] });
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || (host ? `https://${host}` : "http://localhost:3000")),
  title: "Jamming Ambient",
  description: "An endless lakeside post-rock concert for eleven animals and three loop pedals.",
  openGraph: { siteName: "Jamming Ambient", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${hand.variable} ${script.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
