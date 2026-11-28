import Link from "next/link";
import type { ColetaneaResumo } from "@/lib/conteudo";
import { mesAno, periodoSemana } from "@/lib/formatar";

function Item({ c }: { c: ColetaneaResumo }) {
  return (
    <li>
      <Link
        href={`/resumos/${c.semana}`}
        className="block rounded-xl px-2 py-4 transition-colors hover:bg-card active:opacity-70 sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-x-6 sm:px-3"
      >
        <span className="block text-sm text-muted sm:pt-1.5">Semana de {periodoSemana(c.semana)}</span>
        <span className="block">
          <span className="mt-0.5 block font-serif text-lg font-semibold leading-snug sm:mt-0">{c.titulo}</span>
          {c.resumo && <span className="mt-1 line-clamp-3 text-[15px] text-muted">{c.resumo}</span>}
        </span>
      </Link>
    </li>
  );
}

type Grupo = { chave: string; rotulo: string; itens: ColetaneaResumo[] };

/** Agrupa por mês do primeiro dia da semana, preservando a ordem (mais recente primeiro). */
function agruparPorMes(itens: ColetaneaResumo[]): Grupo[] {
  const grupos: Grupo[] = [];
  for (const c of itens) {
    const chave = c.semana.slice(0, 7);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo?.chave === chave) ultimo.itens.push(c);
    else grupos.push({ chave, rotulo: mesAno(c.semana), itens: [c] });
  }
  return grupos;
}

export function ListaColetaneas({
  itens,
  titulo,
  className = "mt-14",
  agrupar = false,
}: {
  itens: ColetaneaResumo[];
  titulo: string;
  className?: string;
  /** Agrupa por mês/ano (ex.: "Novembro de 2026"); usado no arquivo. */
  agrupar?: boolean;
}) {
  if (!itens.length) return null;

  if (agrupar) {
    return (
      <div className={`${className} max-w-4xl space-y-10`} aria-label={titulo} role="group">
        {agruparPorMes(itens).map((g) => (
          <section key={g.chave} aria-labelledby={`mes-${g.chave}`}>
            <h2
              id={`mes-${g.chave}`}
              className="border-b border-line pb-2 font-serif text-xl font-bold"
            >
              {g.rotulo}
            </h2>
            <ul className="divide-y divide-line">
              {g.itens.map((c) => (
                <Item key={c.semana} c={c} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  return (
    <section aria-labelledby="anteriores" className={`${className} max-w-4xl`}>
      <h2 id="anteriores" className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">
        {titulo}
      </h2>
      <ul className="divide-y divide-line">
        {itens.map((c) => (
          <Item key={c.semana} c={c} />
        ))}
      </ul>
    </section>
  );
}
