import type { Metadata, Viewport } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { Rodape } from "@/components/Rodape";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "my news", template: "%s · my news" },
  description: "Sua coletânea semanal de notícias",
  appleWebApp: { capable: true, title: "my news", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f5" },
    { media: "(prefers-color-scheme: dark)", color: "#111110" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col">
        <Cabecalho />
        <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-4 pt-8 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]">
          {children}
        </main>
        <Rodape />
      </body>
    </html>
  );
}
