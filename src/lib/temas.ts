/**
 * Temas geopolíticos: detecta de que conflito/país/assunto uma manchete trata, para evitar
 * a mesma história repetida (em pt e em en, de fontes diferentes) em Geopolítica e mundo.
 *
 * Módulo PURO (só depende de `normalizar`): é importado pelo site (src/lib/semana.ts) e por scripts tsx
 * (coletor do Al Jazeera, verificar-coletanea). Para acrescentar um tema ou alias, edite só `TEMAS`.
 *
 * Aliases: escritos em minúsculas e sem acento (são normalizados de qualquer forma). Casam como palavra inteira;
 * um "*" no fim aceita sufixos ("israel*" casa israelense, israeli; "palestin*" casa palestina, palestinian).
 * Siglas ambíguas com palavras comuns do português ("Irã", "EU", "UE") são tratadas em `preparar`.
 */
import { normalizar } from "./topicos";

export type Tema = { id: string; rotulo: string; aliases: string[] };

export const TEMAS: readonly Tema[] = [
  {
    id: "israel-palestina",
    rotulo: "Israel e Palestina",
    aliases: ["israel*", "eisenkot", "netanyahu", "gaza", "hamas", "knesset", "cisjordania", "west bank", "palestin*", "tel aviv", "jerusalem*", "idf", "prosor"],
  },
  {
    id: "ucrania-russia",
    rotulo: "Ucrânia e Rússia",
    aliases: ["ucrania", "ucraniano*", "ukrain*", "kiev", "kyiv", "putin", "zelensky", "zelenskyy", "zelenski", "russia", "russian*", "russo*", "kremlin", "moscou", "moscow", "donbas", "donetsk", "crimeia", "crimea", "holiday ceasefire", "cessar fogo de feriado", "kushner"],
  },
  {
    id: "ira-golfo",
    rotulo: "Irã e Golfo",
    aliases: ["iran*", "teera", "tehran", "hormuz", "ormuz", "golfo", "gulf", "arabia saudita", "saudi*", "riad", "riyadh", "emirados", "uae", "qatar", "catar", "kuwait", "kuweit"],
  },
  { id: "iemen-houthis", rotulo: "Iêmen e houthis", aliases: ["iemen", "yemen*", "houthi*", "huthi*", "sanaa", "aden", "taiz", "saada"] },
  { id: "libano-hezbollah", rotulo: "Líbano e Hezbollah", aliases: ["libano", "lebanon", "lebanese", "hezbollah", "hizbullah", "beirute", "beirut"] },
  { id: "siria", rotulo: "Síria", aliases: ["siria", "sirio*", "syria*", "damasco", "damascus", "assad", "idlib", "al sharaa"] },
  {
    id: "sudao-somalia-africa",
    rotulo: "Sudão, Somália e África",
    aliases: ["sudao", "sudan*", "somalia", "somali*", "etiopia", "ethiopia*", "nigeria", "congo", "sahel", "quenia", "kenya", "libia", "libya", "africa", "african*", "africano*", "mogadishu", "mogadiscio"],
  },
  { id: "china-taiwan", rotulo: "China e Taiwan", aliases: ["china", "chines*", "chinese", "taiwan", "pequim", "beijing", "xi jinping", "hong kong", "south china sea", "mar do sul da china"] },
  { id: "asia-pacifico", rotulo: "Ásia-Pacífico", aliases: ["coreia*", "korea*", "kim jong un", "japao", "japan*", "japones*", "filipinas", "philippines", "myanmar", "mianmar"] },
  {
    id: "venezuela-colombia-latam",
    rotulo: "Venezuela, Colômbia e América Latina",
    aliases: ["venezuela*", "maduro", "colombia*", "petro", "argentina", "argentino*", "milei", "mercosul", "mercosur", "bolivia", "peru", "chile", "equador", "ecuador", "cuba", "haiti", "mexico", "mexican*", "panama", "nicaragua", "america latina", "latin america"],
  },
  {
    id: "eua-politica-externa",
    rotulo: "EUA: política externa e Congresso",
    aliases: ["shutdown", "congresso", "congress", "casa branca", "white house", "trump", "pentagono", "pentagon", "democrat*", "republican*", "democrata*", "republicano*", "senado", "senate", "rubio", "tarifa*", "tariff*", "usaid", "estados unidos", "united states", "eua", "us government", "us house", "departamento de estado", "state department"],
  },
  {
    id: "europa",
    rotulo: "Europa",
    aliases: ["franca", "france", "french", "frances*", "macron", "alemanha", "germany", "german*", "alemao", "afd", "merz", "uniao europeia", "european union", "otan", "nato", "bruxelas", "brussels", "europa", "europe*", "europeu*", "reino unido", "britain", "british", "starmer", "italia", "italy", "italian*", "espanha", "spain", "polonia", "poland", "serbia", "balcas", "hungria", "hungary", "orban", "romenia", "romania", "saxonia"],
  },
  { id: "india-paquistao", rotulo: "Índia, Paquistão e Afeganistão", aliases: ["india", "indian*", "indiano*", "modi", "paquistao", "pakistan*", "kashmir", "caxemira", "afeganistao", "afghanistan", "taliban", "bangladesh", "nepal"] },
  { id: "turquia-iraque", rotulo: "Turquia e Iraque", aliases: ["iraque", "iraq*", "turquia", "turkey", "turkiye", "erdogan", "saddam"] },
];

/** Tira acentos, baixa a caixa e troca pontuação por espaço (cessar-fogo vira "cessar fogo"). */
const limpar = (s: string) => normalizar(s).replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Antes de normalizar: "Irã" (sem o til vira "ira", a palavra "ira") e as siglas "EU"/"UE" (em minúsculas são o pronome "eu")
 * são resolvidas olhando o texto original.
 */
function preparar(texto: string): string {
  return limpar(texto.replace(/(?<![\p{L}])irã(?![\p{L}])/giu, "iran").replace(/(?<![\p{L}])(?:EU|UE)(?![\p{L}])/gu, "uniao europeia"));
}

type AliasCompilado = { re: RegExp };
const COMPILADOS: { id: string; aliases: AliasCompilado[] }[] = TEMAS.map((t) => ({
  id: t.id,
  aliases: t.aliases.map((a) => {
    const curinga = a.endsWith("*");
    const base = limpar(a.replace(/\*$/, "")).replace(/ /g, "\\s");
    return { re: new RegExp(`(?:^|\\s)${base}${curinga ? "[a-z]*" : ""}(?=\\s|$)`) };
  }),
}));

/**
 * Temas casados com o texto, do mais forte para o mais fraco: força = número de aliases distintos presentes;
 * no empate vence o tema que aparece primeiro no texto (o título costuma vir antes).
 */
export function temaDe(texto: string): string[] {
  const t = preparar(texto);
  const achados: { id: string; forca: number; pos: number }[] = [];
  for (const { id, aliases } of COMPILADOS) {
    let forca = 0;
    let pos = Infinity;
    for (const { re } of aliases) {
      const m = re.exec(t);
      if (!m) continue;
      forca++;
      pos = Math.min(pos, m.index);
    }
    if (forca) achados.push({ id, forca, pos });
  }
  return achados.sort((a, b) => b.forca - a.forca || a.pos - b.pos).map((a) => a.id);
}

/** Tema principal (o mais forte) ou null. */
export const temaPrincipal = (texto: string): string | null => temaDe(texto)[0] ?? null;

export const rotuloTema = (id: string): string => TEMAS.find((t) => t.id === id)?.rotulo ?? id;

const STOP = new Set(
  (
    // português
    "para como mais mas com sem sobre entre depois apos ainda tambem pelo pela pelos pelas esse essa isso este esta isto seus suas dele dela foi foram sera serao tem ter tinha pode podem disse nao uma uns umas que quem onde quando porque cada todo toda todos todas seu sua nos nas aos das dos num numa ate desde mesmo outra outro outros outras muito muita ele ela eles elas vai vao era ser sao estao estar fez fazer " +
    // inglês
    "that this with from have been were will would could their there about after before into over under than then them they what when where which while who whom whose also more most some such only other each both just like said says say amid against between during through " +
    // palavras de notícia que não identificam história
    "government minister ministers president states state people world news week year years first second last new"
  ).split(" "),
);

/** Palavras "raras" do texto: tokens de 4+ letras, sem stopwords. */
function palavrasRaras(texto: string): Set<string> {
  return new Set(
    limpar(texto)
      .split(" ")
      .filter((w) => w.length >= 4 && !STOP.has(w)),
  );
}

/** Quantas palavras raras compartilhadas bastam para considerar o mesmo assunto sem tema do dicionário. */
const MIN_COMPARTILHADAS = 3;
const MIN_JACCARD = 0.5;

/**
 * Duas manchetes tratam do mesmo tema?
 * 1) Ambas têm tema no dicionário: sim se o tema principal é o mesmo (itens que só tocam num segundo tema não colidem).
 * 2) Fallback (alguma não tem tema do dicionário): sobreposição forte de palavras raras
 *    (>= 3 compartilhadas, ou Jaccard >= 0.5).
 */
export function mesmoTema(a: string, b: string): boolean {
  const pa = temaPrincipal(a);
  const pb = temaPrincipal(b);
  if (pa && pb) return pa === pb;
  const A = palavrasRaras(a);
  const B = palavrasRaras(b);
  if (!A.size || !B.size) return false;
  let comum = 0;
  for (const w of A) if (B.has(w)) comum++;
  const jaccard = comum / (A.size + B.size - comum);
  return comum >= MIN_COMPARTILHADAS || jaccard >= MIN_JACCARD;
}

/**
 * Forma clusters de itens do mesmo tema. Os itens entram do mais pontuado para o menos; cada um se junta ao primeiro
 * cluster cujo líder (o mais pontuado) trata do mesmo tema, ou abre um novo. Cada cluster sai ordenado por pontuação
 * (líder primeiro) e os clusters saem ordenados pela pontuação do líder.
 */
export function agruparPorTema<T>(itens: T[], texto: (t: T) => string, pontuacao: (t: T) => number): T[][] {
  const ordenados = [...itens].sort((x, y) => pontuacao(y) - pontuacao(x));
  const clusters: T[][] = [];
  for (const it of ordenados) {
    const alvo = clusters.find((c) => mesmoTema(texto(c[0]), texto(it)));
    if (alvo) alvo.push(it);
    else clusters.push([it]);
  }
  return clusters;
}
