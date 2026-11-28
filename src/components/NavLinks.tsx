"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  { href: "/", rotulo: "Coletânea" },
  { href: "/edicoes", rotulo: "Edições" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="flex gap-1">
      {itens.map(({ href, rotulo }) => {
        const ativo = href === "/" ? !pathname.startsWith("/edicoes") : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={`flex min-h-12 items-center px-3 text-[15px] font-medium transition-colors ${
              ativo ? "text-accent" : "text-muted hover:text-fg"
            }`}
          >
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
