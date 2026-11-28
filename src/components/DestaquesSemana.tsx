import Link from "next/link";
import type { ItemTop } from "@/lib/coletanea-parser";

export function DestaquesSemana({ itens, semana }: { itens: ItemTop[]; semana: string }) {
  if (!itens.length) return null;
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
      <ol
        aria-label="Top 5 da semana"
        className="-mx-5 mt-2 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:mt-3 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-5"
      >
        {itens.map((item, i) => {
          const link = item.links[0];
          return (
            <li
              key={i}
              className="flex w-[78%] min-w-64 max-w-80 shrink-0 snap-start flex-col rounded-2xl md:w-auto md:min-w-0 md:max-w-none border border-line bg-card p-4"
            >
              <span className="text-xs font-bold tracking-wider text-accent">{i + 1}</span>
              <span className="mt-1 block font-serif text-lg font-bold leading-snug">{item.titulo}</span>
              {item.texto && <span className="mt-2 line-clamp-4 text-[15px] leading-snug text-muted">{item.texto}</span>}
              {link && (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex min-h-11 items-center pt-2 text-[15px] font-medium text-accent underline underline-offset-4"
                >
                  {link.texto} ↗
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
