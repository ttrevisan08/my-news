import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtigoColetanea } from "@/components/ArtigoColetanea";
import { Indice } from "@/components/Indice";
import { NavegacaoSemanas } from "@/components/NavegacaoSemanas";
import { listarColetaneas, obterColetanea, obterResumoSemana } from "@/lib/conteudo";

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
  const r = await obterResumoSemana(semana);
  if (!r) notFound();
  const todas = await listarColetaneas();
  const i = todas.findIndex((x) => x.semana === semana);
  const proxima = i > 0 ? todas[i - 1] : null;
  const anterior = i >= 0 && i < todas.length - 1 ? todas[i + 1] : null;
  return (
    <>
      <Link href="/resumos" className="mb-6 inline-flex min-h-11 items-center rounded-lg text-[15px] text-muted hover:text-fg">
        ← Resumos
      </Link>
      {/* Uma única célula de grid para o índice: ela estica até a altura do artigo e dá curso ao sticky. */}
      <div className="pb-20 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 lg:pb-0">
        <Indice itens={r.indice} titulo="Nesta semana" rotuloAria="Índice desta semana" />
        <div className="min-w-0 max-w-3xl">
          <ArtigoColetanea r={r} />
          <NavegacaoSemanas anterior={anterior} proxima={proxima} />
        </div>
      </div>
    </>
  );
}
