import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Atlante russo · Il tuo spazio di studio",
  description: "Mappe personali per imparare il russo, un luogo alla volta.",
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
    <html lang="it">
      <body className="antialiased">{children}</body>
    </html>
  );
}
