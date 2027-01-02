/**
 * Heurística única (coletor + site) para separar FIGURAS (gráficos, infográficos, tabelas, mapas, dados)
 * de fotos. Figuras nunca são cortadas na interface (object-contain) e abrem em tela cheia ao toque.
 * Na dúvida, trata como figura: cortar um eixo ou uma legenda é pior do que sobrar um pouco de borda.
 */

export type TipoImagem = "foto" | "grafico";

const PISTAS_FIGURA =
  /gr[áa]fic|\bchart|\bgraph|eixo|infogr|diagrama|tabela|\bmapa|Google Trends|ranking|s[ée]rie hist|dados|\bIBGE\b|\bINEP\b|\bMEC\b|Finance|Financial Times|\bFT\b|Criminal Governance|Datafolha|Banco Central|\bIPCA\b|\bPIB\b|\bB3\b|Bloomberg|Reprodu[çc][ãa]o do (gr|pain)/i;

type Candidata = { url: string; alt?: string; credito?: string; tipo?: TipoImagem };

/** `posicao` = índice da imagem na história (0 = principal). Imagens extras costumam ser gráficos/remixes. */
export function tipoDaImagem(img: Candidata, posicao: number): TipoImagem {
  if (img.tipo) return img.tipo;
  const arquivo = decodeURIComponent(img.url.split("?")[0].split("/").pop() || "");
  if (posicao > 0) return "grafico";
  return PISTAS_FIGURA.test(`${img.credito ?? ""} ${img.alt ?? ""} ${arquivo}`) ? "grafico" : "foto";
}
