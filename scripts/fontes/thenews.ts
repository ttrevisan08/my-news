import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";

export type Secao = { categoria: string; manchete: string; texto: string };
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
  let atual: { categoria: string; manchete: string; partes: string[] } | null = null;

  const fechar = () => {
    if (atual && (atual.manchete || atual.partes.length)) {
      secoes.push({
        categoria: atual.categoria,
        manchete: atual.manchete,
        texto: atual.partes.join("\n\n"),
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

  root.children().each((_, node) => {
    const el = $(node);
    const h6 = el.find("h6").addBack("h6").first();
    const h1 = el.find("h1").addBack("h1").first();

    if (h6.length) {
      fechar();
      categoria = norm(h6.text());
      skip = pularCategoria(categoria);
      if (!skip) {
        atual = { categoria, manchete: "", partes: [] };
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
      if (!atual) atual = { categoria, manchete: "", partes: [] };
      if (atual.manchete && atual.manchete !== "Quick takes") {
        fechar();
        atual = { categoria, manchete: "", partes: [] };
      }
      if (!atual.manchete || atual.manchete === "Quick takes") {
        if (atual.manchete !== "Quick takes") atual.manchete = norm(h1.text());
      }
      return;
    }
    if (skip) return;
    if (!atual) atual = { categoria, manchete: "", partes: [] };
    for (const t of textoBloco(el)) {
      if (/^…+\.?$|Registre seu Streak|^Compartilhe essa notícia|^(SEGUNDA|TERÇA|QUARTA|QUINTA|SEXTA|SÁBADO|DOMINGO)-?(FEIRA)?, \d/i.test(t)) continue;
      if (/^\(?\s*Imagem:/i.test(t) || /^\(?\s*(Foto|Crédito|Fonte da imagem):/i.test(t)) continue;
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
