import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { tipoDaImagem, type TipoImagem } from "../../src/lib/imagem";

export type ImagemHistoria = {
  url: string;
  alt?: string;
  /** Legenda de crédito ("Imagem: Fulano | Agência"), sem os parênteses. */
  credito?: string;
  /** "grafico" = gráfico/infográfico/dados (a interface nunca corta); "foto" = fotografia. */
  tipo?: TipoImagem;
};
export type Secao = {
  categoria: string;
  manchete: string;
  texto: string;
  imagens: ImagemHistoria[];
  /** Link da matéria original, quando cada história tem o seu (Al Jazeera, TechCrunch, Quanta). Sem ele vale o link da edição. */
  link?: string;
};
export type Edicao = {
  data: string; // AAAA-MM-DD
  fonte: "the-news" | "the-news-night" | "al-jazeera" | "techcrunch" | "quanta";
  titulo: string;
  link: string;
  secoes: Secao[];
};

export const UA =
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
  "RECADO DO TIME",
  "DESAFIO DO DIA",
]);
/**
 * Nomes de arquivo que nunca são de notícia: tracking, cabeçalho, rodapé, enquete e criativos de patrocinadores.
 * Comparado só com o NOME do arquivo (não com a URL inteira, que tem ids aleatórios).
 */
const ARQUIVO_IGNORADO =
  /pixel|testeswaffle|\{\{|capas?[_-]newsletter|capa-thenews|rodape|termometro|gemini_generated|PI_20\d\d|comfort_gif|btg_pactual|cacau|iplace|hoomy|motorola|banner|streak|(^|[^a-z0-9])(magalu|kto|ncl|deel)([^a-z0-9]|$)/i;
/**
 * Um link em volta da imagem só desqualifica quando parece anúncio: parâmetros de campanha/afiliado
 * ou domínios de patrocinadores/formulários. Gráfico editorial com link para a fonte continua valendo.
 */
const LINK_PATROCINADO =
  /[?&](utm_[a-z]+|partner_id|cid|aff[a-z_]*|gclid|fbclid)=|magazineluiza|iplace\.com|ncl\.com|hoomy\.com|openenglish|deel\.com|motorola\.com|lovable\.app|typeform\.com|\/\/(?:[a-z0-9-]+\.)?(?:thenews\.com\.br|beehiiv\.com)\/(?:subscribe|upgrade|referral)/i;
const HOST_IMAGEM = /^https:\/\/media\.beehiiv\.com\//;
export const LEGENDA = /^\(?\s*(Imagem|Foto|Crédito|Fonte da imagem)\s*:/i;
const EDICAO_IGNORADA = /OFFERTINHAS|BRANDLIFT|MKT/i;

/** Seção de encerramento: a foto é editorial mesmo sem manchete. */
const FICOU_ATE_AQUI = /^PARA QUEM FICOU AT[ÉE] AQUI$/i;

export const limparLegendaTexto = (t: string) => norm(t).replace(/^\(\s*/, "").replace(/\s*\)$/, "");

/** Define `tipo` (foto/gráfico) para as imagens de uma história já completa (o crédito pode chegar depois da imagem). */
export const classificarImagensHistoria = (imgs: ImagemHistoria[]): ImagemHistoria[] =>
  imgs.map((im, i) => ({ ...im, tipo: tipoDaImagem(im, i) }));

/**
 * Imagens editoriais de um bloco: só do CDN do Beehiiv (`/uploads/asset/file/`), sem pixels, capas, rodapé,
 * enquete nem criativos de patrocinador. Imagem dentro de link só é descartada se o link parecer anúncio.
 */
export function imagensEditoriais($: cheerio.CheerioAPI, el: cheerio.Cheerio<AnyNode>): ImagemHistoria[] {
  const saida: ImagemHistoria[] = [];
  el.find("img").each((_, img) => {
    const src = ($(img).attr("src") || "").trim().replace(/&amp;/g, "&");
    if (!HOST_IMAGEM.test(src) || !/\/uploads\/asset\/file\//.test(src)) return;
    const arquivo = decodeURIComponent(src.split("?")[0].split("/").pop() || "");
    if (ARQUIVO_IGNORADO.test(arquivo)) return;
    const href = $(img).closest("a[href]").attr("href") || "";
    if (href && LINK_PATROCINADO.test(href)) return; // criativo de patrocinador
    const w = Number($(img).attr("width") || 0);
    if (w && w <= 5) return;
    if (saida.some((i) => i.url === src)) return;
    const alt = norm($(img).attr("alt") || "");
    saida.push({ url: src, ...(LEGENDA.test(alt) ? { credito: limparLegendaTexto(alt) } : {}) });
  });
  return saida;
}

export function urlEdicao(data: string): string {
  const [a, m, d] = data.split("-");
  return `${BASE}/${d}-${m}-${a}`;
}

export const norm = (s: string) => s.replace(/[\s ]+/g, " ").trim();

function pularCategoria(cat: string): boolean {
  const c = cat.toUpperCase();
  return c.startsWith("APRESENTADO POR") || c.startsWith("GIVEAWAY") || SKIP_EXATO.has(c);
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
        manchete: atual.manchete || (FICOU_ATE_AQUI.test(atual.categoria) ? "Para quem ficou até aqui" : ""),
        texto: atual.partes.join("\n\n"),
        imagens: classificarImagens(atual.imagens),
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

  const limparLegenda = limparLegendaTexto;
  /** Imagens de notícia do bloco (só em histórias com manchete; nunca ABERTURA/QUICK TAKES nem patrocinadores). */
  const imagensDoBloco = (el: cheerio.Cheerio<AnyNode>) => {
    if (!atual || (!atual.manchete && !FICOU_ATE_AQUI.test(atual.categoria)) || /^(ABERTURA|QUICK TAKES)$/i.test(atual.categoria)) return;
    const alvo = atual;
    for (const im of imagensEditoriais($, el)) {
      if (!alvo.imagens.some((i) => i.url === im.url)) alvo.imagens.push(im);
    }
  };
  /** Define `tipo` quando a história está completa (o crédito pode chegar depois da imagem). */
  const classificarImagens = classificarImagensHistoria;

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
