import { normalizar } from "./topicos";
import type { Manchete } from "./conteudo";

/** Uma história do índice, com o dia e o link da edição de origem. */
export type Historia = Manchete & { data: string; link: string; fonte?: string };

export type Candidato = { titulo: string; texto?: string; html?: string; links: { href: string }[] };

const semTags = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");

const STOP = new Set(
  "para como mais mas com sem sobre entre depois apos ainda também tambem pelo pela pelos pelas esse essa isso este esta isto seus suas dele dela foi foram sera serao tem ter tinha pode podem diz disse nao uma uns umas que quem onde quando porque cada todo toda todos todas seu sua nos nas aos das dos num numa ate desde mesmo outra outro outros outras muito muita ja ele ela eles elas vai vao era ser sao estao esta estar fez fazer".split(" "),
);

const palavras = (s: string): Set<string> =>
  new Set(
    normalizar(s)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !STOP.has(w)),
  );

/** "https://.../p/27-11-2026" -> "2026-11-27" */
function dataDoLink(href: string): string | null {
  const m = href.match(/\/p\/(\d{2})-(\d{2})-(\d{4})(?:[/?#]|$)/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

/** Fontes em inglês com um link por matéria: o item só casa com a matéria de URL exata. */
const LINK_EXTERNO = /^https?:\/\/(www\.)?(aljazeera\.com|techcrunch\.com|quantamagazine\.org)\//i;
const FONTES_EXTERNAS = new Set(["al-jazeera", "techcrunch", "quanta"]);

const semQuery = (u: string) => u.split(/[?#]/)[0].replace(/\/$/, "");

const MINIMO = 7;
const PANORAMA = /^um (tour|giro)\b/i;

/**
 * Casa itens escritos na coletânea (com as palavras da rotina) com as histórias do índice.
 * Só considera histórias das edições linkadas pelo item e usa sobreposição de palavras raras
 * (peso idf calculado sobre o conjunto `universo`). Atribuição 1-para-1: cada história serve a um só item.
 * Devolve, para cada item, a história casada ou null.
 */
export function casarItens(itens: Candidato[], candidatas: Historia[], universo: Historia[] = candidatas): (Historia | null)[] {
  const docs = universo.map((h) => palavras(`${h.manchete} ${h.texto ?? ""}`));
  const df = new Map<string, number>();
  for (const d of docs) for (const w of d) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = (w: string) => Math.log((docs.length + 1) / ((df.get(w) ?? 0) + 0.5));
  const pals = new Map(candidatas.map((h) => [h, palavras(`${h.manchete} ${h.texto ?? ""}`)] as const));

  const pares: { i: number; h: Historia; score: number }[] = [];
  itens.forEach((it, i) => {
    const datas = new Set(it.links.map((l) => dataDoLink(l.href)).filter((d): d is string => !!d));
    const links = it.links.map((l) => l.href);
    const a = palavras(`${it.titulo} ${it.texto ?? semTags(it.html ?? "")}`);
    for (const h of candidatas) {
      if (PANORAMA.test(h.manchete)) continue; // "Um tour pelas principais notícias…" reúne vários assuntos
      // Al Jazeera, TechCrunch e Quanta: item que linka o site só casa com a própria matéria (URL exata, sem query)
      // e nunca com história do The News; história dessas fontes nunca casa com item sem esse link.
      const ehAj = FONTES_EXTERNAS.has(h.fonte ?? "");
      const itemAj = links.some((l) => LINK_EXTERNO.test(l));
      if (ehAj || itemAj) {
        if (!ehAj || !links.some((l) => semQuery(l) === semQuery(h.link))) continue;
      } else if (h.fonte === "the-news-night") {
        // edição noturna (link /p/night-NNN, sem data na URL): só casa se o item linka exatamente essa edição
        if (!it.links.some((l) => semQuery(l.href) === semQuery(h.link))) continue;
      } else if (datas.size ? !datas.has(h.data) : links.some((l) => /\/p\/night-/.test(l))) continue;
      let score = 0;
      for (const w of a) if (pals.get(h)!.has(w)) score += idf(w);
      if (normalizar(it.titulo) === normalizar(h.manchete) || ehAj) score += 100; // URL exata do Al Jazeera já é prova suficiente
      if (score >= MINIMO) pares.push({ i, h, score });
    }
  });
  pares.sort((x, y) => y.score - x.score);
  const saida: (Historia | null)[] = itens.map(() => null);
  const usadas = new Set<Historia>();
  for (const p of pares) {
    if (saida[p.i] || usadas.has(p.h)) continue;
    saida[p.i] = p.h;
    usadas.add(p.h);
  }
  return saida;
}
