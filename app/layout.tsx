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
  title: "Send application",
  description: "Questions from the company before you send an application.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={manrope.variable}>
      <body>
        <div className="page">
          <div className="page-main">{children}</div>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
