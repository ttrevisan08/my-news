"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; rotulo: string; ativo: (p: string) => boolean };

export function NavLinks({ ultimaSemana }: { ultimaSemana: string | null }) {
  const pathname = usePathname();
  const itens: Item[] = [
    { href: "/", rotulo: "Início", ativo: (p) => p === "/" || p.startsWith("/topicos") },
    ...(ultimaSemana
      ? [{ href: `/coletanea/${ultimaSemana}`, rotulo: "Coletânea", ativo: (p: string) => p.startsWith("/coletanea") }]
      : []),
    { href: "/edicoes", rotulo: "Edições", ativo: (p) => p.startsWith("/edicoes") },
  ];
  return (
    <nav aria-label="Principal" className="flex">
      {itens.map(({ href, rotulo, ativo }) => {
        const atual = ativo(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={`flex min-h-12 items-center px-2.5 text-[15px] font-medium transition-colors ${
              atual ? "text-accent" : "text-muted hover:text-fg"
            }`}
          >
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
