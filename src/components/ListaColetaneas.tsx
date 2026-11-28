import Link from "next/link";
import type { ColetaneaResumo } from "@/lib/conteudo";
import { periodoSemana } from "@/lib/formatar";

export function ListaColetaneas({ itens, titulo }: { itens: ColetaneaResumo[]; titulo: string }) {
  if (!itens.length) return null;
  return (
    <section aria-labelledby="anteriores" className="mt-14">
      <h2 id="anteriores" className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">
        {titulo}
      </h2>
      <ul className="divide-y divide-line">
        {itens.map((c) => (
          <li key={c.semana}>
            <Link href={`/coletanea/${c.semana}`} className="block py-4 active:opacity-70">
              <span className="block text-sm text-muted">Semana de {periodoSemana(c.semana)}</span>
              <span className="mt-0.5 block font-serif text-lg font-semibold leading-snug">{c.titulo}</span>
              {c.resumo && <span className="mt-1 block text-[15px] text-muted">{c.resumo}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
