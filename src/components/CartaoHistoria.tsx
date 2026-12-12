import type { Historia } from "@/lib/casar";
import { dataCurta } from "@/lib/formatar";
import { tipoDaImagem } from "@/lib/imagem";
import { FONTES_EN, ehFonteEn } from "@/lib/semana";
import { dividirTexto } from "@/lib/texto-historia";
import { ImagemZoom } from "./ImagemZoom";
import { LerMais } from "./LerMais";

/**
 * Uma história do The News (ou de fonte em inglês: Al Jazeera, TechCrunch, Quanta, com link para a matéria e texto sem tradução): imagem(ns), manchete, explicação curta e "Ler mais".
 * É um resumo pessoal/arquivo: o link para a edição original sempre aparece.
 *
 * Imagens: a principal fica ao lado do texto (foto compacta; gráfico sem corte e maior); as demais
 * (em geral gráficos) aparecem sempre abaixo da explicação, nunca escondidas em "Ler mais".
 */
export function CartaoHistoria({
  historia,
  nivel = 3,
  lead,
}: {
  historia: Historia;
  nivel?: 3 | 4 | 5;
  /** Frase da coletânea (nossas palavras) que antecede a explicação, quando a história foi casada com um destaque. */
  lead?: string;
}) {
  const imagens = historia.imagens ?? [];
  const [capa, ...outras] = imagens;
  const capaFigura = capa ? tipoDaImagem(capa, 0) === "grafico" : false;
  const { resumo, resto } = dividirTexto(historia.texto ?? "");
  const Titulo = `h${nivel}` as const;
  // Fontes em inglês (Al Jazeera, TechCrunch, Quanta): manchete e texto ficam no original, sem tradução.
  const en = ehFonteEn(historia);
  const rotuloLink =
    en && historia.fonte
      ? `Read on ${FONTES_EN[historia.fonte]}`
      : historia.fonte === "the-news-night"
        ? `Leia no The News At Night de ${dataCurta(historia.data)}`
        : `Leia na edição de ${dataCurta(historia.data)}`;

  return (
    <article
      className={`rounded-2xl border border-line bg-card p-4 ${
        capa ? (capaFigura ? "sm:grid sm:grid-cols-[18rem_minmax(0,1fr)] sm:gap-5" : "sm:grid sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-5") : ""
      }`}
    >
      {capa && (
        <div className="mb-3 sm:mb-0">
          <ImagemZoom
            url={capa.url}
            credito={capa.credito}
            figura={capaFigura}
            rotulo="Gráfico"
            alt={`${capaFigura ? "Gráfico ou figura" : "Imagem"} da notícia: ${historia.manchete}`}
            sizes={capaFigura ? "(min-width: 40rem) 18rem, 100vw" : "(min-width: 40rem) 14rem, 100vw"}
          />
        </div>
      )}
      <div className="min-w-0">
        {en && historia.fonte && (
          <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <span className="rounded border border-line px-1.5 py-0.5" title="Texto no idioma original (inglês)">
              EN
            </span>
            {FONTES_EN[historia.fonte]}
          </p>
        )}
        <Titulo lang={en ? "en" : undefined} className="font-serif text-xl font-bold leading-snug">
          {historia.manchete}
        </Titulo>
        {lead && (
          <p className="mt-2 text-[15px] leading-snug text-muted">
            <span className="font-semibold text-fg">Em resumo:</span> {lead}
          </p>
        )}
        {resumo && (
          <p lang={en ? "en" : undefined} className="mt-2 text-[16px] leading-relaxed">
            {resumo}
          </p>
        )}
        {outras.length > 0 && (
          <ul
            aria-label={`Gráficos e imagens: ${historia.manchete}`}
            className={`mt-3 grid gap-3 ${outras.length > 1 ? "sm:grid-cols-2" : "max-w-md"}`}
          >
            {outras.map((img, i) => {
              const figura = tipoDaImagem(img, i + 1) === "grafico";
              return (
                <li key={img.url}>
                  <ImagemZoom
                    url={img.url}
                    credito={img.credito}
                    figura={figura}
                    rotulo="Gráfico"
                    alt={`${figura ? "Gráfico ou figura" : "Imagem"} adicional: ${historia.manchete}`}
                    sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 45vw, 100vw"
                  />
                </li>
              );
            })}
          </ul>
        )}
        {resto.length > 0 && (
          <LerMais>
            {resto.map((p, i) => (
              <p key={i} lang={en ? "en" : undefined} className="text-[16px] leading-relaxed">
                {p}
              </p>
            ))}
          </LerMais>
        )}
        <a
          href={historia.link}
          target="_blank"
          rel="noopener noreferrer"
          className="topico-cor mt-1 inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4"
        >
          {rotuloLink} ↗
        </a>
      </div>
    </article>
  );
}
