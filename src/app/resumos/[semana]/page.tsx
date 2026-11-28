import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtigoColetanea } from "@/components/ArtigoColetanea";
import { listarColetaneas, obterColetanea } from "@/lib/conteudo";

export async function generateStaticParams() {
  const semanas = (await listarColetaneas()).map((c) => ({ semana: c.semana }));
  // Com Cache Components é obrigatório devolver ao menos um conjunto de parâmetros;
  // sem resumos, o placeholder cai em notFound() na página.
  return semanas.length ? semanas : [{ semana: "0000-00-00" }];
}

export async function generateMetadata({ params }: PageProps<"/resumos/[semana]">): Promise<Metadata> {
  const { semana } = await params;
  const c = await obterColetanea(semana);
  return c ? { title: c.titulo, description: c.resumo } : {};
}

export default async function PaginaResumo({ params }: PageProps<"/resumos/[semana]">) {
  const { semana } = await params;
  const c = await obterColetanea(semana);
  if (!c) notFound();
  return (
    <>
      <Link href="/resumos" className="mb-6 inline-flex min-h-11 items-center text-[15px] text-muted">
        ← Resumos
      </Link>
      <ArtigoColetanea c={c} />
    </>
  );
}
