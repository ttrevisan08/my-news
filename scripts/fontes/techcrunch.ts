import { baixarFeed, criarImagem, edicoesPorDia, emLotes, imagemOg, parseRss, type ItemFeed } from "./rss";
import type { Edicao, Secao } from "./thenews";

/**
 * TechCrunch (inglês, NÃO traduzido): alimenta Tecnologia e IA e Negócios (startups, rodadas, aquisições).
 * RSS público https://techcrunch.com/feed/ (403 sem User-Agent de navegador; ~20 itens, sem imagens).
 * A imagem vem do og:image da página do artigo, com timeout, concorrência limitada e tolerância a falha.
 */

export const URL_FEED = "https://techcrunch.com/feed/";
export const HOME = "https://techcrunch.com/";
export const CATEGORIA_TECH = "TECHCRUNCH";
export const CATEGORIA_NEGOCIOS = "TECHCRUNCH STARTUPS";
const CREDITO = "TechCrunch";
const CONCORRENCIA_IMAGEM = 3;

/** Categorias do feed que não são notícia. */
const CATEGORIAS_IGNORADAS = /^(events?|sponsored|newsletters?|podcasts?|sponsored content|techcrunch (disrupt|sessions).*)$/i;
const TITULO_IGNORADO = /\b(disrupt 20\d\d|tickets?\b.*\b(price|save|last chance)|last chance|early[- ]bird|sponsor(ed)?|promo code|deals? (on|for)|black friday)\b/i;

const CATEGORIAS_NEGOCIOS = /^(startups?|venture|fintech|commerce|enterprise|saas|fundraising|funding|ipo|m&a|transportation|private equity|exclusive)$/i;
const TITULO_NEGOCIOS =
  /\b(raises?|raised|funding|series [a-e]\b|seed round|valuation|valued at|acquires?|acquired|acquisition|ipo\b|buys?|revenue|arr\b|startup|investors?|venture|unicorn|layoffs?|merger|layoff)\b/i;

export const ehNegocios = (it: Pick<ItemFeed, "titulo" | "categorias">) =>
  it.categorias.some((c) => CATEGORIAS_NEGOCIOS.test(c)) || TITULO_NEGOCIOS.test(it.titulo);

export function selecionar(itens: ItemFeed[], ini: string, fim: string): ItemFeed[] {
  const vistos = new Set<string>();
  return itens.filter((it) => {
    if (it.data < ini || it.data > fim || vistos.has(it.link)) return false;
    vistos.add(it.link);
    if (it.categorias.some((c) => CATEGORIAS_IGNORADAS.test(c)) || TITULO_IGNORADO.test(it.titulo)) return false;
    return true;
  });
}

export type ResultadoTechCrunch = { edicoes: Edicao[]; feed: ItemFeed[]; imagensBuscadas: number };

/** `comImagem`: links que já têm imagem coletada em rodadas anteriores (não busca de novo). */
export async function buscarTechCrunch(ini: string, fim: string, comImagem: Set<string> = new Set()): Promise<ResultadoTechCrunch> {
  const feed = parseRss(await baixarFeed(URL_FEED));
  const escolhidos = selecionar(feed, ini, fim);
  const pendentes = escolhidos.filter((c) => !comImagem.has(c.link));
  const imgs = new Map<string, Secao["imagens"]>();
  await emLotes(pendentes, CONCORRENCIA_IMAGEM, async (c) => {
    const img = (c.imagem ? criarImagem(c.imagem, CREDITO) : null) ?? (await imagemOg(c.link, CREDITO));
    if (img) imgs.set(c.link, [img]);
  });
  const itens = escolhidos.map((c) => ({
    data: c.data,
    secao: {
      categoria: ehNegocios(c) ? CATEGORIA_NEGOCIOS : CATEGORIA_TECH,
      manchete: c.titulo,
      texto: c.descricao,
      imagens: imgs.get(c.link) ?? [],
      link: c.link,
    } satisfies Secao,
  }));
  return { edicoes: edicoesPorDia(itens, "techcrunch", "TechCrunch", HOME), feed, imagensBuscadas: pendentes.length };
}
