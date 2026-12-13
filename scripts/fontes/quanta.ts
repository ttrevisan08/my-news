import { baixarFeed, criarImagem, edicoesPorDia, parseRss, type ItemFeed } from "./rss";
import type { Edicao, Secao } from "./thenews";

/**
 * Quanta Magazine (inglês, NÃO traduzido): alimenta Ciência e saúde (matemática, física, biologia, computação).
 * RSS público https://www.quantamagazine.org/feed/ (o feed guarda poucos itens; por isso o coletor mescla por link).
 * A imagem vem do media:content do próprio feed. Fallback documentado: Nature (https://www.nature.com/nature.rss).
 */

export const URL_FEED = "https://www.quantamagazine.org/feed/";
export const HOME = "https://www.quantamagazine.org/";
export const CATEGORIA = "QUANTA";
const CREDITO = "Quanta Magazine";
const MAX_ITENS = 15;

export function selecionar(itens: ItemFeed[], ini: string, fim: string): ItemFeed[] {
  const vistos = new Set<string>();
  return itens
    .filter((it) => {
      if (it.data < ini || it.data > fim || vistos.has(it.link)) return false;
      vistos.add(it.link);
      return true;
    })
    .slice(0, MAX_ITENS);
}

export type ResultadoQuanta = { edicoes: Edicao[]; feed: ItemFeed[] };

export async function buscarQuanta(ini: string, fim: string): Promise<ResultadoQuanta> {
  const feed = parseRss(await baixarFeed(URL_FEED));
  const itens = selecionar(feed, ini, fim).map((c) => {
    const img = c.imagem ? criarImagem(c.imagem, CREDITO, c.titulo) : null;
    return {
      data: c.data,
      secao: { categoria: CATEGORIA, manchete: c.titulo, texto: c.descricao, imagens: img ? [img] : [], link: c.link } satisfies Secao,
    };
  });
  return { edicoes: edicoesPorDia(itens, "quanta", "Quanta Magazine", HOME), feed };
}
