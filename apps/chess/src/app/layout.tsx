import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChatBridge Chess",
  description: "Chess plugin for ChatBridge",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
