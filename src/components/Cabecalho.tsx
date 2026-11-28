import Link from "next/link";
import { listarColetaneas } from "@/lib/conteudo";
import { NavLinks } from "./NavLinks";

export async function Cabecalho() {
  const ultima = (await listarColetaneas())[0]?.semana ?? null;
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-5 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]">
        <Link href="/" className="flex min-h-12 shrink-0 items-center font-serif text-xl font-bold tracking-tight">
          my<span className="text-accent"> news</span>
        </Link>
        <NavLinks ultimaSemana={ultima} />
      </div>
    </header>
  );
}
