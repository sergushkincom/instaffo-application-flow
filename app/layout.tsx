import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const manrope = localFont({
  src: [
    { path: "../fonts/manrope-latin-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/manrope-latin-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-manrope",
  display: "swap",
});

const siteUrl = "https://instaffo-application-flow.pages.dev";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Send application",
  description: "Questions from the company before you send an application.",
  alternates: { canonical: siteUrl },
  openGraph: { url: siteUrl },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
