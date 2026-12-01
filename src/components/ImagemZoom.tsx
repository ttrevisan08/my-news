"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";

/**
 * Imagem de uma história com ampliação ao toque/clique.
 * - Foto: miniatura recortada (object-cover), compacta.
 * - Figura (gráfico, infográfico, dados): NUNCA cortada (object-contain, fundo claro para eixos e legendas legíveis).
 * A ampliação usa <dialog> nativo (Esc fecha, foco preso e devolvido) e também fecha ao tocar fora da imagem.
 */
export function ImagemZoom({
  url,
  alt,
  credito,
  figura,
  prioridade = false,
  sizes,
  rotulo,
}: {
  url: string;
  alt: string;
  credito?: string;
  figura: boolean;
  prioridade?: boolean;
  sizes: string;
  /** Texto curto no canto da imagem ("Gráfico"), só para figuras. */
  rotulo?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const legendaId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [aberto]);

  return (
    <figure>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label={`Ampliar imagem: ${alt}`}
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-line outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className={`relative block ${figura ? "aspect-[4/3] bg-white" : "aspect-video bg-badge"}`}>
          <Image
            src={url}
            alt={alt}
            fill
            unoptimized
            loading={prioridade ? "eager" : "lazy"}
            decoding="async"
            sizes={sizes}
            className={figura ? "object-contain" : "object-cover"}
          />
        </span>
        <span
          aria-hidden
          className="absolute right-2 bottom-2 inline-flex min-h-7 items-center gap-1 rounded-full bg-black/70 px-2.5 text-xs font-medium text-white"
        >
          {figura && rotulo ? `${rotulo} · ` : ""}ampliar ⤢
        </span>
      </button>
      {credito && <figcaption className="mt-1 text-xs leading-snug text-muted">{credito}</figcaption>}

      <dialog
        ref={ref}
        aria-label={alt}
        aria-describedby={credito ? legendaId : undefined}
        onClose={() => setAberto(false)}
        onClick={(e) => {
          // toque fora da imagem, da legenda e do botão = fechar
          if (!(e.target as HTMLElement).closest("[data-no-fechar]")) ref.current?.close();
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/90"
      >
        {aberto && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-3 sm:p-8">
            <button
              type="button"
              data-no-fechar
              autoFocus
              onClick={() => ref.current?.close()}
              className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full bg-white text-xl font-bold text-black shadow-lg outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
              aria-label="Fechar imagem"
            >
              <span aria-hidden>✕</span>
            </button>
            <Image
              data-no-fechar
              src={url}
              alt={alt}
              width={1600}
              height={1200}
              unoptimized
              style={{ width: "auto", height: "auto" }}
              className={`max-h-[82dvh] max-w-full rounded-lg object-contain ${figura ? "bg-white" : ""}`}
            />
            {credito && (
              <p id={legendaId} data-no-fechar className="max-w-3xl rounded-lg bg-black/60 px-3 py-1.5 text-center text-sm text-white">
                {credito}
              </p>
            )}
          </div>
        )}
      </dialog>
    </figure>
  );
}
