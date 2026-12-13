import * as cheerio from "cheerio";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { tipoDaImagem } from "../../src/lib/imagem";
import { ehRuidoGeo, pontuar } from "../../src/lib/relevancia-geo";
import { agruparPorTema, mesmoTema } from "../../src/lib/temas";
import { norm, UA, type Edicao, type ImagemHistoria, type Secao } from "./thenews";

/**
 * Al Jazeera English: fonte COMPLEMENTAR, só para "Geopolítica e mundo".
 * RSS público e gratuito; o feed guarda só os ~25 itens mais recentes, então o que já saiu da janela não volta.
 * Guardamos manchete, link, descrição curta do feed e uma imagem (og:image da página, sem ler o corpo da matéria).
 *
 * Curadoria na coleta (para Geopolítica e mundo não inchar):
 *  - no máximo MAX_ITENS itens novos por execução, com pelo menos MIN_PONTOS pontos de relevância geopolítica;
 *  - descarta ruído (crime/tiroteio local, surtos, incidentes cibernéticos corporativos, tech/negócios, "who is", ao vivo);
 *  - 1 item por tema (src/lib/temas.ts), na execução e contra o que já está guardado na mesma semana (domingo–sábado);
 *  - teto semanal de TETO_SEMANAL itens do Al Jazeera guardados (os já existentes contam; nada é apagado).
 */

export const URL_FEED = "https://www.aljazeera.com/xml/rss/all.xml";
export const HOME = "https://www.aljazeera.com/";
export const CATEGORIA = "AL JAZEERA";
export const MAX_ITENS = 5;
export const MIN_PONTOS = 5;
export const TETO_SEMANAL = 12;
const ATRASO_IMAGEM_MS = 700;

export type ItemFeed = { titulo: string; link: string; data: string; publicadoEm: string; descricao: string };
export type Candidato = ItemFeed & { pontos: number };

/** Seções do site que nunca são geopolítica: vídeos, opinião, esporte, reportagens especiais, galerias, ao vivo, TV. */
const CAMINHOS_IGNORADOS = new Set(["video", "opinions", "opinion", "sports", "sport", "features", "gallery", "live", "liveblog", "watch", "programmes"]);

export { pontuar };

export const semQuery = (u: string) => u.split(/[?#]/)[0];

const dataSaoPaulo = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);

export function parseFeed(xml: string): ItemFeed[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  const itens: ItemFeed[] = [];
  $("item").each((_, el) => {
    const item = $(el);
    const link = semQuery(norm(item.children("link").text()));
    const publicado = new Date(item.children("pubDate").text());
    const titulo = norm(item.children("title").text());
    if (!link || !titulo || Number.isNaN(publicado.getTime())) return;
    itens.push({
      titulo,
      link,
      data: dataSaoPaulo(publicado),
      publicadoEm: publicado.toISOString(),
      descricao: norm(cheerio.load(item.children("description").text()).text()),
    });
  });
  return itens;
}

/** Itens já guardados (título + descrição) da semana, para checar tema e teto. */
export type Guardado = { titulo: string; descricao: string; link: string };

export type Descartes = { foraDeEscopo: number; ruido: number; poucosPontos: number; temaRepetido: number; temaGuardado: number; teto: number };

const domingoDe = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 10);
};
const somaDias = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Itens do Al Jazeera já guardados em data/edicoes na semana (domingo–sábado) que contém `dia`. */
export function guardadosDaSemana(dia: string, dirIdx = path.join("data", "edicoes")): Guardado[] {
  const dom = domingoDe(dia);
  const sab = somaDias(dom, 6);
  const saida: Guardado[] = [];
  let nomes: string[] = [];
  try {
    nomes = readdirSync(dirIdx);
  } catch {
    return saida;
  }
  for (const n of nomes) {
    const m = n.match(/^(\d{4}-\d{2}-\d{2})-aljazeera\.json$/);
    if (!m || m[1] < dom || m[1] > sab) continue;
    const j = JSON.parse(readFileSync(path.join(dirIdx, n), "utf8")) as { manchetes?: { manchete: string; texto?: string; link?: string }[] };
    for (const x of j.manchetes ?? []) saida.push({ titulo: x.manchete, descricao: x.texto ?? "", link: semQuery(x.link ?? "") });
  }
  return saida;
}

const textoTema = (c: { titulo: string; descricao: string }) => `${c.titulo}. ${c.descricao}`;

/**
 * Itens de notícia internacional dentro de [ini, fim], do mais relevante para o menos: no máximo `maxItens` (e `vagas`, o que
 * resta do teto semanal), 1 por tema, sem os temas já guardados na semana. Itens com link já guardado são ignorados em silêncio.
 */
export function selecionar(
  itens: ItemFeed[],
  ini: string,
  fim: string,
  guardados: Guardado[] = [],
  vagas = Number.POSITIVE_INFINITY,
  maxItens = MAX_ITENS,
): { escolhidos: Candidato[]; descartes: Descartes } {
  const descartes: Descartes = { foraDeEscopo: 0, ruido: 0, poucosPontos: 0, temaRepetido: 0, temaGuardado: 0, teto: 0 };
  const links = new Set(guardados.map((g) => g.link));
  const vistos = new Set<string>();
  const candidatos: Candidato[] = [];
  for (const it of itens) {
    if (it.data < ini || it.data > fim || vistos.has(it.link)) continue;
    vistos.add(it.link);
    if (links.has(it.link)) continue; // já guardado: o merge por link o mantém
    let caminho: string;
    try {
      caminho = new URL(it.link).pathname.split("/").filter(Boolean)[0] ?? "";
    } catch {
      continue;
    }
    if (CAMINHOS_IGNORADOS.has(caminho)) {
      descartes.foraDeEscopo++;
      continue;
    }
    if (ehRuidoGeo(it.titulo, it.descricao)) {
      descartes.ruido++;
      continue;
    }
    const pontos = pontuar(it.titulo, it.descricao);
    if (pontos < MIN_PONTOS) {
      descartes.poucosPontos++;
      continue;
    }
    candidatos.push({ ...it, pontos });
  }
  const escolhidos: Candidato[] = [];
  const limite = Math.min(maxItens, Math.max(0, vagas));
  const clusters = agruparPorTema(candidatos, textoTema, (c) => c.pontos * 1e6 + Date.parse(c.publicadoEm) / 1e6); // pontos mandam; no empate, o mais recente
  for (const c of clusters) {
    descartes.temaRepetido += c.length - 1; // só o líder (mais pontuado) de cada tema segue
    if (guardados.some((g) => mesmoTema(textoTema(g), textoTema(c[0])))) {
      descartes.temaGuardado++;
      continue;
    }
    if (escolhidos.length >= limite) {
      descartes.teto++;
      continue;
    }
    escolhidos.push(c[0]);
  }
  return { escolhidos, descartes };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Lê só og:image e og:image:alt da página (nada do corpo da matéria). */
async function imagemDaPagina(link: string): Promise<ImagemHistoria | null> {
  try {
    const res = await fetch(link, { headers: { "User-Agent": UA, Accept: "text/html" } });
    if (!res.ok) return null;
    const $ = cheerio.load(await res.text());
    const url = ($('meta[property="og:image"]').attr("content") || "").trim();
    if (!/^https:\/\//.test(url)) return null;
    const alt = norm($('meta[property="og:image:alt"]').attr("content") || "");
    const img: ImagemHistoria = { url, ...(alt ? { alt } : {}), credito: "Al Jazeera" };
    return { ...img, tipo: tipoDaImagem(img, 0) };
  } catch {
    return null;
  }
}

export type ResultadoAlJazeera = { edicoes: Edicao[]; feed: ItemFeed[]; descartes: Descartes; guardadosNaSemana: number };

export async function buscarAlJazeera(ini: string, fim: string): Promise<ResultadoAlJazeera> {
  const res = await fetch(URL_FEED, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${URL_FEED}`);
  const feed = parseFeed(await res.text());
  const guardados = guardadosDaSemana(ini);
  const { escolhidos, descartes } = selecionar(feed, ini, fim, guardados, Math.max(0, TETO_SEMANAL - guardados.length));

  const porDia = new Map<string, Secao[]>();
  for (const [i, c] of escolhidos.entries()) {
    if (i > 0) await sleep(ATRASO_IMAGEM_MS);
    const img = await imagemDaPagina(c.link);
    const secao: Secao = { categoria: CATEGORIA, manchete: c.titulo, texto: c.descricao, imagens: img ? [img] : [], link: c.link };
    porDia.set(c.data, [...(porDia.get(c.data) ?? []), secao]);
  }

  const edicoes = [...porDia.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, secoes]) => {
      const [a, m, d] = data.split("-");
      return { data, fonte: "al-jazeera" as const, titulo: `Al Jazeera — ${d}/${m}/${a}`, link: HOME, secoes };
    });
  return { edicoes, feed, descartes, guardadosNaSemana: guardados.length };
}
