"use client";

import { useEffect, useRef, useState } from "react";
import type { ItemIndice } from "@/lib/coletanea-parser";

/** Distância do topo (em px) a partir da qual um título conta como "a seção atual": cabeçalho fixo + folga. */
const LIMITE = 100;

/**
 * Índice da semana. No celular é um <details> compacto; a partir de lg vira uma barra lateral fixa
 * que destaca a seção em leitura.
 */
export function IndiceSemana({ itens }: { itens: ItemIndice[] }) {
  const [ativo, setAtivo] = useState<string | null>(itens[0]?.id ?? null);
  const detalhes = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    let quadro = 0;
    const atualizar = () => {
      quadro = 0;
      let atual = itens[0]?.id ?? null;
      for (const { id } of itens) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= LIMITE) atual = id;
      }
      const fim = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (fim && itens.length) atual = itens[itens.length - 1].id;
      setAtivo(atual);
    };
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    };
    agendar();
    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar);
    return () => {
      if (quadro) cancelAnimationFrame(quadro);
      window.removeEventListener("scroll", agendar);
      window.removeEventListener("resize", agendar);
    };
  }, [itens]);

  if (!itens.length) return null;

  const fechar = () => detalhes.current?.removeAttribute("open");

  return (
    <>
      <details ref={detalhes} className="group mb-6 rounded-2xl border border-line bg-card lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-medium [&::-webkit-details-marker]:hidden">
          Índice desta semana
          <span aria-hidden className="text-accent transition-transform group-open:rotate-90">
            ›
          </span>
        </summary>
        <nav aria-label="Índice desta semana (celular)" className="border-t border-line p-2">
          <ul>
            {itens.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={fechar}
                  className="flex min-h-11 items-center rounded-lg px-3 text-[15px] active:bg-badge"
                >
                  {item.rotulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </details>

      <nav
        aria-label="Índice desta semana"
        className="hidden lg:sticky lg:top-[4.5rem] lg:block lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto"
      >
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted">Nesta semana</p>
        <ul className="border-l border-line">
          {itens.map((item) => {
            const atual = item.id === ativo;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={atual ? "location" : undefined}
                  className={`-ml-px block border-l-2 py-1.5 pl-3 pr-2 text-[15px] leading-snug transition-colors ${
                    atual
                      ? "border-accent bg-badge font-semibold text-accent"
                      : "border-transparent text-muted hover:border-line hover:text-fg"
                  }`}
                >
                  {item.rotulo}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
