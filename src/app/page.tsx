import Link from "next/link";
import { ArtigoColetanea } from "@/components/ArtigoColetanea";
import { ListaColetaneas } from "@/components/ListaColetaneas";
import { listarColetaneas, obterColetanea } from "@/lib/conteudo";

export default async function Home() {
  const todas = await listarColetaneas();
  const ultima = todas[0] ? await obterColetanea(todas[0].semana) : null;

  if (!ultima) {
    return (
      <div className="py-16 text-center">
        <h1 className="font-serif text-3xl font-bold">Sua coletânea semanal de notícias</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">
          Ainda não há nenhuma coletânea por aqui. Assim que a primeira semana for gerada, você a verá nesta página.
        </p>
        <Link href="/edicoes" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white">
          Ver edições
        </Link>
      </div>
    );
  }

  return (
    <>
      <ArtigoColetanea c={ultima} />
      <ListaColetaneas itens={todas.slice(1)} titulo="Coletâneas anteriores" />
    </>
  );
}
