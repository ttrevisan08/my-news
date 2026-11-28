/**
 * ÚNICA fonte de verdade dos tópicos do site.
 *
 * - Para criar um tópico novo: adicione um item em TOPICOS (a ordem aqui é a ordem dos cards).
 * - Para mapear uma categoria nova do The News (h6) a um tópico: acrescente o nome dela em `categorias`.
 * - O título de cada "### ..." em "## Por tema" das coletâneas deve ser IGUAL ao `titulo` daqui.
 *
 * Categorias são comparadas sem acento e sem diferença de maiúsculas/minúsculas.
 * Categorias que não estiverem aqui nem em CATEGORIAS_IGNORADAS caem no tópico TOPICO_FALLBACK.
 */

export type Topico = {
  slug: string;
  titulo: string;
  /** Uma linha curta, exibida no card e no topo da página do tópico. */
  descricao: string;
  emoji: string;
  /** Cor de destaque (hex): uma para o tema claro, outra para o escuro. Ambas com contraste mínimo de 4,5:1 sobre o fundo dos cards. */
  cor: { claro: string; escuro: string };
  /** Categorias (h6) do The News que alimentam o tópico. */
  categorias: string[];
};

export const TOPICOS: readonly Topico[] = [
  {
    slug: "geopolitica",
    titulo: "Geopolítica e mundo",
    descricao: "Conflitos, diplomacia e o que move o cenário internacional.",
    emoji: "🌍",
    cor: { claro: "#4338ca", escuro: "#a5b4fc" },
    categorias: ["MUNDO"],
  },
  {
    slug: "tecnologia",
    titulo: "Tecnologia e IA",
    descricao: "Inteligência artificial, big techs, chips e inovação.",
    emoji: "🤖",
    cor: { claro: "#7e22ce", escuro: "#d8b4fe" },
    categorias: ["TECNOLOGIA", "TECH"],
  },
  {
    slug: "brasil",
    titulo: "Brasil",
    descricao: "O que aconteceu no país, do cotidiano às grandes pautas.",
    emoji: "🇧🇷",
    cor: { claro: "#15803d", escuro: "#86efac" },
    categorias: ["BRASIL"],
  },
  {
    slug: "politica",
    titulo: "Política",
    descricao: "Governo, Congresso, STF e os bastidores do poder.",
    emoji: "🏛️",
    cor: { claro: "#b91c1c", escuro: "#fca5a5" },
    categorias: [],
  },
  {
    slug: "economia",
    titulo: "Economia e mercado",
    descricao: "Dólar, juros, contas públicas e o humor dos mercados.",
    emoji: "📈",
    cor: { claro: "#4d7c0f", escuro: "#bef264" },
    categorias: ["ECONOMIA"],
  },
  {
    slug: "negocios",
    titulo: "Negócios",
    descricao: "Empresas, startups, varejo e grandes movimentos do setor.",
    emoji: "💼",
    cor: { claro: "#475569", escuro: "#cbd5e1" },
    categorias: ["NEGÓCIOS"],
  },
  {
    slug: "saude",
    titulo: "Saúde e ciência",
    descricao: "Medicina, pesquisa e qualidade de vida.",
    emoji: "🩺",
    cor: { claro: "#be185d", escuro: "#f9a8d4" },
    categorias: ["SAÚDE"],
  },
  {
    slug: "clima",
    titulo: "Clima e meio ambiente",
    descricao: "Mudança climática, energia e a conta ambiental.",
    emoji: "🌱",
    cor: { claro: "#0369a1", escuro: "#7dd3fc" },
    categorias: ["MEIO AMBIENTE"],
  },
  {
    slug: "educacao",
    titulo: "Educação",
    descricao: "Escolas, universidades e o acesso ao ensino.",
    emoji: "🎓",
    cor: { claro: "#b45309", escuro: "#fcd34d" },
    categorias: ["EDUCAÇÃO"],
  },
  {
    slug: "esportes",
    titulo: "Esportes",
    descricao: "Resultados, títulos e as histórias das quadras e dos gramados.",
    emoji: "⚽",
    cor: { claro: "#0e7490", escuro: "#67e8f9" },
    categorias: ["ESPORTES"],
  },
  {
    slug: "cultura",
    titulo: "Cultura e curiosidades",
    descricao: "Tendências, comportamento e assuntos que viralizaram.",
    emoji: "✨",
    cor: { claro: "#a21caf", escuro: "#f0abfc" },
    categorias: ["TENDÊNCIA", "TRENDING"],
  },
];

/** Recebe toda categoria que não estiver mapeada acima (só aparece quando tem conteúdo). */
export const TOPICO_FALLBACK: Topico = {
  slug: "outros",
  titulo: "Outros assuntos",
  descricao: "Notícias de categorias que ainda não têm um tópico próprio.",
  emoji: "🗂️",
  cor: { claro: "#57534e", escuro: "#d6d3d1" },
  categorias: [],
};

/** Categorias do The News que não entram nas páginas de tópico (QUICK TAKES continua visível em /edicoes). */
export const CATEGORIAS_IGNORADAS: readonly string[] = ["ABERTURA", "QUICK TAKES"];
