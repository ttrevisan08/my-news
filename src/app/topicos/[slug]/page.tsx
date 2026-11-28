import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaTopico } from "@/components/PaginaTopico";
import { TODOS_TOPICOS, topicoPorSlug } from "@/lib/topicos";

export function generateStaticParams() {
  return TODOS_TOPICOS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/topicos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = topicoPorSlug(slug);
  return t ? { title: t.titulo, description: t.descricao } : {};
}

export default async function PaginaDoTopico({ params }: PageProps<"/topicos/[slug]">) {
  const { slug } = await params;
  if (!topicoPorSlug(slug)) notFound();
  return <PaginaTopico slug={slug} semana={null} />;
}
