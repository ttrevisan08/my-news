"use cache";

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import matter from "gray-matter";
import { Marked } from "marked";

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

export type Coletanea = ColetaneaResumo & { html: string };

const DIR_COLETANEAS = path.join(process.cwd(), "content", "coletaneas");
const DIR_EDICOES = path.join(process.cwd(), "data", "edicoes");
const ISO = /^\d{4}-\d{2}-\d{2}$/;

// Links externos abrem em nova aba; o conteúdo vem do próprio repositório.
const marked = new Marked({
  renderer: {
    link({ href, title, tokens }) {
      const texto = this.parser.parseInline(tokens);
      const t = title ? ` title="${title}"` : "";
      return `<a href="${href}"${t} target="_blank" rel="noopener noreferrer">${texto}</a>`;
    },
  },
});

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
    return { ...meta(semana, data), html: await marked.parse(content) };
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
