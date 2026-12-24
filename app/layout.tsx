import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ocula",
  description: "Atlas dan ruang ajar oftalmologi interaktif: anatomi, fisiologi, patologi, dan neuro-oftalmologi dalam tiga dimensi.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

// The framework router reloads the page on Back, which would rebuild the WebGL stage. Chrome fires window
// listeners in registration order, so this one has to exist before any other script; the shell sets the handler.
const BACK = "addEventListener('popstate',function(e){if(window.__oculaBack&&window.__oculaBack())e.stopImmediatePropagation()},true)";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head><script dangerouslySetInnerHTML={{ __html: BACK }} /></head>
      <body className="antialiased" style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
