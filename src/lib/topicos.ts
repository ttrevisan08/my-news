import { CATEGORIAS_IGNORADAS, TOPICO_FALLBACK, TOPICOS, type Topico } from "../config/topicos";

/** Minúsculas, sem acentos e com espaços normalizados: base de toda comparação de nomes. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function slugificar(texto: string): string {
  return normalizar(texto)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Todos os tópicos, na ordem de exibição, com o fallback por último. */
export const TODOS_TOPICOS: readonly Topico[] = [...TOPICOS, TOPICO_FALLBACK];

const porCategoria = new Map<string, Topico>(
  TOPICOS.flatMap((t) => t.categorias.map((c) => [normalizar(c), t] as const)),
);
const ignoradas = new Set(CATEGORIAS_IGNORADAS.map(normalizar));

export function topicoPorSlug(slug: string): Topico | undefined {
  return TODOS_TOPICOS.find((t) => t.slug === slug);
}

export type ClassificacaoCategoria =
  | { tipo: "ignorada" }
  | { tipo: "mapeada"; topico: Topico }
  | { tipo: "fallback"; topico: Topico };

export function classificarCategoria(categoria: string): ClassificacaoCategoria {
  const chave = normalizar(categoria);
  if (ignoradas.has(chave)) return { tipo: "ignorada" };
  const topico = porCategoria.get(chave);
  return topico ? { tipo: "mapeada", topico } : { tipo: "fallback", topico: TOPICO_FALLBACK };
}

export type TituloResolvido = { topico: Topico; exato: boolean };

/**
 * Resolve o texto de um "### ..." para um tópico.
 * Aceita o título exato, o slug e (com aviso, `exato: false`) o nome de uma categoria mapeada.
 */
export function resolverTituloTopico(texto: string): TituloResolvido | null {
  const chave = normalizar(texto);
  for (const t of TODOS_TOPICOS) {
    if (normalizar(t.titulo) === chave) return { topico: t, exato: true };
  }
  for (const t of TODOS_TOPICOS) {
    if (t.slug === chave) return { topico: t, exato: true };
  }
  const porNomeDeCategoria = porCategoria.get(chave);
  return porNomeDeCategoria ? { topico: porNomeDeCategoria, exato: false } : null;
}
