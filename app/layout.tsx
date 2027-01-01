import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { SiteFooter } from "../components/SiteFooter";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://instaffo.sergushkin.dev"),
  alternates: { canonical: "./" },
  title: "Send application",
  description: "Questions from the company before you send an application.",
  openGraph: {
    type: "website",
    url: "/",
    title: "Application question flow",
    description: "Questions from the company before you send an application.",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={manrope.variable}>
      <body>
        <div className="page">
          <main className="page-main">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
