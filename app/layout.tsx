import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ocula",
  description: "Atlas dan ruang ajar oftalmologi interaktif: anatomi, fisiologi, patologi, dan neuro-oftalmologi dalam tiga dimensi.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased" style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
