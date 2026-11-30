import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";

export type ImagemHistoria = {
  url: string;
  alt?: string;
  /** Legenda de crédito ("Imagem: Fulano | Agência"), sem os parênteses. */
  credito?: string;
};
export type Secao = { categoria: string; manchete: string; texto: string; imagens: ImagemHistoria[] };
export type Edicao = {
  data: string; // AAAA-MM-DD
  fonte: "the-news";
  titulo: string;
  link: string;
  secoes: Secao[];
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleGeneratedWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36".replace(
    "AppleGeneratedWebKit",
    "AppleWebKit",
  );

const BASE = "https://thenewscc.beehiiv.com/p";
const SKIP_EXATO = new Set([
  "OPINIÃO DO LEITOR",
  "QUEM SOMOS",
  "PROGRAMA DE INDICAÇÃO",
  "PERGUNTA DO TIME",
]);
/** Imagens que nunca são de notícia: tracking, cabeçalho, rodapé, enquete e criativos de patrocinadores. */
const IMAGEM_IGNORADA =
  /pixel|testeswaffle|\{\{|capas?[_-]newsletter|capa-thenews|rodape|termometro|magalu|kto|banner|gemini_generated|PI_20\d\d|comfort_gif|btg_pactual|cacau|iplace|hoomy|motorola|\bncl\b/i;
const HOST_IMAGEM = /^https:\/\/media\.beehiiv\.com\//;
const LEGENDA = /^\(?\s*(Imagem|Foto|Crédito|Fonte da imagem)\s*:/i;
const EDICAO_IGNORADA = /OFFERTINHAS|BRANDLIFT|MKT/i;

export function urlEdicao(data: string): string {
  const [a, m, d] = data.split("-");
  return `${BASE}/${d}-${m}-${a}`;
}

const norm = (s: string) => s.replace(/[\s ]+/g, " ").trim();

function pularCategoria(cat: string): boolean {
  const c = cat.toUpperCase();
  return c.startsWith("APRESENTADO POR") || SKIP_EXATO.has(c);
}

export function parseEdicao(html: string, data: string, link: string): Edicao | null {
  const $ = cheerio.load(html);
  const titulo = norm(
    $('meta[property="og:title"]').attr("content") || $("title").text() || "",
  );
  if (EDICAO_IGNORADA.test(titulo) || EDICAO_IGNORADA.test(link)) return null;

  $("style, script, noscript").remove();
  const root = $("#content-blocks").first();
  const secoes: Secao[] = [];

  let categoria = "ABERTURA";
  let skip = false;
  type Rascunho = { categoria: string; manchete: string; partes: string[]; imagens: ImagemHistoria[] };
  let atual: Rascunho | null = null;
  const novo = (): Rascunho => ({ categoria, manchete: "", partes: [], imagens: [] });

  const fechar = () => {
    if (atual && (atual.manchete || atual.partes.length)) {
      secoes.push({
        categoria: atual.categoria,
        manchete: atual.manchete,
        texto: atual.partes.join("\n\n"),
        imagens: atual.imagens,
      });
    }
    atual = null;
  };

  const textoBloco = (el: cheerio.Cheerio<AnyNode>): string[] => {
    const blocos: string[] = [];
    const seletor = "p, li, h2, h3, h4, h5, blockquote";
    const itens = el.find(seletor).addBack(seletor).toArray();
    if (!itens.length) {
      const t = norm(el.text());
      return t ? [t] : [];
    }
    for (const it of itens) {
      const $it = $(it);
      // evita duplicar: pula se tem descendente que também casa
      if ($it.find(seletor).length) continue;
      const t = norm($it.text());
      if (!t) continue;
      blocos.push((it as Element).tagName === "li" ? `• ${t}` : t);
    }
    return blocos;
  };

  const limparLegenda = (t: string) => norm(t).replace(/^\(\s*/, "").replace(/\s*\)$/, "");

  /** Imagens de notícia do bloco (só em histórias com manchete; nunca ABERTURA/QUICK TAKES nem patrocinadores). */
  const imagensDoBloco = (el: cheerio.Cheerio<AnyNode>) => {
    if (!atual || !atual.manchete || /^(ABERTURA|QUICK TAKES)$/i.test(atual.categoria)) return;
    const alvo = atual;
    el.find("img").each((_, img) => {
      const src = ($(img).attr("src") || "").trim().replace(/&amp;/g, "&");
      if (!HOST_IMAGEM.test(src) || IMAGEM_IGNORADA.test(src) || !/\/uploads\/asset\/file\//.test(src)) return;
      if ($(img).closest("a[href]").length) return; // imagem com link externo = criativo
      const w = Number($(img).attr("width") || 0);
      if (w && w <= 5) return;
      if (alvo.imagens.some((i) => i.url === src)) return;
      const alt = norm($(img).attr("alt") || "");
      alvo.imagens.push({ url: src, ...(LEGENDA.test(alt) ? { credito: limparLegenda(alt) } : {}) });
    });
  };

  root.children().each((_, node) => {
    const el = $(node);
    const h6 = el.find("h6").addBack("h6").first();
    const h1 = el.find("h1").addBack("h1").first();

    if (h6.length) {
      fechar();
      categoria = norm(h6.text());
      skip = pularCategoria(categoria);
      if (!skip) {
        atual = novo();
        if (/^QUICK TAKES$/i.test(categoria)) atual.manchete = "Quick takes";
      }
      // h6 e h1 podem estar no mesmo bloco
      if (!h1.length) return;
    }
    if (h1.length) {
      if (skip) return;
      if (!h6.length && atual && (atual.manchete && !/^Quick takes$/.test(atual.manchete))) {
        fechar();
      }
      if (!atual) atual = novo();
      if (atual.manchete && atual.manchete !== "Quick takes") {
        fechar();
        atual = novo();
      }
      if (!atual.manchete || atual.manchete === "Quick takes") {
        if (atual.manchete !== "Quick takes") atual.manchete = norm(h1.text());
      }
      imagensDoBloco(el);
      return;
    }
    if (skip) return;
    if (!atual) atual = novo();
    imagensDoBloco(el);
    for (const t of textoBloco(el)) {
      if (/^…+\.?$|Registre seu Streak|^Compartilhe essa notícia|^(SEGUNDA|TERÇA|QUARTA|QUINTA|SEXTA|SÁBADO|DOMINGO)-?(FEIRA)?, \d/i.test(t)) continue;
      if (LEGENDA.test(t)) {
        const ultima = atual.imagens[atual.imagens.length - 1];
        if (ultima && !ultima.credito) ultima.credito = limparLegenda(t);
        continue;
      }
      atual.partes.push(t);
    }
  });
  fechar();

  const tituloFinal = /^\d{2}\/\d{2}\/\d{4}$/.test(titulo) ? `The News — ${titulo}` : titulo;
  return { data, fonte: "the-news", titulo: tituloFinal, link, secoes: secoes.filter((s) => s.texto || s.manchete) };
}

export async function buscarEdicao(data: string): Promise<Edicao | null> {
  const link = urlEdicao(data);
  const res = await fetch(link, {
    headers: { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9", Accept: "text/html" },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${link}`);
  return parseEdicao(await res.text(), data, link);
}
