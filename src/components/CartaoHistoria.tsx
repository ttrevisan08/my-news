import Image from "next/image";
import type { Historia } from "@/lib/casar";
import { dataCurta } from "@/lib/formatar";
import { dividirTexto } from "@/lib/texto-historia";
import type { ImagemHistoria } from "@/lib/conteudo";
import { LerMais } from "./LerMais";

function Figura({ img, alt, prioridade = false }: { img: ImagemHistoria; alt: string; prioridade?: boolean }) {
  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-badge">
        <Image
          src={img.url}
          alt={alt}
          fill
          unoptimized
          loading={prioridade ? "eager" : "lazy"}
          decoding="async"
          sizes="(min-width: 40rem) 14rem, 100vw"
          className="object-cover"
        />
      </div>
      {img.credito && <figcaption className="mt-1 text-xs leading-snug text-muted">{img.credito}</figcaption>}
    </figure>
  );
}

/**
 * Uma história do The News: miniatura, manchete, explicação curta e "Ler mais".
 * É um resumo pessoal/arquivo: o link para a edição original sempre aparece.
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
  const { resumo, resto } = dividirTexto(historia.texto ?? "");
  const Titulo = `h${nivel}` as const;
  const altCapa = `Imagem da notícia: ${historia.manchete}`;

  return (
    <article className={`rounded-2xl border border-line bg-card p-4 ${capa ? "sm:grid sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-5" : ""}`}>
      {capa && (
        <div className="mb-3 sm:mb-0">
          <Figura img={capa} alt={altCapa} />
        </div>
      )}
      <div className="min-w-0">
        <Titulo className="font-serif text-xl font-bold leading-snug">{historia.manchete}</Titulo>
        {lead && (
          <p className="mt-2 text-[15px] leading-snug text-muted">
            <span className="font-semibold text-fg">Em resumo:</span> {lead}
          </p>
        )}
        {resumo && <p className="mt-2 text-[16px] leading-relaxed">{resumo}</p>}
        {(resto.length > 0 || outras.length > 0) && (
          <LerMais>
            {resto.map((p, i) => (
              <p key={i} className="text-[16px] leading-relaxed">
                {p}
              </p>
            ))}
            {outras.map((img) => (
              <Figura key={img.url} img={img} alt={`Imagem adicional: ${historia.manchete}`} />
            ))}
          </LerMais>
        )}
        <a
          href={historia.link}
          target="_blank"
          rel="noopener noreferrer"
          className="topico-cor mt-1 inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4"
        >
          Leia na edição de {dataCurta(historia.data)} ↗
        </a>
      </div>
    </article>
  );
}
