import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtigoColetanea } from "@/components/ArtigoColetanea";
import { IndiceSemana } from "@/components/IndiceSemana";
import { NavegacaoSemanas } from "@/components/NavegacaoSemanas";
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
  const todas = await listarColetaneas();
  const i = todas.findIndex((x) => x.semana === semana);
  const proxima = i > 0 ? todas[i - 1] : null;
  const anterior = i >= 0 && i < todas.length - 1 ? todas[i + 1] : null;
  return (
    <>
      <Link href="/resumos" className="mb-6 inline-flex min-h-11 items-center rounded-lg text-[15px] text-muted hover:text-fg">
        ← Resumos
      </Link>
      <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
        <IndiceSemana itens={c.indice} />
        <div className="min-w-0 max-w-3xl">
          <ArtigoColetanea c={c} />
          <NavegacaoSemanas anterior={anterior} proxima={proxima} />
        </div>
      </div>
    </>
  );
}
