import type { ColetaneaEstruturada, ItemTopico } from "./coletanea-parser";
import { somarDias } from "./formatar";
import { CATEGORIAS_SEM_TOPICO_ESPERADO, type Topico } from "../config/topicos";
import { classificarCategoria, normalizar, TODOS_TOPICOS } from "./topicos";
import type { Edicao, Manchete } from "./conteudo";
import { casarItens, type Historia } from "./casar";
import { agruparPorTema, mesmoTema, temaDe } from "./temas";
import { ehRuidoGeo, pontuar } from "./relevancia-geo";

export type ManchetesDia = {
  data: string;
  /** "the-news" (manhã), "the-news-night", "al-jazeera", "techcrunch" ou "quanta". Edições no mesmo dia aparecem como blocos separados. */
  fonte: string;
  /** Link da edição do dia. */
  link: string;
  titulo: string;
  manchetes: Manchete[];
};

export type ResumoTopico = {
  slug: string;
  /** Cartões realmente exibidos: itens da coletânea + manchetes do índice (já sem as cortadas pelo limite do tópico); sem índice, os itens da coletânea. */
  historias: number;
  /** Manchetes do índice que o limite do tópico (`limite` em src/config/topicos.ts) deixou de fora por repetirem tema ou passarem do teto. 0 sem limite. */
  agrupadas: number;
  panorama: string | null;
  itens: ItemTopico[];
  /** Para cada item da coletânea, a história do índice correspondente (ou null). Mesma ordem de `itens`. */
  casados: (Historia | null)[];
  /** Manchetes do índice por dia, do mais recente para o mais antigo. */
  dias: ManchetesDia[];
  /** Até 3 títulos para o card (o card pequeno mostra 2): itens da coletânea primeiro, depois manchetes do índice. */
  destaques: string[];
};

/** Edições de uma semana (domingo a sábado). */
export function edicoesDaSemana(edicoes: Edicao[], domingo: string): Edicao[] {
  const fim = somarDias(domingo, 6);
  return edicoes.filter((e) => e.data >= domingo && e.data <= fim);
}

const semTags = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");

/** Bônus para o The News (preferido ao Al Jazeera quando as duas fontes tratam do mesmo tema). */
const BONUS_THE_NEWS = 4;
const MIN_PONTOS_EXTRA = 3;
/** Edição "tour/giro" reúne vários assuntos: nunca é uma história própria. */
const PANORAMA_GERAL = /^um (tour|giro)\b/i;

type Manchetes = ManchetesDia["manchetes"][number];

/** Texto usado para detectar o tema de uma manchete bruta: a manchete e, se ela não bastar, o começo do corpo. */
function textoTemaManchete(m: Manchete): string {
  return temaDe(m.manchete).length ? m.manchete : `${m.manchete} ${(m.texto ?? "").slice(0, 240)}`;
}

/**
 * Aplica o `limite` do tópico às manchetes do índice. Os itens curados (e as histórias que eles casam) ficam sempre.
 * As demais só entram se o tema ainda não está representado (no máximo `porTema` por tema, contando curados e mantidas)
 * e enquanto curados + extras < `total`. Entre manchetes do mesmo tema vence a mais relevante
 * (The News, depois maior pontuação geopolítica, depois a mais recente).
 */
function aplicarLimite(
  topico: Topico,
  limite: { total: number; porTema: number },
  itens: ItemTopico[],
  casados: (Historia | null)[],
  porDia: ManchetesDia[],
): { dias: ManchetesDia[]; extras: number; cortadas: number } {
  const geo = topico.slug === "geopolitica";
  const usadas = new Set(casados.flatMap((h) => (h ? [chave(h.data, h.manchete, h.fonte)] : [])));
  type Cand = { d: ManchetesDia; m: Manchetes; pontos: number };
  const candidatos: Cand[] = [];
  let restantes = 0;
  for (const d of porDia) {
    for (const m of d.manchetes) {
      if (usadas.has(chave(d.data, m.manchete, d.fonte))) continue;
      restantes++;
      if (PANORAMA_GERAL.test(m.manchete)) continue;
      // o filtro e a pontuação de relevância são geopolíticos: só valem em Geopolítica e mundo
      let pontos = 0;
      if (geo) {
        if (d.fonte === "al-jazeera" && ehRuidoGeo(m.manchete, m.texto ?? "")) continue;
        pontos = pontuar(m.manchete, (m.texto ?? "").slice(0, 600));
        if (pontos < MIN_PONTOS_EXTRA) continue;
      }
      candidatos.push({ d, m, pontos: pontos + (ehFonteEn(d) ? 0 : BONUS_THE_NEWS) });
    }
  }
  // temas já ocupados pelos itens curados (e pelas histórias casadas, que são os mesmos assuntos)
  const ocupados: string[] = itens.map((it, k) => `${it.titulo} ${semTags(it.html)} ${casados[k]?.manchete ?? ""}`);
  const mantidas = new Set<Cand>();
  const vagas = Math.max(0, limite.total - itens.length);
  const clusters = agruparPorTema(candidatos, (c) => textoTemaManchete(c.m), (c) => c.pontos);
  for (const cluster of clusters) {
    if (mantidas.size >= vagas) break;
    // dentro do cluster, o mais relevante; em empate, o mais recente
    const melhor = [...cluster].sort((a, b) => b.pontos - a.pontos || b.d.data.localeCompare(a.d.data))[0];
    const texto = textoTemaManchete(melhor.m);
    if (ocupados.filter((o) => mesmoTema(o, texto)).length >= limite.porTema) continue;
    mantidas.add(melhor);
    ocupados.push(texto);
  }
  const mantidasPorChave = new Set([...mantidas].map((c) => chave(c.d.data, c.m.manchete, c.d.fonte)));
  const dias = porDia
    .map((d) => ({ ...d, manchetes: d.manchetes.filter((m) => { const k = chave(d.data, m.manchete, d.fonte); return usadas.has(k) || mantidasPorChave.has(k); }) }))
    .filter((d) => d.manchetes.length > 0);
  return { dias, extras: mantidas.size, cortadas: restantes - mantidas.size };
}

const esperadas = new Set(CATEGORIAS_SEM_TOPICO_ESPERADO.map(normalizar));

/** Categorias presentes nas edições que não estão mapeadas nem ignoradas (caem em "Cultura e outros assuntos"). */
export function categoriasNaoMapeadas(edicoes: Edicao[]): string[] {
  const set = new Set<string>();
  for (const e of edicoes) {
    for (const m of e.manchetes) {
      if (classificarCategoria(m.categoria).tipo === "fallback" && !esperadas.has(normalizar(m.categoria))) set.add(m.categoria);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Resumo de todos os tópicos (inclusive os sem conteúdo) na ordem do config. */
export function montarTopicos(
  estrutura: ColetaneaEstruturada | null,
  edicoesSemana: Edicao[],
): ResumoTopico[] {
  // mais recente primeiro; no mesmo dia, a edição noturna vem antes da da manhã
  const dias = [...edicoesSemana].sort((a, b) => b.data.localeCompare(a.data) || Number(ehNight(b)) - Number(ehNight(a)) || Number(ehFonteEn(a)) - Number(ehFonteEn(b)) || a.fonte.localeCompare(b.fonte));
  const universo = historiasDaSemana(dias);
  return TODOS_TOPICOS.map((topico) => {
    const secao = estrutura?.topicos[topico.slug];
    const porDia: ManchetesDia[] = [];
    for (const e of dias) {
      const manchetes = e.manchetes.filter((m) => {
        const c = classificarCategoria(m.categoria);
        return c.tipo !== "ignorada" && c.topico.slug === topico.slug;
      });
      if (manchetes.length) porDia.push({ data: e.data, fonte: e.fonte, link: e.link, titulo: e.titulo, manchetes });
    }
    const itens = secao?.itens ?? [];
    const pool = porDia.flatMap((d) => d.manchetes.map((m) => ({ ...m, data: d.data, link: m.link ?? d.link, fonte: d.fonte })));
    const casados = casarItens(itens, pool, universo);
    let diasTopico = porDia;
    let total = porDia.reduce((n, d) => n + d.manchetes.length, 0);
    let agrupadas = 0;
    if (topico.limite && total) {
      // curados sempre aparecem (casados ou como texto); o resto passa pelo filtro de tema e de teto
      const r = aplicarLimite(topico, topico.limite, itens, casados, porDia);
      diasTopico = r.dias;
      agrupadas = r.cortadas;
      total = itens.length + r.extras;
    }
    const titulosIndice = [...diasTopico].reverse().flatMap((d) => d.manchetes.map((m) => m.manchete));
    const destaques = (itens.length ? itens.map((i) => i.titulo) : titulosIndice).slice(0, 3);
    return {
      slug: topico.slug,
      historias: total || itens.length,
      agrupadas,
      panorama: secao?.panorama ?? null,
      itens,
      casados,
      dias: diasTopico,
      destaques,
    };
  });
}

export const temConteudo = (t: ResumoTopico) => t.historias > 0 || t.panorama !== null;

/** Todas as histórias das edições da semana (dia e link incluídos), para casar com o Top 10. */
export function historiasDaSemana(edicoes: Edicao[]): Historia[] {
  return edicoes.flatMap((e) => e.manchetes.map((m) => ({ ...m, data: e.data, link: m.link ?? e.link, fonte: e.fonte })));
}

export const ehNight = (e: { fonte: string }) => e.fonte === "the-news-night";

/** Fontes em inglês (RSS): o texto fica no idioma original, nunca é traduzido. */
export const FONTES_EN: Record<string, string> = { "al-jazeera": "Al Jazeera", techcrunch: "TechCrunch", quanta: "Quanta Magazine" };
export const ehFonteEn = (e: { fonte?: string }) => !!e.fonte && e.fonte in FONTES_EN;

/** Id/chave de uma edição de um dia (manhã, noite e Al Jazeera do mesmo dia são diferentes). */
export const idDia = (d: { data: string; fonte: string }) => (ehNight(d) ? `${d.data}-night` : ehFonteEn(d) ? `${d.data}-${d.fonte.replace("-", "")}` : d.data);

/** Rótulo da fonte quando não é a edição da manhã do The News. */
export const rotuloFonte = (e: { fonte: string }) => (ehNight(e) ? "The News At Night" : (FONTES_EN[e.fonte] ?? null));

const chave = (data: string, manchete: string, fonte?: string) => `${data}|${fonte ?? ""}|${manchete}`;

/**
 * Histórias do tópico que ainda não aparecem em "Destaques" (por dia, mais recente primeiro).
 * Um destaque da coletânea casado com uma história vira o próprio cartão, então a história não se repete.
 */
export function diasSemDestaque(t: ResumoTopico): ManchetesDia[] {
  const usadas = new Set(t.casados.flatMap((h) => (h ? [chave(h.data, h.manchete, h.fonte)] : [])));
  return t.dias
    .map((d) => ({ ...d, manchetes: d.manchetes.filter((m) => !usadas.has(chave(d.data, m.manchete, d.fonte))) }))
    .filter((d) => d.manchetes.length > 0);
}
