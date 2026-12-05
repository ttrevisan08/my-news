import * as cheerio from "cheerio";
import { tipoDaImagem } from "../../src/lib/imagem";
import { norm, UA, type Edicao, type ImagemHistoria, type Secao } from "./thenews";

/**
 * Al Jazeera English: fonte COMPLEMENTAR, só para "Geopolítica e mundo".
 * RSS público e gratuito; o feed guarda só os ~25 itens mais recentes, então o que já saiu da janela não volta.
 * Guardamos manchete, link, descrição curta do feed e uma imagem (og:image da página, sem ler o corpo da matéria).
 */

export const URL_FEED = "https://www.aljazeera.com/xml/rss/all.xml";
export const HOME = "https://www.aljazeera.com/";
export const CATEGORIA = "AL JAZEERA";
const MAX_ITENS = 10;
const ATRASO_IMAGEM_MS = 700;

export type ItemFeed = { titulo: string; link: string; data: string; publicadoEm: string; descricao: string };
export type Candidato = ItemFeed & { pontos: number };

/** Seções do site que nunca são geopolítica: vídeos, opinião, esporte, reportagens especiais, galerias, ao vivo, TV. */
const CAMINHOS_IGNORADOS = new Set(["video", "opinions", "opinion", "sports", "sport", "features", "gallery", "live", "liveblog", "watch", "programmes"]);

/** Esporte, celebridades/lifestyle, bichos e crime comum sem ângulo geopolítico. */
const FORA_DE_ESCOPO =
  /\b(football|soccer|cricket|tennis|nba|nfl|premier league|champions league|world cup|olympics?|golf|formula (one|1)|grand prix|marathon|celebrit\w*|actor|actress|singer|rapper|film festival|box office|fashion|zoo|cubs?|pets?|recipe|horoscope|murder|serial killer|firing squad|jail sentence|stabbing|mangione|lottery|weather forecast)\b/i;

const PONTOS_CONFLITO =
  /\b(war|wars|attack\w*|strikes?|struck|airstrikes?|missiles?|drones?|troops|army|military|ceasefire|truce|killed|kills|bombing|offensive|invasion|siege|hostages?|rebels?|militants?|hezbollah|hamas|houthis?|separatist|coup|nuclear|shot down|downed)\b/gi;
const PONTOS_DIPLOMACIA =
  /\b(talks|summit|sanctions?|diplomat\w*|treaty|negotiat\w*|envoy|ambassador|united nations|\bUN\b|nato|\beu\b|security council|foreign minister|prime minister|president|government|parliament|election\w*|polls?|vote|protest\w*|deadline|tariffs?|embargo|arms|refugees?|migrants?|border)\b/gi;
const REGIOES =
  /\b(gaza|israel|palestin\w*|iran|iraq|syria|lebanon|yemen|ukraine|russia|china|taiwan|venezuela|sudan|pakistan|afghanistan|india|korea|hormuz|nigeria|africa|europe|serbia|gulf|saudi|turkey|egypt|libya|myanmar|haiti)\b/gi;

const contar = (re: RegExp, s: string) => new Set([...s.matchAll(re)].map((m) => m[0].toLowerCase())).size;

/** Relevância geopolítica: conflito pesa mais que diplomacia, que pesa mais que a simples menção a uma região. */
export function pontuar(titulo: string, descricao: string): number {
  const t = `${titulo} ${descricao}`;
  return contar(PONTOS_CONFLITO, t) * 3 + contar(PONTOS_DIPLOMACIA, t) * 2 + contar(REGIOES, t) + contar(PONTOS_CONFLITO, titulo) * 2;
}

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

/** Itens de notícia internacional dentro de [ini, fim], do mais relevante para o menos, no máximo MAX_ITENS. */
export function selecionar(itens: ItemFeed[], ini: string, fim: string): Candidato[] {
  const vistos = new Set<string>();
  const candidatos: Candidato[] = [];
  for (const it of itens) {
    if (it.data < ini || it.data > fim || vistos.has(it.link)) continue;
    vistos.add(it.link);
    let caminho: string;
    try {
      caminho = new URL(it.link).pathname.split("/").filter(Boolean)[0] ?? "";
    } catch {
      continue;
    }
    if (CAMINHOS_IGNORADOS.has(caminho)) continue;
    if (FORA_DE_ESCOPO.test(`${it.titulo} ${it.descricao}`)) continue;
    const pontos = pontuar(it.titulo, it.descricao);
    if (pontos >= 3) candidatos.push({ ...it, pontos });
  }
  return candidatos.sort((a, b) => b.pontos - a.pontos || b.publicadoEm.localeCompare(a.publicadoEm)).slice(0, MAX_ITENS);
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

export type ResultadoAlJazeera = { edicoes: Edicao[]; feed: ItemFeed[] };

export async function buscarAlJazeera(ini: string, fim: string): Promise<ResultadoAlJazeera> {
  const res = await fetch(URL_FEED, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${URL_FEED}`);
  const feed = parseFeed(await res.text());
  const escolhidos = selecionar(feed, ini, fim);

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
  return { edicoes, feed };
}
