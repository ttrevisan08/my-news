/**
 * Valida uma coletânea contra o template e confere as categorias das edições da semana.
 *
 * Uso: npx tsx scripts/verificar-coletanea.ts content/coletaneas/AAAA-MM-DD.md   (ou: npm run verificar -- <arquivo>)
 * Sem argumento, verifica o arquivo mais recente de content/coletaneas/.
 * Sai com código 1 se houver ERRO; AVISO e INFO não reprovam.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parseColetanea } from "../src/lib/coletanea-parser";
import type { Edicao } from "../src/lib/conteudo";
import { categoriasNaoMapeadas, edicoesDaSemana } from "../src/lib/semana";
import { normalizar, TODOS_TOPICOS } from "../src/lib/topicos";
import { TOPICO_FALLBACK } from "../src/config/topicos";
import { mesmoTema, rotuloTema, temaPrincipal } from "../src/lib/temas";

/** Teto de itens de "Geopolítica e mundo" por coletânea (The News + Al Jazeera juntos): acima disso é ERRO. */
export const LIMITE_GEOPOLITICA = 6;
/** Mais que isso de itens do Al Jazeera em Geopolítica e mundo gera AVISO (a regra é 2 a 4). */
export const MAX_AL_JAZEERA_GEOPOLITICA = 4;
/** Tópicos que não são foco do leitor (Tecnologia e IA, Negócios) com mais itens que isso geram AVISO. */
export const LIMITE_ALTO_OUTROS = 10;
/** "Economia e política" é uma seção compacta: acima disso gera AVISO. */
export const LIMITE_ECONOMIA_POLITICA = 8;
const TOPICOS_SEM_TETO = new Set(["tecnologia", "negocios"]);

const SECOES_OBRIGATORIAS = [
  "Top 10 da semana",
  "Por tema",
  "Temas recorrentes",
  "Para você",
  "Em alta no X",
  "Para acompanhar na próxima semana",
];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const erros: string[] = [];
const avisos: string[] = [];
const infos: string[] = [];

function arquivoAlvo(): string {
  const arg = process.argv.slice(2).find((a) => !a.startsWith("-"));
  if (arg) return arg;
  const dir = path.join("content", "coletaneas");
  const ultimo = readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.md$/.test(n)).sort().pop();
  if (!ultimo) throw new Error("Nenhuma coletânea encontrada em content/coletaneas/");
  return path.join(dir, ultimo);
}

function lerEdicoes(): Edicao[] {
  const dir = path.join("data", "edicoes");
  try {
    return readdirSync(dir)
      .filter((n) => n.endsWith(".json"))
      .map((n) => JSON.parse(readFileSync(path.join(dir, n), "utf8")) as Edicao);
  } catch {
    return [];
  }
}

const arquivo = arquivoAlvo();
const { data, content } = matter(readFileSync(arquivo, "utf8"));

// Frontmatter
const semana = String(data.semana ?? "");
if (!ISO.test(semana)) erros.push(`frontmatter: "semana" ausente ou fora do formato AAAA-MM-DD (${semana || "vazio"}).`);
else {
  if (path.basename(arquivo, ".md") !== semana) erros.push(`frontmatter: "semana" (${semana}) difere do nome do arquivo.`);
  if (new Date(`${semana}T12:00:00Z`).getUTCDay() !== 0) erros.push(`frontmatter: ${semana} não é domingo.`);
}
for (const campo of ["titulo", "resumo", "geradoEm"]) {
  const v = String(data[campo] ?? "");
  if (!v || /^(AAAA|Título curto|Uma frase)/.test(v)) erros.push(`frontmatter: "${campo}" ausente ou ainda com o texto do template.`);
}
if (!Number(data.edicoes)) erros.push('frontmatter: "edicoes" deve ser o número de edições usadas (> 0).');

// Estrutura
const est = parseColetanea(content);
const h2 = new Set(est.titulosH2.map(normalizar));
for (const s of SECOES_OBRIGATORIAS) {
  if (!h2.has(normalizar(s))) erros.push(`seção obrigatória ausente: "## ${s}".`);
}
const ordem = SECOES_OBRIGATORIAS.map((s) => est.titulosH2.findIndex((t) => normalizar(t) === normalizar(s)));
if (ordem.every((i) => i >= 0) && ordem.some((v, i) => i > 0 && v < ordem[i - 1])) {
  avisos.push("as seções \"##\" não estão na ordem do template.");
}

export const ITENS_TOP = 10;
if (est.top10.length !== ITENS_TOP) erros.push(`"Top 10 da semana" tem ${est.top10.length} itens (esperado: exatamente ${ITENS_TOP}).`);
est.top10.forEach((t, i) => {
  if (!t.links.length) erros.push(`Top 10, item ${i + 1} ("${t.titulo}"): sem link para a edição.`);
  if (!t.texto) avisos.push(`Top 10, item ${i + 1}: sem texto além do título em negrito.`);
});
{
  const vistos = new Map<string, number>();
  est.top10.forEach((t, i) => {
    const k = normalizar(t.titulo);
    const antes = vistos.get(k);
    if (antes !== undefined) erros.push(`Top 10: itens ${antes + 1} e ${i + 1} repetem o título "${t.titulo}".`);
    else vistos.set(k, i);
  });
}

for (const t of est.topicosDesconhecidos) {
  erros.push(`"### ${t}" em "Por tema" não corresponde a nenhum tópico. Use o título exato de src/config/topicos.ts.`);
}
for (const a of est.titulosAproximados) {
  avisos.push(`"### ${a.encontrado}" foi aceito por aproximação; use o título exato "${a.esperado}".`);
}
for (const i of est.itensSemLink) erros.push(`${i.topico}: item sem link ("${i.titulo}").`);

// Regra de idioma: itens de fontes em inglês ficam em inglês (sem tradução). Heurística: palavras muito comuns do português.
const HOST_EN = /^https?:\/\/(www\.)?(aljazeera\.com|techcrunch\.com|quantamagazine\.org)\//i;
const PALAVRAS_PT = /\b(que|não|uma|para|com|sobre|você|dos|das|pelo|pela|foi|são|está|mais|ao|em um|do|da)\b/gi;
for (const [slug, sec] of Object.entries(est.topicos)) {
  for (const it of sec?.itens ?? []) {
    if (!it.links.some((l) => HOST_EN.test(l.href))) continue;
    const texto = `${it.titulo} ${it.html.replace(/<[^>]+>/g, " ")}`;
    if ((texto.match(PALAVRAS_PT) ?? []).length >= 3) {
      avisos.push(`${slug}: item de fonte em inglês parece estar em português ("${it.titulo}"); mantenha o original em inglês, sem tradução.`);
    }
  }
}

const comConteudo = TODOS_TOPICOS.filter((t) => est.topicos[t.slug]);
if (comConteudo.length === 0 && h2.has("por tema")) erros.push('"Por tema" não tem nenhum tópico.');
for (const t of comConteudo) {
  const s = est.topicos[t.slug];
  if (!s) continue;
  if (!s.panorama) avisos.push(`${t.titulo}: falta o parágrafo de Panorama antes da lista.`);
  else if (s.panorama.replace(/<[^>]+>/g, "").length > 600) avisos.push(`${t.titulo}: Panorama muito longo (use 1 a 3 frases).`);
  if (!s.itens.length) erros.push(`${t.titulo}: sem itens (omita o tópico se não houve notícia).`);
  if (t.slug === "economia-politica" && s.itens.length > LIMITE_ECONOMIA_POLITICA) {
    avisos.push(`${t.titulo}: ${s.itens.length} itens; a seção é compacta (máximo ~${LIMITE_ECONOMIA_POLITICA}, itens curtos, sem temas repetidos).`);
  }
  if (t.slug !== "geopolitica" && t.slug !== "economia-politica" && !TOPICOS_SEM_TETO.has(t.slug) && s.itens.length > LIMITE_ALTO_OUTROS) {
    avisos.push(`${t.titulo}: ${s.itens.length} itens (mais de ${LIMITE_ALTO_OUTROS}); só Tecnologia e IA e Negócios devem ser maiores que a média. Considere consolidar.`);
  }
}

// Geopolítica e mundo: teto de itens, 1 por tema/conflito/país e fonte em inglês como complemento (ver ROTINA.md)
const geo = est.topicos.geopolitica;
if (geo?.itens.length) {
  const itens = geo.itens.map((it) => ({
    titulo: it.titulo,
    texto: `${it.titulo}. ${it.html.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ")}`,
    alJazeera: it.links.some((l) => /^https?:\/\/(www\.)?aljazeera\.com\//i.test(l.href)),
  }));
  if (itens.length > LIMITE_GEOPOLITICA) {
    erros.push(`Geopolítica e mundo: ${itens.length} itens (máximo ${LIMITE_GEOPOLITICA}, The News + Al Jazeera juntos). Consolide atualizações do mesmo conflito e corte o que tem pouco impacto global.`);
  }
  for (let i = 0; i < itens.length; i++) {
    for (let j = i + 1; j < itens.length; j++) {
      if (!mesmoTema(itens[i].texto, itens[j].texto)) continue;
      const tema = temaPrincipal(itens[i].texto);
      erros.push(
        `Geopolítica e mundo: itens repetem o tema${tema ? ` "${rotuloTema(tema)}"` : ""}: "${itens[i].titulo}" e "${itens[j].titulo}". Máximo 1 item por tema/conflito/país: junte-os em um só.`,
      );
    }
  }
  const nAj = itens.filter((i) => i.alJazeera).length;
  if (nAj > MAX_AL_JAZEERA_GEOPOLITICA) {
    avisos.push(`Geopolítica e mundo: ${nAj} itens do Al Jazeera (a regra é 2 a ${MAX_AL_JAZEERA_GEOPOLITICA}); deixe o resto para o The News.`);
  }
  if (geo.panorama && geo.panorama.replace(/<[^>]+>/g, "").length > 450) {
    avisos.push("Geopolítica e mundo: Panorama longo; com poucos itens, 1 a 2 frases bastam.");
  }
}

// ---------------------------------------------------------------------------------------------
// Repetição (ver ROTINA.md, "Sem repetição"): mesma matéria, bullets parecidos, Top 10 longo/copiado,
// seções finais que recontam a notícia, tetos por grupo e tamanho total.
// ---------------------------------------------------------------------------------------------

/** Tetos de itens por grupo de "Por tema" (acima: AVISO; Geopolítica já é ERRO acima). */
export const TETOS_GRUPO: Record<string, number> = {
  geopolitica: LIMITE_GEOPOLITICA,
  tecnologia: 10,
  negocios: 10,
  brasil: 6,
  "economia-politica": LIMITE_ECONOMIA_POLITICA,
  "ciencia-saude": 7,
  educacao: 4,
  cultura: 5,
};
export const LIMITE_PALAVRAS_TOTAL = 3300;
/** Top 10: AVISO acima de 25 palavras de texto (sem título e links), ERRO acima de 35. */
export const TOP_AVISO_PALAVRAS = 25;
export const TOP_ERRO_PALAVRAS = 35;
/** Máximo de palavras (depois do nome/título) de cada seção final. */
export const LIMITE_PALAVRAS_SECAO: Record<string, number> = {
  "temas recorrentes": 25,
  "para voce": 45,
  "em alta no x": 40,
  "para acompanhar na proxima semana": 30,
};
/** Similaridade (cosseno com pesos IDF) entre dois bullets/itens: AVISO a partir de SIM_AVISO, ERRO a partir de SIM_ERRO. */
export const SIM_AVISO = 0.4;
export const SIM_ERRO = 0.85;
/** Item do Top 10 vs bullet de "Por tema": AVISO se a fração do texto do Top 10 contida no bullet passar disso (quase copiado). */
export const COPIA_TOP_AVISO = 0.7;
/** Item de seção final vs Top 10/Por tema: AVISO se esta fração do texto (depois do nome) estiver contida em uma única notícia... */
export const RECONTA_CORPO = 0.4;
/** Em "Temas recorrentes" o texto deve ser só o padrão da semana, então o limiar é menor. */
export const RECONTA_CORPO_TEMAS = 0.3;
/** ... ou se o título do item (Para você, Em alta no X) já for, em boa parte, o da notícia (e vice-versa, com limiar menor). */
export const RECONTA_TITULO = 0.75;
export const RECONTA_TITULO_INV = 0.6;
/** ... ou se repetir pelo menos este número de valores numéricos (ex.: "R$ 7,4 bilhões") de uma mesma notícia. */
export const RECONTA_NUMEROS = 2;

const PARADAS = new Set(
  (
    "a o as os um uma uns umas de do da dos das no na nos nas ao aos em e ou mas que se por para com sem sobre entre ate " +
    "como mais menos muito muita ja foi sao ser sera era eram tem ter teve tinha pode podem ainda tambem so seu sua seus suas " +
    "ele ela eles elas isso esse essa este esta estao esta esse depois antes quando onde cada todo toda todos todas " +
    "the an and or but of to in on at for with from by is are was were be been it its this that these those as not has have had " +
    "will would can could may more most than into over after before about their his her they them who which what while also " +
    // palavras genéricas que não identificam uma história
    "semana semanas ano anos dia dias mes meses edicao edicoes noite news the ia ai brasil brasileiro brasileira governo " +
    "empresa empresas pais paises nova novo novos novas segundo disse diz dizem ainda vez vezes parte pessoas mil milhao " +
    "milhoes bilhao bilhoes real reais us year week new says said one two first " +
    // verbos/adjetivos de manchete que aparecem em qualquer história
    "recorde recordes bate batem aprova aprovou anuncia lanca cresce cai sobe ganha perde chega vira fica passa segue tenta tentam busca raises raise raised valuation round funding billion million rodada avaliacao"
  ).split(" "),
);

function textoPuro(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&[a-z#0-9]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const contarPalavras = (s: string) => (s.match(/\S+/g) ?? []).length;

type ItemRep = {
  /** "top", "grupo", ou "final". */
  tipo: "top" | "grupo" | "final";
  /** Rótulo legível: "Top 10 #1", "Tecnologia e IA", "Para você"... */
  onde: string;
  titulo: string;
  /** Texto sem o título em negrito e sem links. */
  corpo: string;
  links: string[];
  tokens: Set<string>;
  tokensTitulo: Set<string>;
  tokensCorpo: Set<string>;
  numeros: Set<string>;
};

/** Itens (li) de uma seção "##" genérica a partir do html já renderizado. */
function itensDeSecao(html: string): { titulo: string; corpo: string; links: string[] }[] {
  const saida: { titulo: string; corpo: string; links: string[] }[] = [];
  for (const m of html.matchAll(/<li>([\s\S]*?)<\/li>/g)) {
    const bruto = m[1];
    const links = [...bruto.matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
    const neg = bruto.match(/<strong>([\s\S]*?)<\/strong>/);
    const titulo = neg ? textoPuro(neg[1]) : "";
    let resto = bruto.replace(/<a [^>]*>[\s\S]*?<\/a>/g, " ").replace(/\(\s*\)/g, " ");
    if (neg) resto = resto.replace(neg[0], " ");
    saida.push({ titulo: titulo.replace(/[.:]+$/, ""), corpo: textoPuro(resto).replace(/^[\s—–\-:.]+/, ""), links });
  }
  return saida;
}

const NUM = /\d+(?:[.,]\d+)*/g;
const CONCEITOS: [string, RegExp][] = [
  ["clima", /\b(calor|enchente|chuva|temporal|temporais|alerta vermelho|catastrofe|climatic|el nino|inunda|estiagem|heat ?wave|flood)/],
];
function tokensDe(texto: string): { tokens: Set<string>; numeros: Set<string> } {
  const tokens = new Set<string>();
  const numeros = new Set<string>();
  // datas ("22/12") e anos não identificam a história; números curtos sem separador (12, 22) também não
  // "março" (mês) e "marco" (marco legal) ficam iguais sem acento: separa antes de normalizar
  const n = normalizar(texto.replace(/mar[çÇ]o/g, "mesmarco")).replace(/\d{1,2}\/\d{1,2}(\/\d{2,4})?/g, " ");
  for (const num of n.match(NUM) ?? []) {
    if (/^(19|20)\d\d$/.test(num) || (num.replace(/\D/g, "").length < 3 && !/[.,]/.test(num))) continue;
    const k = num.replace(/[.]/g, ",");
    numeros.add(k);
    tokens.add(`#${k}`);
  }
  // Conceitos: palavras diferentes que contam como a mesma coisa (ajuda quando dois bullets falam do mesmo evento com outros termos).
  for (const [conceito, re] of CONCEITOS) if (re.test(n)) tokens.add(`@${conceito}`);
  for (const w of n.replace(NUM, " ").split(/[^a-z]+/)) {
    if (w.length < 3 || PARADAS.has(w)) continue;
    tokens.add(w.length > 4 ? w.slice(0, 4) : w);
  }
  return { tokens, numeros };
}

function montarItem(tipo: ItemRep["tipo"], onde: string, titulo: string, corpo: string, links: string[]): ItemRep {
  const { tokens, numeros } = tokensDe(`${titulo}. ${corpo}`);
  return { tipo, onde, titulo, corpo, links, tokens, numeros, tokensTitulo: tokensDe(titulo).tokens, tokensCorpo: tokensDe(corpo).tokens };
}

const itensRep: ItemRep[] = [];
est.top10.forEach((t, i) => itensRep.push(montarItem("top", `Top 10 #${i + 1}`, t.titulo, t.texto, t.links.map((l) => l.href))));
for (const t of comConteudo) {
  for (const it of est.topicos[t.slug]?.itens ?? []) {
    const corpo = textoPuro(it.html.replace(/<a [^>]*>[\s\S]*?<\/a>/g, " ").replace(/<strong>[\s\S]*?<\/strong>/, " "));
    itensRep.push({ ...montarItem("grupo", t.titulo, it.titulo, corpo, it.links.map((l) => l.href)), onde: t.titulo });
  }
}
const SECOES_FINAIS = SECOES_OBRIGATORIAS.slice(2);
for (const sec of est.secoes) {
  if (!SECOES_FINAIS.some((s) => normalizar(s) === normalizar(sec.titulo))) continue;
  for (const it of itensDeSecao(sec.html)) {
    itensRep.push(montarItem("final", sec.titulo, it.titulo || it.corpo.split(/\s+/).slice(0, 6).join(" "), it.corpo, it.links));
  }
}

// IDF sobre todos os itens: palavras que aparecem em muitos itens (comuns na semana) pesam pouco.
const df = new Map<string, number>();
for (const it of itensRep) for (const k of it.tokens) df.set(k, (df.get(k) ?? 0) + 1);
const peso = (k: string) => (Math.log((itensRep.length + 1) / ((df.get(k) ?? 0) + 0.5)) + 0.2) * (k.startsWith("#") ? 1.5 : 1);
const normaQuad = (s: Set<string>) => [...s].reduce((a, k) => a + peso(k) ** 2, 0);

/** Cosseno e contenção (fração do peso de `a` presente em `b`), mais os termos em comum. */
function similaridade(a: ItemRep, b: ItemRep) {
  let comum = 0;
  const termos: [string, number][] = [];
  for (const k of a.tokens) {
    if (!b.tokens.has(k)) continue;
    comum += peso(k) ** 2;
    termos.push([k, peso(k)]);
  }
  const na = normaQuad(a.tokens);
  const nb = normaQuad(b.tokens);
  const cos = na && nb ? comum / Math.sqrt(na * nb) : 0;
  const contA = na ? comum / na : 0;
  const numeros = [...a.numeros].filter((n) => b.numeros.has(n));
  const top = termos.sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k]) => k.replace(/^#/, ""));
  return { cos, contA, numeros, termos: top };
}

const dfDe = (itens: ItemRep[]) => {
  const m = new Map<string, number>();
  for (const it of itens) for (const k of it.tokens) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
};

/**
 * Dois itens parecem tratar da mesma história? Conta os termos raros em comum (aparecem em até 3 itens da população
 * comparada: nomes, números, termos específicos), com atenção especial aos que estão nos dois títulos.
 * Regra: 5+ termos raros em comum, ou 2+ termos raros em comum sendo 2+ deles nos dois títulos.
 * (Pares pt × en quase não têm vocabulário comum; só nomes próprios e números os aproximam.)
 */
export const RAROS_MIN = 5;
export const RAROS_TITULO_MIN = 2;
function mesmaHistoria(a: ItemRep, b: ItemRep, df: Map<string, number>) {
  const raros = [...a.tokens].filter((k) => b.tokens.has(k) && (df.get(k) ?? 0) <= 3);
  const titulo = raros.filter((k) => a.tokensTitulo.has(k) && b.tokensTitulo.has(k));
  const parecem =
    raros.length >= RAROS_MIN ||
    (titulo.length >= RAROS_TITULO_MIN && raros.length >= 2) ||
    (titulo.length >= 1 && raros.length >= RAROS_MIN - 1) ||
    // os dois títulos tratam do mesmo assunto (conceito) e há mais um termo raro em comum
    (titulo.some((k) => k.startsWith("@")) && raros.length >= 2);
  return { raros: raros.map((k) => k.replace(/^@/, "assunto:").replace(/^#/, "")), titulo, parecem };
}

const rotuloItem = (it: ItemRep) => `${it.onde}: "${it.titulo}"`;
const fmt = (n: number) => n.toFixed(2);
const DEBUG = process.argv.includes("--debug");

// 1. Mesma matéria / mesmo título em "Por tema"
{
  const grupo = itensRep.filter((i) => i.tipo === "grupo");
  const porLink = new Map<string, ItemRep>();
  const jaPar = new Set<string>();
  const par = (a: ItemRep, b: ItemRep) => `${itensRep.indexOf(a)}|${itensRep.indexOf(b)}`;
  for (const it of grupo) {
    for (const href of it.links) {
      if (!HOST_EN.test(href)) continue; // links de edição do The News são compartilhados entre histórias
      const k = href.replace(/[?#].*$/, "").replace(/\/+$/, "").toLowerCase();
      const antes = porLink.get(k);
      if (antes && antes !== it && !jaPar.has(par(antes, it))) {
        jaPar.add(par(antes, it));
        erros.push(`Mesma matéria em dois bullets de "Por tema" (${href}): ${rotuloItem(antes)} e ${rotuloItem(it)}. Junte em um bullet só, no grupo certo.`);
      } else if (!antes) porLink.set(k, it);
    }
  }
  const porTitulo = new Map<string, ItemRep>();
  for (const it of grupo) {
    const k = normalizar(it.titulo);
    const antes = porTitulo.get(k);
    if (antes && !jaPar.has(par(antes, it))) {
      jaPar.add(par(antes, it));
      erros.push(`Título repetido em "Por tema": ${rotuloItem(antes)} e ${rotuloItem(it)}. Junte em um bullet só.`);
    } else if (!antes) porTitulo.set(k, it);
  }

  // 2. Bullets semelhantes (mesmo grupo ou grupos diferentes)
  const dfGrupo = dfDe(grupo);
  for (let i = 0; i < grupo.length; i++) {
    for (let j = i + 1; j < grupo.length; j++) {
      const a = grupo[i];
      const b = grupo[j];
      if (jaPar.has(par(a, b))) continue;
      const s = similaridade(a, b);
      const p = mesmaHistoria(a, b, dfGrupo);
      if (DEBUG && p.raros.length >= 2) console.log(`  [dbg grupo] cos ${fmt(s.cos)} raros ${p.raros.length} titulo ${p.titulo.length} ${rotuloItem(a)} x ${rotuloItem(b)} | ${p.raros.join(", ")}`);
      const dentro = a.onde === b.onde ? "no mesmo grupo" : "entre grupos";
      if (s.cos >= SIM_ERRO) {
        erros.push(`Bullets quase idênticos ${dentro} em "Por tema" (similaridade ${fmt(s.cos)}): ${rotuloItem(a)} e ${rotuloItem(b)}. Junte em um só.`);
      } else if (p.parecem || s.cos >= SIM_AVISO) {
        avisos.push(`Bullets parecidos ${dentro} em "Por tema" (em comum: ${p.raros.slice(0, 6).join(", ")}): ${rotuloItem(a)} e ${rotuloItem(b)}. Se for a mesma história, junte em um bullet só, no grupo principal.`);
      }
    }
  }
}

// 3. Top 10: tamanho, itens parecidos entre si e quase copiados de "Por tema"
{
  const tops = itensRep.filter((i) => i.tipo === "top");
  const grupo = itensRep.filter((i) => i.tipo === "grupo");
  const dfTG = dfDe([...tops, ...grupo]);
  for (const t of tops) {
    const n = contarPalavras(t.corpo);
    if (n <= TOP_AVISO_PALAVRAS) continue;
    // o bullet de "Por tema" que conta a mesma história (é lá que o detalhe deve ficar)
    const par = grupo
      .map((g) => ({ g, p: mesmaHistoria(t, g, dfTG) }))
      .filter((x) => x.p.parecem)
      .sort((x, y) => y.p.raros.length - x.p.raros.length)[0];
    const onde = par ? ` Esta história já está em ${rotuloItem(par.g)}: deixe o detalhe lá.` : "";
    if (n > TOP_ERRO_PALAVRAS) erros.push(`${t.onde} ("${t.titulo}"): texto com ${n} palavras (máximo ${TOP_ERRO_PALAVRAS}; o ideal é até ${TOP_AVISO_PALAVRAS}). O Top 10 é manchete + 1 frase curta.${onde}`);
    else avisos.push(`${t.onde} ("${t.titulo}"): texto com ${n} palavras (ideal: até ${TOP_AVISO_PALAVRAS}, 1 frase curta). Encurte.${onde}`);
  }
  const dfTop = dfDe(tops);
  for (let i = 0; i < tops.length; i++) {
    for (let j = i + 1; j < tops.length; j++) {
      const p = mesmaHistoria(tops[i], tops[j], dfTop);
      // no Top 10 (textos longos, só 10 itens) só vale vocabulário comum que apareça nos dois títulos
      if (p.titulo.length >= RAROS_TITULO_MIN && p.raros.length >= 2) {
        avisos.push(`Top 10: ${tops[i].onde} ("${tops[i].titulo}") e ${tops[j].onde} ("${tops[j].titulo}") parecem tratar da mesma história (em comum: ${p.raros.slice(0, 6).join(", ")}). Os 10 itens devem ser de temas diferentes.`);
      }
    }
  }
  for (const t of tops) {
    let melhor: { g: ItemRep; contA: number; cos: number } | null = null;
    for (const g of grupo) {
      const s = similaridade(t, g);
      if (!melhor || s.contA > melhor.contA) melhor = { g, contA: s.contA, cos: s.cos };
    }
    if (DEBUG && melhor) console.log(`  [dbg top] ${t.onde} -> cont ${fmt(melhor.contA)} cos ${fmt(melhor.cos)} ${rotuloItem(melhor.g)}`);
    if (melhor && melhor.contA >= COPIA_TOP_AVISO) {
      avisos.push(`${t.onde} ("${t.titulo}") está quase copiado do bullet de "Por tema" ${rotuloItem(melhor.g)} (${Math.round(melhor.contA * 100)}% do texto do Top 10 aparece lá). Reescreva como manchete + gancho de 1 frase.`);
    }
  }
}

// 4. Seções finais: não recontar a notícia; manter o papel de cada seção (e o tamanho)
{
  const noticias = itensRep.filter((i) => i.tipo !== "final");
  /** Fração (ponderada) de `a` presente em `b`, e os termos em comum. */
  const contencao = (a: Set<string>, b: Set<string>) => {
    let tot = 0;
    let dentro = 0;
    const comuns: [string, number][] = [];
    for (const k of a) {
      tot += peso(k) ** 2;
      if (b.has(k)) {
        dentro += peso(k) ** 2;
        comuns.push([k, peso(k)]);
      }
    }
    return { frac: tot ? dentro / tot : 0, comuns: comuns.sort((x, y) => y[1] - x[1]).map(([k]) => k.replace(/^#/, "")) };
  };
  for (const f of itensRep.filter((i) => i.tipo === "final")) {
    const chave = normalizar(f.onde);
    const limite = LIMITE_PALAVRAS_SECAO[chave];
    const n = contarPalavras(f.corpo);
    if (limite && n > limite) {
      avisos.push(`${f.onde}: "${f.titulo}" tem ${n} palavras (ideal: até ${limite}). Encurte; esta seção não é lugar de recontar a notícia.`);
    }
    // "Para acompanhar" é uma linha de próximo passo: só confere repetição de valores. "Temas recorrentes" tem o nome do
    // tema como título (sempre igual ao da notícia), então só o texto depois do nome conta.
    const usaTitulo = chave === "para voce" || chave === "em alta no x";
    const usaCorpo = chave !== "para acompanhar na proxima semana";
    const vazio = { frac: 0, comuns: [] as string[] };
    const achados: { r: ItemRep; numeros: string[]; termos: string[]; rank: number }[] = [];
    for (const r of noticias) {
      const c = usaCorpo ? contencao(f.tokensCorpo, r.tokens) : vazio;
      const t = usaTitulo ? contencao(f.tokensTitulo, r.tokens) : vazio;
      const numeros = [...f.numeros].filter((x) => r.numeros.has(x));
      // o título da notícia aparece quase inteiro no título do item (ex.: "Adiamento da reforma tributária virou meme")
      const inv = usaTitulo ? contencao(r.tokensTitulo, f.tokensTitulo) : vazio;
      const reconta =
        (c.frac >= (chave === "temas recorrentes" ? RECONTA_CORPO_TEMAS : RECONTA_CORPO) && c.comuns.length >= 3) ||
        numeros.length >= RECONTA_NUMEROS ||
        (t.frac >= RECONTA_TITULO && t.comuns.length >= 2) ||
        (inv.frac >= RECONTA_TITULO_INV && inv.comuns.length >= 2);
      if (DEBUG && (c.frac >= 0.2 || t.frac >= 0.5 || inv.frac >= 0.4 || numeros.length)) {
        console.log(`  [dbg final] ${f.onde} "${f.titulo}" corpo ${fmt(c.frac)} titulo ${fmt(t.frac)}/${fmt(inv.frac)} nums ${numeros.join("|")} -> ${rotuloItem(r)}`);
      }
      if (reconta) {
        const comuns = c.frac >= RECONTA_CORPO_TEMAS ? c.comuns : t.comuns.length >= 2 ? t.comuns : inv.comuns;
        achados.push({ r, numeros, termos: comuns.slice(0, 5), rank: c.frac + Math.max(t.frac, inv.frac) + numeros.length });
      }
    }
    achados.sort((x, y) => y.rank - x.rank);
    if (achados.length) {
      const onde = achados.slice(0, 2).map((a) => {
        const nums = a.numeros.length ? `; valores repetidos: ${a.numeros.join(", ")}` : "";
        return `${rotuloItem(a.r)} (em comum: ${a.termos.join(", ")}${nums})`;
      });
      avisos.push(`${f.onde}: "${f.titulo}" reconta ${onde.join(" e ")}. Deixe só o papel da seção (padrão da semana / impacto para você / reação no X / próximo passo), sem repetir a notícia.`);
    }
  }
}

// 5. Tetos por grupo e tamanho total
for (const t of comConteudo) {
  const teto = TETOS_GRUPO[t.slug];
  const n = est.topicos[t.slug]?.itens.length ?? 0;
  if (teto === undefined || n <= teto) continue;
  // Geopolítica (ERRO) e Economia e política (AVISO próprio) já são tratados acima.
  if (t.slug === "geopolitica" || t.slug === "economia-politica") continue;
  avisos.push(`${t.titulo}: ${n} itens, acima do teto de ${teto}. Junte histórias parecidas ou corte as de menor impacto.`);
}
{
  const texto = content
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/[#*_>`|]/g, " ");
  const palavras = contarPalavras(texto);
  if (palavras > LIMITE_PALAVRAS_TOTAL) {
    avisos.push(`Coletânea com ~${palavras} palavras (alvo: até ~${LIMITE_PALAVRAS_TOTAL}). Corte repetição entre Top 10, "Por tema" e as seções finais.`);
  } else infos.push(`Tamanho: ~${palavras} palavras (alvo: até ~${LIMITE_PALAVRAS_TOTAL}).`);
}

// Categorias das edições da semana
const edicoes = ISO.test(semana) ? edicoesDaSemana(lerEdicoes(), semana) : [];
if (!edicoes.length) {
  avisos.push("não há edições em data/edicoes/ para esta semana; categorias não conferidas.");
} else {
  if (Number(data.edicoes) && Number(data.edicoes) !== edicoes.length) {
    avisos.push(`frontmatter diz edicoes: ${data.edicoes}, mas há ${edicoes.length} índices em data/edicoes/ nesta semana.`);
  }
  const naoMapeadas = categoriasNaoMapeadas(edicoes);
  if (naoMapeadas.length) {
    avisos.push(
      `categorias SEM tópico (caem em "${TOPICO_FALLBACK.titulo}"): ${naoMapeadas.join(", ")}. ` +
        "Adicione cada uma em `categorias` do tópico certo em src/config/topicos.ts.",
    );
  }
  for (const t of TODOS_TOPICOS) {
    const noIndice = edicoes.some((e) => e.manchetes.some((m) => t.categorias.map(normalizar).includes(normalizar(m.categoria))));
    if (noIndice && !est.topicos[t.slug]) infos.push(`${t.titulo}: há manchetes no índice, mas a coletânea não tem "### ${t.titulo}".`);
  }
}

console.log(`Verificando ${arquivo}`);
console.log(
  `  Top 10: ${est.top10.length} | tópicos: ${comConteudo.length} (${comConteudo.map((t) => t.slug).join(", ") || "nenhum"}) | edições no índice: ${edicoes.length}`,
);
for (const m of infos) console.log(`INFO  ${m}`);
for (const m of avisos) console.log(`AVISO ${m}`);
for (const m of erros) console.log(`ERRO  ${m}`);
console.log(erros.length ? `\n${erros.length} erro(s).` : "\nOK: nenhum erro.");
process.exit(erros.length ? 1 : 0);
