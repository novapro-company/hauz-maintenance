import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Commissioner (SIL Open Font License), self-hosted so builds don't depend on Google Fonts.
const commissioner = localFont({
  src: "./fonts/Commissioner-latin.woff2",
  variable: "--font-commissioner",
  weight: "300 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Hauz Maintenance", template: "%s · Hauz Maintenance" },
  description: "Maintenance tracking for Hauz Management properties",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Hauz Maintenance" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F5F2EE",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-AU">
      <body className={`${commissioner.variable} antialiased`}>{children}</body>
    </html>
  );
}
