"use client";

import { useState } from "react";
import { nomeCategoria } from "@/lib/formatar";

export type Dia = {
  data: string;
  rotulo: string;
  link: string;
  titulo: string;
  manchetes: { categoria: string; manchete: string }[];
};

export function LinhaDoTempo({ dias, categorias }: { dias: Dia[]; categorias: string[] }) {
  const [filtro, setFiltro] = useState<string | null>(null);

  const visiveis = dias
    .map((d) => ({ ...d, manchetes: d.manchetes.filter((m) => !filtro || m.categoria === filtro) }))
    .filter((d) => d.manchetes.length);

  const chip = (ativo: boolean) =>
    `inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-[15px] transition-colors ${
      ativo ? "border-accent bg-accent text-white" : "border-line bg-card text-fg"
    }`;

  return (
    <>
      <div role="group" aria-label="Filtrar por categoria" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-3">
        <button type="button" aria-pressed={!filtro} onClick={() => setFiltro(null)} className={chip(!filtro)}>
          Todas
        </button>
        {categorias.map((c) => (
          <button key={c} type="button" aria-pressed={filtro === c} onClick={() => setFiltro(filtro === c ? null : c)} className={chip(filtro === c)}>
            {nomeCategoria(c)}
          </button>
        ))}
      </div>

      {visiveis.length === 0 && <p className="mt-8 text-muted">Nenhuma manchete nesta categoria.</p>}

      {visiveis.map((d) => (
        <section key={d.data} className="mt-8" aria-labelledby={`dia-${d.data}`}>
          <h2 id={`dia-${d.data}`} className="font-serif text-xl font-bold first-letter:uppercase">
            {d.rotulo}
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {d.manchetes.map((m, i) => (
              <li key={i}>
                <a href={d.link} target="_blank" rel="noopener noreferrer" className="block py-3 active:opacity-70" aria-label={`${m.manchete} — ${d.titulo}`}>
                  <span className="inline-block rounded-md bg-badge px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-accent">
                    {nomeCategoria(m.categoria)}
                  </span>
                  <span className="mt-1 block text-[17px] leading-snug">{m.manchete}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
