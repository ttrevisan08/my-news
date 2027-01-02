/**
 * ÚNICA fonte de verdade dos tópicos do site.
 *
 * - Para criar um tópico novo: adicione um item em TOPICOS (a ordem aqui é a ordem dos cards).
 * - Para mapear uma categoria nova do The News (h6) a um tópico: acrescente o nome dela em `categorias`.
 * - Fontes em inglês (Al Jazeera, TechCrunch, Quanta) entram por categorias próprias ("AL JAZEERA", "TECHCRUNCH", "TECHCRUNCH STARTUPS", "QUANTA").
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
  /**
   * Foco principal do leitor (ver perfil.md): a home mostra estes tópicos primeiro, em destaque
   * ("Seus focos"), na ordem em que aparecem em TOPICOS, e os repete só aqui, não na grade "Por assunto".
   */
  destaque?: boolean;
  /**
   * Teto de cartões do tópico (opcional; sem ele o tópico mostra tudo). Os itens curados da coletânea sempre aparecem;
   * as manchetes brutas do índice só completam até `total` cartões e no máximo `porTema` por tema/conflito
   * (um tema que já tem item curado ou manchete mantida não entra de novo). Usado em Geopolítica e mundo e, de forma compacta, em Economia e política.
   */
  limite?: { total: number; porTema: number };
};

export const TOPICOS: readonly Topico[] = [
  {
    slug: "geopolitica",
    titulo: "Geopolítica e mundo",
    descricao: "Conflitos, diplomacia e o que move o cenário internacional.",
    emoji: "🌍",
    cor: { claro: "#4338ca", escuro: "#a5b4fc" },
    categorias: ["MUNDO", "AL JAZEERA", "GUERRA NO IRÃ"],
    limite: { total: 8, porTema: 1 },
  },
  {
    slug: "tecnologia",
    titulo: "Tecnologia e IA",
    descricao: "Inteligência artificial, produtos, big techs, chips e infraestrutura.",
    emoji: "🤖",
    cor: { claro: "#7e22ce", escuro: "#d8b4fe" },
    categorias: ["TECNOLOGIA", "TECH", "TECHCRUNCH"],
    destaque: true,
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
    slug: "economia-politica",
    titulo: "Economia e política",
    descricao: "Dólar, juros, contas públicas e os bastidores do poder, em versão compacta.",
    emoji: "🏛️",
    cor: { claro: "#b91c1c", escuro: "#fca5a5" },
    categorias: ["ECONOMIA", "POLÍTICA"],
    // seção compacta: poucos cartões e no máximo 2 por tema
    limite: { total: 8, porTema: 2 },
  },
  {
    slug: "negocios",
    titulo: "Negócios",
    descricao: "Empresas, startups, SaaS B2B e os grandes movimentos do mercado.",
    emoji: "💼",
    cor: { claro: "#475569", escuro: "#cbd5e1" },
    categorias: ["NEGÓCIOS", "TECHCRUNCH STARTUPS", "TURISMO"],
    destaque: true,
  },
  {
    slug: "ciencia-saude",
    titulo: "Ciência e saúde",
    descricao: "Medicina, clima e meio ambiente, matemática, física, biologia e computação (Quanta Magazine, no original em inglês).",
    emoji: "🔬",
    cor: { claro: "#0f766e", escuro: "#5eead4" },
    categorias: ["SAÚDE", "QUANTA", "CIÊNCIA", "MEIO AMBIENTE", "CLIMA"],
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
    slug: "cultura",
    titulo: "Cultura e outros assuntos",
    descricao: "Esportes, tendências, comportamento, curiosidades e tudo o que não tem um grupo próprio.",
    emoji: "✨",
    cor: { claro: "#a21caf", escuro: "#f0abfc" },
    categorias: ["ESPORTES", "TENDÊNCIA", "TENDÊNCIAS", "TRENDING", "ENTRETENIMENTO", "VARIEDADES", "CURTINHAS", "DICAS", "HAPPY HOUR", "FOTO DO DIA", "MÍDIA", "TOUR", "RETROSPECTIVA 2026", "RETROSPECTIVA", "PARA QUEM FICOU ATÉ AQUI", "EXTRA"],
  },
];

/**
 * Recebe toda categoria que não estiver mapeada acima. É o último grupo da lista ("Cultura e outros assuntos"),
 * a mesma entrada de TOPICOS (sem duplicar): só aparece quando tem conteúdo.
 */
export const TOPICO_FALLBACK: Topico = TOPICOS[TOPICOS.length - 1];

/** Categorias do The News que não entram nas páginas de tópico (QUICK TAKES é simplesmente ignorada). */
export const CATEGORIAS_IGNORADAS: readonly string[] = ["ABERTURA", "QUICK TAKES", "QUICK TAKES NATALINOS", "NEED TO KNOW", "ANTES DE COMEÇAR", "PESQUISA DO TIME", "BREAKING", "CHARADA DO DIA", "CHARADA DO TIME", "NÚMERO DO DIA COM LILLY"];

/**
 * Categorias que de propósito não têm tópico: caem em "Cultura e outros assuntos" sem gerar aviso no `verificar`.
 * "NIGHT" = notícia da edição noturna que a heurística de scripts/fontes/thenews-night.ts não soube classificar.
 */
export const CATEGORIAS_SEM_TOPICO_ESPERADO: readonly string[] = ["NIGHT"];
