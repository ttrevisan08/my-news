"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ItemIndice } from "@/lib/coletanea-parser";

/** Distância do topo (em px) a partir da qual um título conta como "a seção atual": cabeçalho fixo + folga. */
const LIMITE = 100;

/** Id da seção em leitura: o último título que já passou do limite do topo. */
function useSecaoAtiva(itens: ItemIndice[]): string | null {
  const [ativo, setAtivo] = useState<string | null>(itens[0]?.id ?? null);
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
  return ativo;
}

/**
 * Índice de uma página longa, sempre ao alcance:
 * - a partir de lg, uma barra lateral que acompanha a leitura (sticky) e destaca a seção atual;
 * - no celular, um botão flutuante "Índice" que abre uma folha (bottom sheet) com as seções.
 *
 * A raiz é UM único elemento: ele é a célula do grid e estica até a altura do artigo, o que dá
 * espaço para o `sticky` do <nav> interno se mover enquanto o artigo rola.
 */
export function Indice({ itens, titulo = "Nesta página", rotuloAria = "Índice" }: { itens: ItemIndice[]; titulo?: string; rotuloAria?: string }) {
  const ativo = useSecaoAtiva(itens);
  const idDialogo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const [aberto, setAberto] = useState(false);

  const abrir = useCallback(() => {
    const d = dialogo.current;
    if (!d || d.open) return;
    d.showModal();
    setAberto(true);
    document.documentElement.style.overflow = "hidden";
    // deixa a seção atual visível na lista
    requestAnimationFrame(() => d.querySelector('[aria-current="location"]')?.scrollIntoView({ block: "center" }));
  }, []);

  const fechar = useCallback(() => dialogo.current?.close(), []);

  // Esc, backdrop e dialog.close() passam por aqui: destrava a página e devolve o foco ao botão.
  const aoFechar = useCallback(() => {
    setAberto(false);
    document.documentElement.style.overflow = "";
    botao.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  const ir = (id: string) => {
    fechar();
    const el = document.getElementById(id);
    if (!el) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // espera o desbloqueio do scroll da página antes de rolar
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", `#${id}`);
    });
  };

  if (!itens.length) return null;

  return (
    <div>
      <nav aria-label={`${rotuloAria} (barra lateral)`} className="hidden lg:sticky lg:top-[4.5rem] lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</p>
        <ul className="border-l border-line">
          {itens.map((item) => {
            const atual = item.id === ativo;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={atual ? "location" : undefined}
                  className={`-ml-px block border-l-2 py-1.5 pl-3 pr-2 text-[15px] leading-snug transition-colors ${
                    atual ? "border-accent bg-badge font-semibold text-accent" : "border-transparent text-muted hover:border-line hover:text-fg"
                  }`}
                >
                  {item.rotulo}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <button
        ref={botao}
        type="button"
        onClick={abrir}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-controls={idDialogo}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-10 inline-flex min-h-12 min-w-12 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-white shadow-lg shadow-black/25 active:scale-95 lg:hidden"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
        Índice
      </button>

      <dialog
        ref={dialogo}
        id={idDialogo}
        aria-label={rotuloAria}
        onClose={aoFechar}
        onClick={(e) => {
          if (e.target === e.currentTarget) fechar(); // clique no backdrop
        }}
        className="m-0 mt-auto h-auto max-h-[80dvh] w-full max-w-none overflow-hidden rounded-t-3xl border-0 border-t border-line bg-card p-0 text-fg backdrop:bg-black/50 lg:hidden"
      >
        <div className="flex max-h-[80dvh] flex-col pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5">
            <h2 className="py-3 font-serif text-lg font-bold">{titulo}</h2>
            <button type="button" onClick={fechar} className="-mr-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 text-[15px] font-medium text-accent">
              Fechar
            </button>
          </div>
          <nav aria-label={rotuloAria} className="overflow-y-auto overscroll-contain p-2">
            <ul>
              {itens.map((item) => {
                const atual = item.id === ativo;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={atual ? "location" : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        ir(item.id);
                      }}
                      className={`flex min-h-12 items-center rounded-xl px-3 text-[16px] active:bg-badge ${atual ? "bg-badge font-semibold text-accent" : ""}`}
                    >
                      {item.rotulo}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </dialog>
    </div>
  );
}
