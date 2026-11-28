"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; rotulo: string; ativo: (p: string) => boolean };

export function NavLinks() {
  const pathname = usePathname();
  const itens: Item[] = [
    { href: "/", rotulo: "Início", ativo: (p) => p === "/" || p.startsWith("/topicos") },
    { href: "/resumos", rotulo: "Resumos", ativo: (p) => p.startsWith("/resumos") },
  ];
  return (
    <nav aria-label="Principal" className="flex gap-1">
      {itens.map(({ href, rotulo, ativo }) => {
        const atual = ativo(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={`flex min-h-12 items-center rounded-lg px-2.5 text-[15px] font-medium transition-colors lg:px-4 ${
              atual ? "text-accent" : "text-muted hover:bg-badge hover:text-fg"
            }`}
          >
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
