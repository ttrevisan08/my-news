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
