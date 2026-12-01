import Link from "next/link";
import type { Topico } from "@/config/topicos";
import type { ResumoTopico } from "@/lib/semana";
import { estiloTopico } from "./estiloTopico";

export function CartaoTopico({ topico, resumo }: { topico: Topico; resumo: ResumoTopico }) {
  const n = resumo.historias;
  return (
    <Link
      href={`/topicos/${topico.slug}`}
      style={estiloTopico(topico)}
      className="topico topico-link topico-borda group flex min-h-28 items-start gap-3 rounded-2xl border border-line bg-card p-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span
        aria-hidden
        className="topico-fundo flex size-11 shrink-0 items-center justify-center rounded-xl text-2xl leading-none"
      >
        {topico.emoji}
      </span>
      <span className="block min-w-0 flex-1">
        <span className="block font-serif text-lg font-bold leading-snug">{topico.titulo}</span>
        <span className="topico-cor block text-sm font-semibold">
          {n} {n === 1 ? "história" : "histórias"}
        </span>
        {resumo.destaques.length > 0 && (
          <span className="mt-2 block space-y-1 text-[15px] leading-snug text-muted">
            {resumo.destaques.slice(0, 2).map((d, i) => (
              <span key={i} className="line-clamp-2">
                {d}
              </span>
            ))}
          </span>
        )}
      </span>
      <span aria-hidden className="topico-cor self-center text-xl transition-transform group-hover:translate-x-0.5">
        ›
      </span>
    </Link>
  );
}
