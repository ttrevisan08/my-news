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
        <a
          href="#conteudo"
          className="fixed left-3 top-3 z-20 -translate-y-20 rounded-lg bg-accent px-4 py-2 font-medium text-white focus:translate-y-0"
        >
          Ir para o conteúdo
        </a>
        <Cabecalho />
        <main id="conteudo" tabIndex={-1} className="shell flex-1 pb-4 pt-8 outline-none lg:pt-12">
          {children}
        </main>
        <Rodape />
      </body>
    </html>
  );
}
