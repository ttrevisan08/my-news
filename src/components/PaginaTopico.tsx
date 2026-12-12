import Link from "next/link";
import { notFound } from "next/navigation";
import { listarColetaneas, listarSemanasDoTopico, obterSemana, obterTopicoDaSemana } from "@/lib/conteudo";
import { diaCurto, periodoSemana } from "@/lib/formatar";
import { diasSemDestaque, ehNight, idDia, rotuloFonte } from "@/lib/semana";
import type { ItemIndice } from "@/lib/coletanea-parser";
import { topicoPorSlug } from "@/lib/topicos";
import { estiloTopico } from "./estiloTopico";
import { HistoriasTopico } from "./HistoriasTopico";
import { Indice } from "./Indice";

/** Visão de um tópico em uma semana. `semana` null = coletânea mais recente. */
export async function PaginaTopico({ slug, semana }: { slug: string; semana: string | null }) {
  const topico = topicoPorSlug(slug);
  if (!topico) notFound();

  const todas = await listarColetaneas();
  const ultima = todas[0]?.semana ?? null;
  const alvo = semana ?? ultima;
  if (semana && !todas.some((c) => c.semana === semana)) notFound();

  const voltar = (
    <Link href="/" className="mb-4 inline-flex min-h-11 items-center rounded-lg text-[15px] text-muted hover:text-fg">
      ← Início
    </Link>
  );

  const dados = alvo ? await obterTopicoDaSemana(slug, alvo) : null;
  if (!alvo || !dados) {
    return (
      <>
        {voltar}
        <h1 className="font-serif text-3xl font-bold">
          <span aria-hidden>{topico.emoji}</span> {topico.titulo}
        </h1>
        <p className="mt-4 text-muted">Ainda não há notícias coletadas para este tópico.</p>
      </>
    );
  }

  const { topico: resumo, naColetanea } = dados;
  const hrefDe = (s: string) => (s === ultima ? `/topicos/${slug}` : `/topicos/${slug}/${s}`);
  const hrefTopico = (s: string, outro: string) => (s === ultima ? `/topicos/${outro}` : `/topicos/${outro}/${s}`);

  const [visao, semanas] = await Promise.all([obterSemana(alvo), listarSemanasDoTopico(slug)]);
  const visiveis = visao?.topicos ?? [];
  const i = visiveis.findIndex((t) => t.slug === slug);
  const vizinho = (j: number) => {
    const t = j >= 0 && j < visiveis.length ? topicoPorSlug(visiveis[j].slug) : undefined;
    return t && i >= 0 ? t : null;
  };
  const anterior = vizinho(i - 1);
  const proximo = vizinho(i + 1);
  const outrasSemanas = semanas.filter((s) => s.semana !== alvo);
  const indice: ItemIndice[] = [
    ...(resumo.panorama ? [{ id: "panorama", rotulo: "Panorama" }] : []),
    ...(resumo.itens.length ? [{ id: "destaques-topico", rotulo: "Destaques" }] : []),
    ...diasSemDestaque(resumo).map((d) => {
      const t = diaCurto(d.data);
      return { id: `dia-${idDia(d)}`, rotulo: t.charAt(0).toUpperCase() + t.slice(1) + (ehNight(d) ? " · Night" : rotuloFonte(d) ? ` · ${rotuloFonte(d)}` : "") };
    }),
  ];
  const vazio = resumo.historias === 0 && !resumo.panorama;

  return (
    <div style={estiloTopico(topico)} className="topico">
      {voltar}
      <header className="topico-borda rounded-r-2xl pl-4">
        <p className="topico-cor text-sm font-semibold uppercase tracking-wider">Semana de {periodoSemana(alvo)}</p>
        <h1 className="mt-1 font-serif text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
          <span aria-hidden className="topico-fundo mr-2 inline-flex size-11 items-center justify-center rounded-xl align-middle text-2xl">
            {topico.emoji}
          </span>
          {topico.titulo}
        </h1>
        <p className="mt-2 max-w-3xl text-lg leading-snug text-muted">{topico.descricao}</p>
        {alvo !== ultima && (
          <p className="mt-2 text-sm text-muted">
            Você está vendo uma semana anterior.{" "}
            <Link href={`/topicos/${slug}`} className="text-accent underline underline-offset-2">
              Ir para a mais recente
            </Link>
          </p>
        )}
      </header>

      {vazio && <p className="mt-8 text-muted">Nenhuma notícia deste tema nesta semana.</p>}

      <div className={`pb-20 lg:pb-0 ${indice.length >= 3 ? "lg:mt-2 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12" : ""}`}>
        {indice.length >= 3 && <Indice itens={indice} titulo="Neste tópico" rotuloAria={`Índice de ${topico.titulo}`} />}
        <div className="min-w-0 max-w-3xl">
          <HistoriasTopico resumo={resumo} titulos />

          {!vazio && (
            <p className="mt-10">
              <Link
                href={naColetanea ? `/resumos/${alvo}#${slug}` : `/resumos/${alvo}`}
                className="inline-flex min-h-12 items-center rounded-full border border-line bg-card px-5 font-medium text-accent transition-colors hover:border-accent"
              >
                Ver no resumo da semana →
              </Link>
            </p>
          )}
        </div>
      </div>

      {(anterior || proximo) && (
        <nav aria-label="Outros tópicos" className="mt-12 grid max-w-3xl grid-cols-2 gap-3 border-t border-line pt-6">
          {anterior ? (
            <Link href={hrefTopico(alvo, anterior.slug)} className="flex min-h-14 flex-col justify-center rounded-xl border border-line bg-card px-4 py-2 transition-colors hover:border-accent">
              <span className="text-xs text-muted">← Anterior</span>
              <span className="text-[15px] font-medium leading-snug">{anterior.emoji} {anterior.titulo}</span>
            </Link>
          ) : (
            <span />
          )}
          {proximo ? (
            <Link href={hrefTopico(alvo, proximo.slug)} className="flex min-h-14 flex-col justify-center rounded-xl border border-line bg-card px-4 py-2 text-right transition-colors hover:border-accent">
              <span className="text-xs text-muted">Próximo →</span>
              <span className="text-[15px] font-medium leading-snug">{proximo.emoji} {proximo.titulo}</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      {outrasSemanas.length > 0 && (
        <section aria-labelledby="semanas-anteriores" className="mt-12 max-w-3xl">
          <h2 id="semanas-anteriores" className="mb-1 text-sm font-semibold uppercase tracking-wider text-muted">
            Semanas anteriores
          </h2>
          <ul className="divide-y divide-line">
            {outrasSemanas.map((s) => (
              <li key={s.semana}>
                <Link href={hrefDe(s.semana)} className="block min-h-11 py-3 active:opacity-70">
                  <span className="block text-sm text-muted">Semana de {periodoSemana(s.semana)}</span>
                  <span className="block font-serif text-lg font-semibold leading-snug">{s.titulo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
