import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaTopico } from "@/components/PaginaTopico";
import { listarColetaneas } from "@/lib/conteudo";
import { periodoSemana } from "@/lib/formatar";
import { TODOS_TOPICOS, topicoPorSlug } from "@/lib/topicos";

export async function generateStaticParams() {
  const semanas = (await listarColetaneas()).map((c) => c.semana);
  // Com Cache Components é obrigatório devolver ao menos um conjunto de parâmetros;
  // sem coletâneas, o placeholder cai em notFound() na página.
  const lista = semanas.length ? semanas : ["0000-00-00"];
  return TODOS_TOPICOS.flatMap((t) => lista.map((semana) => ({ slug: t.slug, semana })));
}

export async function generateMetadata({ params }: PageProps<"/topicos/[slug]/[semana]">): Promise<Metadata> {
  const { slug, semana } = await params;
  const t = topicoPorSlug(slug);
  return t ? { title: `${t.titulo} · semana de ${periodoSemana(semana)}`, description: t.descricao } : {};
}

export default async function PaginaDoTopicoNaSemana({ params }: PageProps<"/topicos/[slug]/[semana]">) {
  const { slug, semana } = await params;
  if (!topicoPorSlug(slug)) notFound();
  return <PaginaTopico slug={slug} semana={semana} />;
}
