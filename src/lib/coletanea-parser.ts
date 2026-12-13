import { Marked, type Token, type Tokens } from "marked";
import { normalizar, resolverTituloTopico, slugificar, topicoPorSlug } from "./topicos";

export type LinkMd = { texto: string; href: string };

export type ItemTop = {
  titulo: string;
  texto: string;
  links: LinkMd[];
  html: string;
};

export type ItemTopico = {
  /** Título curto do item: o negrito de abertura, se houver; senão a primeira frase. */
  titulo: string;
  html: string;
  links: LinkMd[];
};

export type SecaoTopico = {
  /** Parágrafo de contexto (html), ou null quando não foi escrito. */
  panorama: string | null;
  itens: ItemTopico[];
};

export type SecaoGenerica = { titulo: string; id: string; html: string };

export type ColetaneaEstruturada = {
  top10: ItemTop[];
  topicos: Record<string, SecaoTopico | undefined>;
  /** Seções "##" além de "Top 10" e "Por tema" (Temas recorrentes, Para você...), na ordem do arquivo. */
  secoes: SecaoGenerica[];
  /** Títulos "##" encontrados, na ordem do arquivo. */
  titulosH2: string[];
  /** Títulos "###" de "Por tema" que não correspondem a nenhum tópico. */
  topicosDesconhecidos: string[];
  /** "###" aceitos só por aproximação (ex.: "Mundo" em vez de "Geopolítica e mundo"). */
  titulosAproximados: { encontrado: string; esperado: string }[];
  /** Itens de lista em "Por tema" sem nenhum link. */
  itensSemLink: { topico: string; titulo: string }[];
};

const HREF_EXTERNO = /^https?:\/\//i;
const COMENTARIO = /^\s*<!--[\s\S]*-->\s*$/;

function escaparAttr(s: string): string {
  return s.replace(/&(?!(?:amp|lt|gt|quot|#\d+);)/g, "&amp;").replace(/"/g, "&quot;");
}

function semTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Renderizador do site: links externos em nova aba e ids nos títulos (âncoras). */
export const marked = new Marked({
  renderer: {
    link({ href, title, tokens }) {
      const texto = this.parser.parseInline(tokens);
      const t = title ? ` title="${escaparAttr(title)}"` : "";
      const externo = HREF_EXTERNO.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${escaparAttr(href)}"${t}${externo}>${texto}</a>`;
    },
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const plano = semTags(html);
      // Em "Por tema", o id do "###" é o slug do tópico (estável: /resumos/<semana>#politica).
      const id = (depth === 3 ? resolverTituloTopico(plano)?.topico.slug : undefined) ?? slugificar(plano);
      return `<h${depth}${id ? ` id="${id}"` : ""}>${html}</h${depth}>\n`;
    },
  },
});

/** Markdown inteiro -> html (síncrono). */
export function renderizar(markdown: string): string {
  return marked.parse(markdown, { async: false });
}

/** Texto sem formatação. Os links são ignorados: "Leia na edição de..." não faz parte do resumo. */
function textoPlano(tokens: Token[] | undefined): string {
  if (!tokens) return "";
  let saida = "";
  for (const t of tokens) {
    if (t.type === "link") continue;
    if ("tokens" in t && Array.isArray(t.tokens) && t.tokens.length) saida += textoPlano(t.tokens);
    else if (t.type === "br") saida += " ";
    else if ("text" in t && typeof t.text === "string") saida += semTags(t.text);
  }
  return saida;
}

function textoLink(l: Tokens.Link): string {
  return l.tokens.map((t) => ("text" in t && typeof t.text === "string" ? semTags(t.text) : t.raw)).join("");
}

function linksDe(tokens: Token[]): LinkMd[] {
  const links: LinkMd[] = [];
  marked.walkTokens(tokens, (t) => {
    if (t.type === "link") {
      const l = t as Tokens.Link;
      links.push({ texto: textoLink(l), href: l.href });
    }
  });
  return links;
}

function limparFim(s: string): string {
  return s
    .replace(/[\s(]+$/, "")
    .replace(/\s+(?:e|ou|e na|e no|na|no|em)$/i, "")
    .replace(/[\s(]+$/, "")
    .trim();
}

/** Tokens inline do item de lista (desembrulha text/paragraph). */
function inlineDoItem(item: Tokens.ListItem): Token[] {
  return item.tokens.flatMap((t) =>
    (t.type === "text" || t.type === "paragraph") && "tokens" in t && Array.isArray(t.tokens) ? t.tokens : [t],
  );
}

function primeiroNegrito(inline: Token[]): { indice: number; texto: string } | null {
  const indice = inline.findIndex((t) => !(t.type === "text" && String(t.raw).trim() === ""));
  if (indice < 0 || inline[indice].type !== "strong") return null;
  const texto = textoPlano((inline[indice] as Tokens.Strong).tokens).trim();
  return texto ? { indice, texto } : null;
}

function primeiraFrase(texto: string, max = 150): string {
  const limpo = texto.replace(/\s+/g, " ").trim();
  const m = limpo.match(/^.+?[.!?](?=\s|$)/);
  const frase = m ? m[0] : limpo;
  if (frase.length <= max) return frase;
  return `${frase.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

const semPontoFinal = (s: string) => s.replace(/[.:]+$/, "");

function itemTop(item: Tokens.ListItem): ItemTop {
  const inline = inlineDoItem(item);
  const negrito = primeiroNegrito(inline);
  const corpo = negrito ? inline.filter((_, i) => i !== negrito.indice) : inline;
  const texto = limparFim(textoPlano(corpo).replace(/\s+/g, " ").replace(/^[.:]\s*/, "").trim());
  return {
    titulo: semPontoFinal(negrito?.texto ?? primeiraFrase(texto)),
    texto,
    links: linksDe(item.tokens),
    html: marked.parser(item.tokens),
  };
}

function itemTopico(item: Tokens.ListItem): ItemTopico {
  const inline = inlineDoItem(item);
  const negrito = primeiroNegrito(inline);
  const texto = textoPlano(inline).replace(/\s+/g, " ").trim();
  return {
    titulo: semPontoFinal(negrito?.texto ?? primeiraFrase(texto)),
    html: marked.parser(item.tokens),
    links: linksDe(item.tokens),
  };
}

type Bloco = { titulo: string; tokens: Token[] };

/** Divide os tokens a cada heading da profundidade dada. O que vem antes do primeiro heading é descartado. */
function dividirPorHeading(tokens: Token[], profundidade: number): Bloco[] {
  const blocos: Bloco[] = [];
  let atual: Bloco | null = null;
  for (const t of tokens) {
    if (t.type === "heading" && (t as Tokens.Heading).depth === profundidade) {
      atual = { titulo: textoPlano((t as Tokens.Heading).tokens).trim(), tokens: [] };
      blocos.push(atual);
    } else if (atual) {
      atual.tokens.push(t);
    }
  }
  return blocos;
}

const ehComentario = (t: Token) => t.type === "html" && COMENTARIO.test(t.raw);

function secaoTopico(tokens: Token[]): SecaoTopico {
  const paragrafos: Token[] = [];
  const itens: ItemTopico[] = [];
  for (const t of tokens) {
    if (t.type === "list") itens.push(...(t as Tokens.List).items.map(itemTopico));
    else if (t.type === "paragraph" && itens.length === 0) paragrafos.push(t);
  }
  return { panorama: paragrafos.length ? marked.parser(paragrafos).trim() : null, itens };
}

/**
 * Lê o markdown de uma coletânea (sem frontmatter) e devolve as partes estruturadas.
 * Tolera seções ausentes, comentários HTML e títulos fora do padrão: nunca lança por causa do conteúdo.
 */
export function parseColetanea(markdown: string): ColetaneaEstruturada {
  const saida: ColetaneaEstruturada = {
    top10: [],
    topicos: {},
    secoes: [],
    titulosH2: [],
    topicosDesconhecidos: [],
    titulosAproximados: [],
    itensSemLink: [],
  };
  let tokens: Token[];
  try {
    tokens = marked.lexer(markdown);
  } catch {
    return saida;
  }

  for (const bloco of dividirPorHeading(tokens, 2)) {
    saida.titulosH2.push(bloco.titulo);
    const chave = normalizar(bloco.titulo);

    if (chave.startsWith("top ")) {
      for (const t of bloco.tokens) {
        if (t.type === "list") saida.top10.push(...(t as Tokens.List).items.map(itemTop));
      }
    } else if (chave === "por tema") {
      for (const sub of dividirPorHeading(bloco.tokens, 3)) {
        const r = resolverTituloTopico(sub.titulo);
        if (!r) {
          saida.topicosDesconhecidos.push(sub.titulo);
          continue;
        }
        if (!r.exato) saida.titulosAproximados.push({ encontrado: sub.titulo, esperado: r.topico.titulo });
        const nova = secaoTopico(sub.tokens);
        for (const item of nova.itens) {
          if (!item.links.length) saida.itensSemLink.push({ topico: r.topico.titulo, titulo: item.titulo });
        }
        const existente = saida.topicos[r.topico.slug];
        saida.topicos[r.topico.slug] = existente
          ? { panorama: existente.panorama ?? nova.panorama, itens: [...existente.itens, ...nova.itens] }
          : nova;
      }
    } else {
      const html = marked.parser(bloco.tokens.filter((t) => !ehComentario(t))).trim();
      saida.secoes.push({ titulo: bloco.titulo, id: slugificar(bloco.titulo), html });
    }
  }
  return saida;
}

export type ItemIndice = { id: string; rotulo: string };

/**
 * Índice (sumário) de uma coletânea, na ordem de leitura: Top 10, cada tópico de "Por tema"
 * e as demais seções "##". Os ids são os mesmos que o renderizador coloca nos títulos.
 * Seções ausentes ficam de fora.
 */
export function indiceColetanea(e: ColetaneaEstruturada): ItemIndice[] {
  const itens: ItemIndice[] = [];
  const top = e.titulosH2.find((t) => normalizar(t).startsWith("top "));
  if (top && slugificar(top)) itens.push({ id: slugificar(top), rotulo: top });
  for (const slug of Object.keys(e.topicos)) {
    const t = topicoPorSlug(slug);
    if (t) itens.push({ id: t.slug, rotulo: t.titulo });
  }
  for (const s of e.secoes) {
    if (s.id) itens.push({ id: s.id, rotulo: s.titulo });
  }
  return itens;
}
