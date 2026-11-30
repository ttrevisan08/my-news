"use client";

import { useId, useState } from "react";

/** Mostra/esconde o restante de uma história. O conteúdo vem do servidor (children) e só é ocultado aqui. */
export function LerMais({ children }: { children: React.ReactNode }) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <div id={id} hidden={!aberto} className="space-y-3">
        {children}
      </div>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto((v) => !v)}
        className="-ml-2 mt-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[15px] font-medium text-accent underline-offset-4 hover:underline"
      >
        {aberto ? "Mostrar menos" : "Ler mais"}
        <span aria-hidden className={`transition-transform ${aberto ? "rotate-90" : ""}`}>
          ›
        </span>
      </button>
    </>
  );
}
