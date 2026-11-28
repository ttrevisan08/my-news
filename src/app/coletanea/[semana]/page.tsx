import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtigoColetanea } from "@/components/ArtigoColetanea";
import { listarColetaneas, obterColetanea } from "@/lib/conteudo";

export async function generateStaticParams() {
  const todas = await listarColetaneas();
  return todas.map((c) => ({ semana: c.semana }));
}

export async function generateMetadata({ params }: PageProps<"/coletanea/[semana]">): Promise<Metadata> {
  const { semana } = await params;
  const c = await obterColetanea(semana);
  return c ? { title: c.titulo, description: c.resumo } : {};
}

export default async function PaginaColetanea({ params }: PageProps<"/coletanea/[semana]">) {
  const { semana } = await params;
  const c = await obterColetanea(semana);
  if (!c) notFound();
  return (
    <>
      <Link href="/" className="mb-6 inline-flex min-h-11 items-center text-[15px] text-muted">
        ← Coletânea mais recente
      </Link>
      <ArtigoColetanea c={c} />
    </>
  );
}
