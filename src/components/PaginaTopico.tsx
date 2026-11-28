import Link from "next/link";
import { notFound } from "next/navigation";
import { listarColetaneas, listarSemanasDoTopico, obterSemana, obterTopicoDaSemana } from "@/lib/conteudo";
import { dataCurta, diaCurto, periodoSemana } from "@/lib/formatar";
import { topicoPorSlug } from "@/lib/topicos";
import { estiloTopico } from "./estiloTopico";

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
  const temManchetes = resumo.dias.length > 0;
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

      <div className={temManchetes ? "lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_24rem]" : "max-w-3xl"}>
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
      {resumo.panorama && (
        <section aria-labelledby="panorama" className="mt-8">
          <h2 id="panorama" className="font-serif text-2xl font-bold">
            Panorama
          </h2>
          <div className="prose mt-2" dangerouslySetInnerHTML={{ __html: resumo.panorama }} />
        </section>
      )}

      {resumo.itens.length > 0 && (
        <section aria-labelledby="destaques-topico" className="mt-8">
          <h2 id="destaques-topico" className="font-serif text-2xl font-bold">
            Destaques
          </h2>
          <ul className="mt-3 space-y-3">
            {resumo.itens.map((item, k) => (
              <li key={k} className="prose rounded-2xl border border-line bg-card p-4 text-[16px] leading-relaxed" dangerouslySetInnerHTML={{ __html: item.html }} />
            ))}
          </ul>
        </section>
      )}

      </div>

      {resumo.dias.length > 0 && (
        <section aria-labelledby="manchetes" className="mt-10 min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-8 lg:rounded-2xl lg:border lg:border-line lg:bg-card lg:p-5">
          <h2 id="manchetes" className="font-serif text-2xl font-bold">
            Manchetes da semana
          </h2>
          {resumo.dias.map((d) => (
            <div key={d.data} className="mt-5">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted first-letter:uppercase">{diaCurto(d.data)}</h3>
              <ul className="mt-1 divide-y divide-line">
                {d.manchetes.map((m, k) => (
                  <li key={k}>
                    <a
                      href={d.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block min-h-11 py-3 active:opacity-70"
                      aria-label={`${m.manchete} — edição de ${dataCurta(d.data)}`}
                    >
                      <span className="block text-[17px] leading-snug">{m.manchete}</span>
                      <span className="topico-cor mt-0.5 block text-sm font-medium">edição de {dataCurta(d.data)} ↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {!vazio && (
        <p className="mt-8 lg:col-start-1 lg:row-start-2">
          <Link
            href={naColetanea ? `/resumos/${alvo}#${slug}` : `/resumos/${alvo}`}
            className="inline-flex min-h-12 items-center rounded-full border border-line bg-card px-5 font-medium text-accent transition-colors hover:border-accent"
          >
            Ver no resumo da semana →
          </Link>
        </p>
      )}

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
