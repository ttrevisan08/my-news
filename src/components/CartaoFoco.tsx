import Link from "next/link";
import type { Topico } from "@/config/topicos";
import type { ResumoTopico } from "@/lib/semana";
import { estiloTopico } from "./estiloTopico";

/** Card grande de um foco do leitor (Tecnologia, Negócios): o link cobre o card inteiro. */
export function CartaoFoco({ topico, resumo }: { topico: Topico; resumo: ResumoTopico }) {
  const n = resumo.historias;
  return (
    <Link
      href={`/topicos/${topico.slug}`}
      style={estiloTopico(topico)}
      className="topico topico-link topico-borda group flex h-full min-h-44 flex-col gap-3 rounded-2xl border border-line bg-card p-5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent sm:p-6"
    >
      <span className="flex items-center gap-3">
        <span aria-hidden className="topico-fundo flex size-14 shrink-0 items-center justify-center rounded-2xl text-3xl leading-none">
          {topico.emoji}
        </span>
        <span className="block min-w-0 flex-1">
          <span className="block font-serif text-2xl font-bold leading-tight">{topico.titulo}</span>
          <span className="topico-cor block text-sm font-semibold">
            {n} {n === 1 ? "história" : "histórias"} na semana
          </span>
        </span>
      </span>
      <span className="block text-[15px] leading-snug text-muted">{topico.descricao}</span>
      {resumo.destaques.length > 0 && (
        <span className="block space-y-2 text-[16px] leading-snug">
          {resumo.destaques.map((d, i) => (
            <span key={i} className="line-clamp-3 block border-l-2 border-line pl-3">
              {d}
            </span>
          ))}
        </span>
      )}
      <span className="topico-cor mt-auto inline-flex min-h-11 items-center gap-1 pt-1 text-[15px] font-semibold">
        Ver tudo de {topico.titulo}
        <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}
