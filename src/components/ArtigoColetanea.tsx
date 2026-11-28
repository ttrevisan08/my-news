import type { Coletanea } from "@/lib/conteudo";
import { periodoSemana } from "@/lib/formatar";

export function ArtigoColetanea({ c }: { c: Coletanea }) {
  return (
    <article>
      <p className="text-sm font-medium uppercase tracking-wider text-accent">Semana de {periodoSemana(c.semana)}</p>
      <h1 className="mt-2 font-serif text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{c.titulo}</h1>
      {c.resumo && <p className="mt-3 text-lg leading-snug text-muted">{c.resumo}</p>}
      <p className="mt-3 text-sm text-muted">
        {c.edicoes} {c.edicoes === 1 ? "edição lida" : "edições lidas"}
        {c.fontes.length > 0 && <> · {c.fontes.join(", ")}</>}
      </p>
      <div className="prose mt-8" dangerouslySetInnerHTML={{ __html: c.html }} />
    </article>
  );
}
