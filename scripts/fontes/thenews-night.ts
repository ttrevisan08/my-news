import * as cheerio from "cheerio";
import type { AnyNode } from "domhandler";
import {
  classificarImagensHistoria,
  imagensEditoriais,
  limparLegendaTexto,
  LEGENDA,
  norm,
  UA,
  type Edicao,
  type ImagemHistoria,
  type Secao,
} from "./thenews";

/**
 * The News At Night (https://thenewscc.beehiiv.com/p/night-NNN).
 *
 * Estrutura da edição (verificada nas noites 356–361): não há h6. Os blocos são separados por um título
 * "…." (h1 ou h5). Depois do separador vem, ou um RÓTULO de seção em MAIÚSCULAS (NEED TO KNOW, FOTO DO DIA,
 * FECHAMENTO DO MERCADO, COLLAB COM …, ASPAS DO DIA…), ou a MANCHETE de uma notícia (h5/h1 com minúsculas),
 * seguida de um h5 só com emoji e dos parágrafos. Collabs, jogos, enquete, indicação, extras e redes sociais são descartados.
 */

const BASE = "https://thenewscc.beehiiv.com/p";
export const urlNight = (n: number) => `${BASE}/night-${n}`;

const SEPARADOR = /^[….\s]{1,}$/;
const SO_EMOJI = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\s‍️ ]*$/u;

/** Rótulos de seção que viram conteúdo. Todo o resto em MAIÚSCULAS (collabs, games, extra…) é descartado. */
const ROTULOS_EDITORIAIS = new Set(["NEED TO KNOW", "FOTO DO DIA", "FECHAMENTO DO MERCADO", "GRÁFICO DO DIA", "GRAFICO DO DIA"]);

/**
 * Categoria do The News (as mesmas de src/config/topicos.ts; cada uma cai num dos 8 grupos: ECONOMIA -> Economia e política,
 * SAÚDE e MEIO AMBIENTE -> Ciência e saúde, ESPORTES e TENDÊNCIA -> Cultura e outros assuntos) por PALAVRAS-CHAVE — a edição noturna não traz categorias.
 * É uma heurística de organização (não um fato): na dúvida devolve null. Ajuste as listas aqui se algo cair no tópico errado.
 */
const REGRAS_CATEGORIA: [string, RegExp][] = [
  ["TECNOLOGIA", /\bIA\b|intelig[êe]ncia artificial|nvidia|jensen huang|openai|anthropic|google|\bapple\b|microsoft|spacex|starlink|data center|semicondutor|\bchips?\b|hacker|cibern|\bcloud\b|whatsapp|\buber\b|rob[ôo]s?\b|tesla|neuralink|algoritmo|big tech|aplicativo|\bapp\b/gi],
  ["NEGÓCIOS", /empresa|startup|aquisi[çc]|\bipo\b|a[çc][õo]es d[aeo]|fus[ãa]o|varejo|supermercado|lucro|faturamento|investidores?|capta[çc][ãa]o|captad|rodada|recupera[çc][ãa]o judicial/gi],
  ["ECONOMIA", /d[óo]lar|juros|selic|infla[çc][ãa]o|\bipca\b|\bpib\b|fiscal|tarifa|fazenda|ibovespa|desemprego|renda|or[çc]amento|imposto|banco central|opep|supersal/gi],
  ["ESPORTES", /\bcopa\b|futebol|motogp|m[áa]rquez|olimp[íi]|campeonato|\bnba\b|f[óo]rmula 1/gi],
  ["MUNDO", /\bir[ãa]\b|iran|houthi|israel|ucr[âa]nia|r[úu]ssia|china|chin[êe]s|trump|macron|venezuela|afeganist|gaza|\botan\b|espanha|europe|\beua\b|estados unidos|ar[áa]bia|iraque|senegal/gi],
  ["TENDÊNCIA", /\bshow\b|festival|g[íi]ria|viraliz|netflix|tend[êe]ncia/gi],
  ["SAÚDE", /sa[úu]de|vacina|c[âa]ncer|hospital|rem[ée]dio|anvisa/gi],
  ["MEIO AMBIENTE", /ciclone|tempestade|clim[áa]tic|aquecimento|desmat/gi],
  ["BRASIL", /\blula\b|\bstf\b|congresso|c[âa]mara dos|senado|\bpf\b|moraes|minist[ée]rio|deputad|brasil/gi],
];

/** Tecnologia e Negócios (focos do leitor) pesam mais no desempate. */
const PESO: Record<string, number> = { TECNOLOGIA: 2.5, "NEGÓCIOS": 1.5 };

/** Categoria com mais palavras-chave no texto (empate: a primeira da lista, que privilegia Tecnologia e Negócios). */
export function categoriaPorPalavras(texto: string): string | null {
  let melhor: string | null = null;
  let max = 0;
  for (const [cat, re] of REGRAS_CATEGORIA) {
    const n = new Set([...texto.matchAll(re)].map((m) => m[0].toLowerCase())).size;
    const pontos = n * (PESO[cat] ?? 1);
    if (pontos > max) {
      max = pontos;
      melhor = cat;
    }
  }
  return melhor;
}

/** Texto limpo dos parágrafos/itens de um bloco (sem emoji solto, separadores nem CSS). */
function paragrafos($: cheerio.CheerioAPI, el: cheerio.Cheerio<AnyNode>): string[] {
  const seletor = "p, li, blockquote";
  const itens = el.find(seletor).addBack(seletor).toArray();
  const fontes = itens.length ? itens : [el.get(0) as AnyNode];
  const out: string[] = [];
  for (const it of fontes) {
    const $it = $(it);
    if (itens.length && $it.find(seletor).length) continue;
    const t = norm($it.text());
    if (!t || SO_EMOJI.test(t) || SEPARADOR.test(t)) continue;
    out.push(t);
  }
  return out;
}

export function parseNight(html: string, data: string, link: string): Edicao | null {
  const $ = cheerio.load(html);
  const numero = (link.match(/night-(\d+)/)?.[1] ?? "").replace(/^0+/, "");
  const rotuloData = `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
  $("style, script, noscript").remove();
  const root = $("#content-blocks").first();
  if (!root.length) return null;

  const secoes: Secao[] = [];
  type Rascunho = { categoria: string; manchete: string; partes: string[]; imagens: ImagemHistoria[]; tipo: "historia" | "foto" | "mercado" | "need" | "grafico" };
  let atual: Rascunho | null = null;
  /** "historia": o próximo título misto é manchete; "fora": seção descartada ou nada esperado. */
  let aguardaManchete = false;

  const fechar = () => {
    const a = atual;
    atual = null;
    if (!a || (!a.manchete && !a.partes.length)) return;
    if (a.tipo === "need") {
      // cada tópico "→ ..." vira um item quando dá para classificar; o resto fica junto, sem aparecer nos tópicos
      const resto: string[] = [];
      for (const b of a.partes) {
        const t = b.replace(/^→\s*/, "");
        const cat = categoriaPorPalavras(t);
        if (cat) secoes.push({ categoria: cat, manchete: t, texto: "", imagens: [] });
        else resto.push(`• ${t}`);
      }
      if (resto.length) secoes.push({ categoria: "NEED TO KNOW", manchete: "Need to know", texto: resto.join("\n\n"), imagens: [] });
      return;
    }
    const texto = a.partes.join("\n\n");
    const categoria =
      a.tipo === "mercado" ? "ECONOMIA" : a.tipo === "foto" ? "FOTO DO DIA" : a.tipo === "grafico" ? "TENDÊNCIAS" : (categoriaPorPalavras(`${a.manchete} ${a.partes.slice(0, 2).join(" ")}`) ?? "NIGHT");
    const imagens = classificarImagensHistoria(a.imagens);
    secoes.push({ categoria, manchete: a.manchete, texto, imagens: a.tipo === "grafico" ? imagens.map((im) => ({ ...im, tipo: "grafico" as const })) : imagens });
  };

  root.children().each((_, node) => {
    const el = $(node);
    const h = el.find("h1, h2, h3, h4, h5, h6").addBack("h1, h2, h3, h4, h5, h6").first();
    const titulo = h.length ? norm(h.text()) : "";

    if (h.length) {
      if (SEPARADOR.test(titulo)) {
        fechar();
        aguardaManchete = true;
        return;
      }
      if (SO_EMOJI.test(titulo)) return; // h5 só com emoji logo abaixo da manchete
      const letras = titulo.replace(/[^\p{L}]/gu, "");
      const rotulo = letras.length > 0 && letras === letras.toUpperCase();
      if (rotulo) {
        fechar();
        aguardaManchete = false;
        const chave = titulo.toUpperCase();
        if (ROTULOS_EDITORIAIS.has(chave)) {
          const tipo = chave === "NEED TO KNOW" ? "need" : chave === "FOTO DO DIA" ? "foto" : chave.endsWith("FICO DO DIA") ? "grafico" : "mercado";
          atual = {
            categoria: chave,
            manchete: chave === "NEED TO KNOW" ? "Need to know" : chave === "FOTO DO DIA" ? "Foto do dia" : tipo === "grafico" ? "Gráfico do dia" : "Fechamento do mercado",
            partes: [],
            imagens: [],
            tipo,
          };
        }
        return;
      }
      if (aguardaManchete) {
        fechar();
        aguardaManchete = false;
        atual = { categoria: "NIGHT", manchete: titulo, partes: [], imagens: [], tipo: "historia" };
        return;
      }
      // título misto dentro de uma história: subtítulo, vira parágrafo
      if (atual) atual.partes.push(titulo);
      return;
    }

    if (!atual) return; // collab, enquete, rodapé, introdução…
    for (const im of imagensEditoriais($, el)) {
      if (!atual.imagens.some((i) => i.url === im.url)) atual.imagens.push(im);
    }
    for (const t of paragrafos($, el)) {
      if (/^…+\.?$/.test(t)) continue;
      if (LEGENDA.test(t)) {
        const ultima = atual.imagens[atual.imagens.length - 1];
        if (ultima && !ultima.credito) ultima.credito = limparLegendaTexto(t);
        continue;
      }
      atual.partes.push(t);
    }
  });
  fechar();

  // Fechamento do mercado: "💵 DÓLAR: -1,25% | R$ 5,74🪙 BITCOIN: ..." vira uma linha legível
  for (const s of secoes) {
    if (s.manchete === "Fechamento do mercado") {
      s.texto = s.texto
        .split(/(?=[\p{Extended_Pictographic}])/u)
        .map((x) => x.replace(/[\p{Extended_Pictographic}️‍]/gu, "").trim())
        .filter(Boolean)
        .join(" · ");
    }
  }

  const final = secoes.filter((s) => s.manchete || s.texto);
  if (!final.length) return null;
  return { data, fonte: "the-news-night", titulo: `The News At Night #${numero} — ${rotuloData}`, link, secoes: final };
}

const cab = { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9", Accept: "text/html" };

/** Data (AAAA-MM-DD) lida da própria página: meta description "26/11/2026". */
export function dataDaNight(html: string): string | null {
  const $ = cheerio.load(html);
  const d = ($('meta[name="description"]').attr("content") || $('meta[property="og:description"]').attr("content") || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return d ? `${d[3]}-${d[2]}-${d[1]}` : null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Números de edições noturnas cujo lastmod do sitemap cai perto da semana (a data real é confirmada em cada página). */
export async function candidatasNight(inicio: string, fim: string): Promise<number[]> {
  const res = await fetch("https://thenewscc.beehiiv.com/sitemap.xml", { headers: cab });
  if (!res.ok) throw new Error(`HTTP ${res.status} no sitemap`);
  const xml = await res.text();
  const lim = (iso: string, n: number) => {
    const d = new Date(`${iso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const de = lim(inicio, -2);
  const ate = lim(fim, 4);
  const achados: number[] = [];
  for (const m of xml.matchAll(/<loc>[^<]*\/p\/night-(\d+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})/g)) {
    if (m[2] >= de && m[2] <= ate) achados.push(Number(m[1]));
  }
  return achados;
}

/** Edições noturnas publicadas entre `inicio` e `fim` (inclusive). */
export async function buscarNights(inicio: string, fim: string): Promise<Edicao[]> {
  const nums = await candidatasNight(inicio, fim);
  const saida: Edicao[] = [];
  for (const [i, n] of nums.entries()) {
    if (i > 0) await sleep(800);
    const link = urlNight(n);
    const res = await fetch(link, { headers: cab });
    if (!res.ok) {
      console.error(`night-${n}: HTTP ${res.status}`);
      continue;
    }
    const html = await res.text();
    const data = dataDaNight(html);
    if (!data || data < inicio || data > fim) continue;
    const ed = parseNight(html, data, link);
    if (ed) saida.push(ed);
  }
  return saida;
}
