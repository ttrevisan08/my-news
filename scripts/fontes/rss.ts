import * as cheerio from "cheerio";
import { tipoDaImagem } from "../../src/lib/imagem";
import { norm, type Edicao, type ImagemHistoria, type Secao } from "./thenews";

/** Utilidades compartilhadas pelos coletores de RSS em inglês (TechCrunch, Quanta Magazine...). Os textos NUNCA são traduzidos. */

/** User-Agent de navegador completo: o TechCrunch devolve 403 sem ele. */
export const UA_NAVEGADOR = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
export const ACEITA_FEED = "application/rss+xml, application/xml, text/xml, */*";

export type ItemFeed = {
  titulo: string;
  link: string;
  /** AAAA-MM-DD em America/Sao_Paulo. */
  data: string;
  publicadoEm: string;
  descricao: string;
  categorias: string[];
  /** Imagem declarada no próprio feed (media:content / enclosure), quando houver. */
  imagem?: string;
};

export const semQuery = (u: string) => u.split(/[?#]/)[0];
export const dataSaoPaulo = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);

export async function baixarFeed(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": UA_NAVEGADOR, Accept: ACEITA_FEED }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`);
  return res.text();
}

/** Descrição curta em texto puro, sem o rodapé "The post ... first appeared on ..." do WordPress. */
export function limparDescricao(html: string): string {
  const texto = norm(cheerio.load(`<div>${html}</div>`)("div").text());
  return norm(texto.replace(/\s*The post .*? first appeared on .*$/i, ""));
}

export function parseRss(xml: string): ItemFeed[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  const itens: ItemFeed[] = [];
  $("item").each((_, el) => {
    const item = $(el);
    const link = semQuery(norm(item.children("link").text()));
    const publicado = new Date(item.children("pubDate").text());
    const titulo = norm(cheerio.load(`<div>${item.children("title").text()}</div>`)("div").text());
    if (!link || !titulo || Number.isNaN(publicado.getTime())) return;
    const categorias = item
      .children("category")
      .map((_, c) => norm($(c).text()))
      .get()
      .filter(Boolean);
    const media = item.children("media\\:content, enclosure").first().attr("url") || "";
    itens.push({
      titulo,
      link,
      data: dataSaoPaulo(publicado),
      publicadoEm: publicado.toISOString(),
      descricao: limparDescricao(item.children("description").text()),
      categorias,
      ...(/^https:\/\//.test(media) ? { imagem: media } : {}),
    });
  });
  return itens;
}

/** Nomes de arquivo/URL que não são imagem editorial: logos, ícones, pixels, placeholders, patrocinadores e anúncios. */
const IMAGEM_SUSPEITA = /(^|[^a-z])(logos?|favicon|icons?|sprite|pixel|spacer|placeholder|banner|tracking|beacon|gravatar|sponsors?|sponsored|adverts?|ads?)([^a-z]|$)|1x1|default-?(og|share|image)/i;
const LINK_PATROCINADO = /[?&](utm_[a-z]+|partner_id|aff[a-z_]*|gclid|fbclid)=/i;

export function imagemAceitavel(url: string): boolean {
  if (!/^https:\/\//.test(url)) return false;
  const arquivo = decodeURIComponent(semQuery(url).split("/").slice(3).join("/"));
  return !IMAGEM_SUSPEITA.test(arquivo) && !LINK_PATROCINADO.test(url);
}

export function criarImagem(url: string, credito: string, alt?: string, posicao = 0): ImagemHistoria | null {
  if (!imagemAceitavel(url)) return null;
  const base: ImagemHistoria = { url, ...(alt ? { alt } : {}), credito };
  return { ...base, tipo: tipoDaImagem(base, posicao) };
}

/** Lê só og:image/og:image:alt da página (nada do corpo da matéria). Falhas e timeouts devolvem null. */
export async function imagemOg(link: string, credito: string): Promise<ImagemHistoria | null> {
  try {
    const res = await fetch(link, { headers: { "User-Agent": UA_NAVEGADOR, Accept: "text/html" }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    const $ = cheerio.load(await res.text());
    const url = ($('meta[property="og:image"]').attr("content") || "").trim();
    return criarImagem(url, credito, norm($('meta[property="og:image:alt"]').attr("content") || "") || undefined);
  } catch {
    return null;
  }
}

/** Executa `fn` sobre os itens com no máximo `limite` chamadas simultâneas, preservando a ordem. */
export async function emLotes<T, R>(itens: T[], limite: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const saida: R[] = new Array(itens.length);
  let proximo = 0;
  await Promise.all(
    Array.from({ length: Math.min(limite, itens.length) }, async () => {
      while (proximo < itens.length) {
        const i = proximo++;
        saida[i] = await fn(itens[i]);
      }
    }),
  );
  return saida;
}

/** Une seções por link: nunca perde itens já coletados (feeds rolantes) nem imagens/textos já obtidos. */
export function mesclarSecoes(existentes: Secao[], novas: Secao[]): Secao[] {
  const saida = existentes.map((s) => ({ ...s }));
  const porLink = new Map(saida.filter((s) => s.link).map((s) => [semQuery(s.link!), s] as const));
  for (const n of novas) {
    const atual = n.link ? porLink.get(semQuery(n.link)) : undefined;
    if (!atual) {
      const copia = { ...n };
      saida.push(copia);
      if (n.link) porLink.set(semQuery(n.link), copia);
      continue;
    }
    if (!atual.imagens.length && n.imagens.length) atual.imagens = n.imagens;
    if (!atual.texto && n.texto) atual.texto = n.texto;
    if (n.categoria !== atual.categoria && n.link) atual.categoria = n.categoria; // reclassificação pelas regras mais novas
  }
  return saida;
}

/** Monta uma edição por dia a partir das seções com a data de publicação. */
export function edicoesPorDia(
  itens: { data: string; secao: Secao }[],
  fonte: Edicao["fonte"],
  nome: string,
  home: string,
): Edicao[] {
  const porDia = new Map<string, Secao[]>();
  for (const { data, secao } of itens) porDia.set(data, [...(porDia.get(data) ?? []), secao]);
  return [...porDia.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, secoes]) => {
      const [a, m, d] = data.split("-");
      return { data, fonte, titulo: `${nome} — ${d}/${m}/${a}`, link: home, secoes };
    });
}
