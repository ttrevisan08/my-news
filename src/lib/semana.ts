import type { ColetaneaEstruturada, ItemTopico } from "./coletanea-parser";
import { somarDias } from "./formatar";
import { classificarCategoria, TODOS_TOPICOS } from "./topicos";
import type { Edicao, Manchete } from "./conteudo";
import { casarItens, type Historia } from "./casar";

export type ManchetesDia = {
  data: string;
  /** Link da edição do dia. */
  link: string;
  titulo: string;
  manchetes: Manchete[];
};

export type ResumoTopico = {
  slug: string;
  /** Manchetes do índice mapeadas ao tópico; sem índice, o número de itens da coletânea. */
  historias: number;
  panorama: string | null;
  itens: ItemTopico[];
  /** Para cada item da coletânea, a história do índice correspondente (ou null). Mesma ordem de `itens`. */
  casados: (Historia | null)[];
  /** Manchetes do índice por dia, do mais recente para o mais antigo. */
  dias: ManchetesDia[];
  /** Até 2 títulos para o card: itens da coletânea primeiro, depois manchetes do índice. */
  destaques: string[];
};

/** Edições de uma semana (domingo a sábado). */
export function edicoesDaSemana(edicoes: Edicao[], domingo: string): Edicao[] {
  const fim = somarDias(domingo, 6);
  return edicoes.filter((e) => e.data >= domingo && e.data <= fim);
}

/** Categorias presentes nas edições que não estão mapeadas nem ignoradas (caem em "Outros assuntos"). */
export function categoriasNaoMapeadas(edicoes: Edicao[]): string[] {
  const set = new Set<string>();
  for (const e of edicoes) {
    for (const m of e.manchetes) {
      if (classificarCategoria(m.categoria).tipo === "fallback") set.add(m.categoria);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Resumo de todos os tópicos (inclusive os sem conteúdo) na ordem do config. */
export function montarTopicos(
  estrutura: ColetaneaEstruturada | null,
  edicoesSemana: Edicao[],
): ResumoTopico[] {
  const dias = [...edicoesSemana].sort((a, b) => b.data.localeCompare(a.data));
  const universo: Historia[] = dias.flatMap((e) => e.manchetes.map((m) => ({ ...m, data: e.data, link: e.link })));
  return TODOS_TOPICOS.map((topico) => {
    const secao = estrutura?.topicos[topico.slug];
    const porDia: ManchetesDia[] = [];
    for (const e of dias) {
      const manchetes = e.manchetes.filter((m) => {
        const c = classificarCategoria(m.categoria);
        return c.tipo !== "ignorada" && c.topico.slug === topico.slug;
      });
      if (manchetes.length) porDia.push({ data: e.data, link: e.link, titulo: e.titulo, manchetes });
    }
    const total = porDia.reduce((n, d) => n + d.manchetes.length, 0);
    const itens = secao?.itens ?? [];
    const pool = porDia.flatMap((d) => d.manchetes.map((m) => ({ ...m, data: d.data, link: d.link })));
    const casados = casarItens(itens, pool, universo);
    const titulosIndice = [...porDia].reverse().flatMap((d) => d.manchetes.map((m) => m.manchete));
    const destaques = (itens.length ? itens.map((i) => i.titulo) : titulosIndice).slice(0, 2);
    return {
      slug: topico.slug,
      historias: total || itens.length,
      panorama: secao?.panorama ?? null,
      itens,
      casados,
      dias: porDia,
      destaques,
    };
  });
}

export const temConteudo = (t: ResumoTopico) => t.historias > 0 || t.panorama !== null;

/** Todas as histórias das edições da semana (dia e link incluídos), para casar com o Top 5. */
export function historiasDaSemana(edicoes: Edicao[]): Historia[] {
  return edicoes.flatMap((e) => e.manchetes.map((m) => ({ ...m, data: e.data, link: e.link })));
}

const chave = (data: string, manchete: string) => `${data}|${manchete}`;

/**
 * Histórias do tópico que ainda não aparecem em "Destaques" (por dia, mais recente primeiro).
 * Um destaque da coletânea casado com uma história vira o próprio cartão, então a história não se repete.
 */
export function diasSemDestaque(t: ResumoTopico): ManchetesDia[] {
  const usadas = new Set(t.casados.flatMap((h) => (h ? [chave(h.data, h.manchete)] : [])));
  return t.dias
    .map((d) => ({ ...d, manchetes: d.manchetes.filter((m) => !usadas.has(chave(d.data, m.manchete))) }))
    .filter((d) => d.manchetes.length > 0);
}
