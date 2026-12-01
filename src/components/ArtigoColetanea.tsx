import Link from "next/link";
import type { ResumoSemanaCompleto } from "@/lib/conteudo";
import { periodoSemana } from "@/lib/formatar";
import { tipoDaImagem } from "@/lib/imagem";
import { slugificar, topicoPorSlug } from "@/lib/topicos";
import { estiloTopico } from "./estiloTopico";
import { HistoriasTopico } from "./HistoriasTopico";
import { ImagemZoom } from "./ImagemZoom";

/** Resumo da semana: coletânea (Top 5, panorama por tema, demais seções) + histórias do índice com imagem e explicação. */
export function ArtigoColetanea({ r }: { r: ResumoSemanaCompleto }) {
  const c = r.coletanea;
  return (
    <article>
      <p className="text-sm font-medium uppercase tracking-wider text-accent">Semana de {periodoSemana(c.semana)}</p>
      <h1 className="mt-2 font-serif text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{c.titulo}</h1>
      {c.resumo && <p className="mt-3 text-lg leading-snug text-muted">{c.resumo}</p>}
      <p className="mt-3 text-sm text-muted">
        {c.edicoes} {c.edicoes === 1 ? "edição lida" : "edições lidas"}
        {c.fontes.length > 0 && <> · {c.fontes.join(", ")}</>}
      </p>

      {r.top5.length > 0 && (
        <section className="mt-10">
          <h2 id={slugificar(r.tituloTop)} className="titulo-secao">
            {r.tituloTop}
          </h2>
          <ol className="mt-4 space-y-4">
            {r.top5.map((item, i) => {
              const imagens = item.historia?.imagens ?? [];
              const [capa, ...extras] = imagens;
              const capaFigura = capa ? tipoDaImagem(capa, 0) === "grafico" : false;
              const nome = item.historia?.manchete ?? item.titulo;
              return (
                <li key={i} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                  <span aria-hidden className="mt-0.5 w-4 shrink-0 text-sm font-bold text-accent">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 sm:flex sm:flex-row-reverse sm:gap-5">
                    {capa && (
                      <div className={`mb-3 sm:mb-0 sm:shrink-0 ${capaFigura ? "sm:w-60" : "sm:w-44"}`}>
                        <ImagemZoom
                          url={capa.url}
                          credito={capa.credito}
                          figura={capaFigura}
                          rotulo="Gráfico"
                          alt={`${capaFigura ? "Gráfico ou figura" : "Imagem"} da notícia: ${nome}`}
                          sizes={capaFigura ? "(min-width: 40rem) 15rem, 100vw" : "(min-width: 40rem) 11rem, 100vw"}
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="prose text-[16px] leading-relaxed [&_p]:m-0" dangerouslySetInnerHTML={{ __html: item.html }} />
                      {extras.length > 0 && (
                        <ul aria-label={`Gráficos e imagens: ${nome}`} className="mt-3 grid max-w-md grid-cols-2 gap-3">
                          {extras.map((img) => (
                            <li key={img.url}>
                              <ImagemZoom
                                url={img.url}
                                credito={img.credito}
                                figura
                                rotulo="Gráfico"
                                alt={`Gráfico ou figura adicional: ${nome}`}
                                sizes="(min-width: 40rem) 14rem, 45vw"
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {r.topicos.length > 0 && (
        <section className="mt-12">
          <h2 id={slugificar(r.tituloPorTema)} className="titulo-secao">
            {r.tituloPorTema}
          </h2>
          {r.topicos.map((t) => {
            const meta = topicoPorSlug(t.slug);
            if (!meta) return null;
            return (
              <div key={t.slug} style={estiloTopico(meta)} className="topico mt-10">
                <h3 id={t.slug} className="titulo-tema topico-cor">
                  <span aria-hidden>{meta.emoji}</span> {meta.titulo}
                </h3>
                <HistoriasTopico resumo={t} titulos={false} />
                <p className="mt-5">
                  <Link href={`/topicos/${t.slug}`} className="topico-cor inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">
                    Só {meta.titulo} →
                  </Link>
                </p>
              </div>
            );
          })}
        </section>
      )}

      {r.secoes.map((s) => (
        <section key={s.id} className="mt-12">
          <h2 id={s.id || undefined} className="titulo-secao">
            {s.titulo}
          </h2>
          <div className="prose mt-3" dangerouslySetInnerHTML={{ __html: s.html }} />
        </section>
      ))}
    </article>
  );
}
