"use cache";

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import matter from "gray-matter";
import { indiceColetanea, parseColetanea, renderizar, type ItemIndice, type ItemTop } from "./coletanea-parser";
import { edicoesDaSemana, montarTopicos, temConteudo, type ResumoTopico } from "./semana";

export type Manchete = { categoria: string; manchete: string };

export type Edicao = {
  data: string;
  fonte: string;
  titulo: string;
  link: string;
  categorias: string[];
  manchetes: Manchete[];
};

export type ColetaneaResumo = {
  semana: string;
  titulo: string;
  resumo: string;
  fontes: string[];
  edicoes: number;
  geradoEm: string;
};

export type Coletanea = ColetaneaResumo & { html: string; indice: ItemIndice[] };

const DIR_COLETANEAS = path.join(process.cwd(), "content", "coletaneas");
const DIR_EDICOES = path.join(process.cwd(), "data", "edicoes");
const ISO = /^\d{4}-\d{2}-\d{2}$/;

async function arquivos(dir: string, ext: string): Promise<string[]> {
  try {
    const nomes = await readdir(dir);
    return nomes.filter((n) => n.endsWith(ext) && ISO.test(n.slice(0, 10))).sort().reverse();
  } catch {
    return [];
  }
}

function meta(semana: string, data: Record<string, unknown>): ColetaneaResumo {
  return {
    semana,
    titulo: String(data.titulo ?? `Semana de ${semana}`),
    resumo: String(data.resumo ?? ""),
    fontes: Array.isArray(data.fontes) ? data.fontes.map(String) : [],
    edicoes: Number(data.edicoes ?? 0),
    geradoEm: String(data.geradoEm ?? ""),
  };
}

export async function listarColetaneas(): Promise<ColetaneaResumo[]> {
  cacheLife("max");
  const nomes = await arquivos(DIR_COLETANEAS, ".md");
  return Promise.all(
    nomes.map(async (nome) => {
      const semana = nome.slice(0, 10);
      const { data } = matter(await readFile(path.join(DIR_COLETANEAS, nome), "utf8"));
      return meta(semana, data);
    }),
  );
}

export async function obterColetanea(semana: string): Promise<Coletanea | null> {
  cacheLife("max");
  if (!ISO.test(semana)) return null;
  try {
    const bruto = await readFile(path.join(DIR_COLETANEAS, `${semana}.md`), "utf8");
    const { data, content } = matter(bruto);
    return { ...meta(semana, data), html: renderizar(content), indice: indiceColetanea(parseColetanea(content)) };
  } catch {
    return null;
  }
}

export async function listarEdicoes(): Promise<Edicao[]> {
  cacheLife("max");
  const nomes = await arquivos(DIR_EDICOES, ".json");
  return Promise.all(
    nomes.map(async (nome) => JSON.parse(await readFile(path.join(DIR_EDICOES, nome), "utf8")) as Edicao),
  );
}

export type VisaoSemana = {
  coletanea: ColetaneaResumo;
  top5: ItemTop[];
  /** Tópicos com conteúdo na semana, na ordem do config. */
  topicos: ResumoTopico[];
};

type Carregada = { coletanea: ColetaneaResumo; top5: ItemTop[]; todos: ResumoTopico[] };

async function carregar(semana: string): Promise<Carregada | null> {
  if (!ISO.test(semana)) return null;
  let bruto: string;
  try {
    bruto = await readFile(path.join(DIR_COLETANEAS, `${semana}.md`), "utf8");
  } catch {
    return null;
  }
  const { data, content } = matter(bruto);
  const estrutura = parseColetanea(content);
  const edicoes = edicoesDaSemana(await listarEdicoes(), semana);
  return { coletanea: meta(semana, data), top5: estrutura.top5, todos: montarTopicos(estrutura, edicoes) };
}

/** Destaques e tópicos de uma semana (home e páginas de tópico). */
export async function obterSemana(semana: string): Promise<VisaoSemana | null> {
  cacheLife("max");
  const c = await carregar(semana);
  return c ? { coletanea: c.coletanea, top5: c.top5, topicos: c.todos.filter(temConteudo) } : null;
}

export type TopicoDaSemana = {
  coletanea: ColetaneaResumo;
  topico: ResumoTopico;
  /** A coletânea tem uma seção própria para o tópico (alvo da âncora em /resumos/<semana>). */
  naColetanea: boolean;
};

export async function obterTopicoDaSemana(slug: string, semana: string): Promise<TopicoDaSemana | null> {
  cacheLife("max");
  const c = await carregar(semana);
  const topico = c?.todos.find((t) => t.slug === slug);
  if (!c || !topico) return null;
  return { coletanea: c.coletanea, topico, naColetanea: topico.panorama !== null || topico.itens.length > 0 };
}

export type SemanaDoTopico = { semana: string; titulo: string; historias: number };

/** Semanas (mais recente primeiro) em que o tópico teve conteúdo. */
export async function listarSemanasDoTopico(slug: string): Promise<SemanaDoTopico[]> {
  cacheLife("max");
  const nomes = await arquivos(DIR_COLETANEAS, ".md");
  const semanas = await Promise.all(nomes.map((n) => carregar(n.slice(0, 10))));
  return semanas.flatMap((c) => {
    const t = c?.todos.find((x) => x.slug === slug);
    return c && t && temConteudo(t) ? [{ semana: c.coletanea.semana, titulo: c.coletanea.titulo, historias: t.historias }] : [];
  });
}
