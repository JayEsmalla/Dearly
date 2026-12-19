import type { Metadata } from "next";
import "@fontsource-variable/figtree/wght.css";
import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "./globals.css";
import "./mobile-first.css";

export const metadata: Metadata = {
  title: "Dearly — Digital Christmas gifts",
  description:
    "Arrange a Christmas bouquet, write a letter, or decorate a tree and share your digital gift by link or QR code.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
