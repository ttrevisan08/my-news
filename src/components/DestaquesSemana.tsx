import Link from "next/link";
import type { ItemTop } from "@/lib/coletanea-parser";

/** Link da edição de origem do item (alvo de toque de 44px). */
function LinkEdicao({ item }: { item: ItemTop }) {
  const link = item.links[0];
  if (!link) return null;
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-auto inline-flex min-h-11 items-center pt-2 text-[15px] font-medium text-accent underline underline-offset-4"
    >
      {link.texto} ↗
    </a>
  );
}

/** Top 10 da semana: os 3 primeiros em destaque maior, os 7 seguintes numa grade compacta (1 coluna no celular, 2 a partir de sm). */
export function DestaquesSemana({ itens, semana }: { itens: ItemTop[]; semana: string }) {
  if (!itens.length) return null;
  const principais = itens.slice(0, 3);
  const demais = itens.slice(3);
  return (
    <section aria-labelledby="destaques" className="mt-10">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="destaques" className="font-serif text-2xl font-bold">
          Destaques da semana
        </h2>
        <Link
          href={`/resumos/${semana}`}
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg text-[15px] font-medium text-accent underline-offset-4 hover:underline"
        >
          Ler o resumo completo →
        </Link>
      </div>
      <ol aria-label="Top 10 da semana, itens 1 a 3" className="mt-3 grid gap-3 md:grid-cols-3 md:gap-4">
        {principais.map((item, i) => (
          <li key={i} className="flex flex-col rounded-2xl border border-line bg-card p-4 sm:p-5">
            <span className="text-xs font-bold tracking-wider text-accent">{i + 1}</span>
            <span className="mt-1 block font-serif text-xl font-bold leading-snug">{item.titulo}</span>
            {item.texto && <span className="mt-2 line-clamp-5 text-[15px] leading-snug text-muted">{item.texto}</span>}
            <LinkEdicao item={item} />
          </li>
        ))}
      </ol>
      {demais.length > 0 && (
        <ol
          start={4}
          aria-label="Top 10 da semana, itens 4 a 10"
          className="mt-3 grid gap-2 sm:grid-cols-2 md:gap-3"
        >
          {demais.map((item, i) => (
            <li key={i} className="flex gap-3 rounded-xl border border-line bg-card p-3">
              <span aria-hidden className="w-6 shrink-0 text-sm font-bold text-accent">
                {i + 4}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-serif text-[17px] font-bold leading-snug">{item.titulo}</span>
                {item.texto && <span className="mt-1 line-clamp-2 block text-sm leading-snug text-muted">{item.texto}</span>}
                <LinkEdicao item={item} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
