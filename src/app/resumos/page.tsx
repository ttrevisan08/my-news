import type { Metadata } from "next";
import { ListaColetaneas } from "@/components/ListaColetaneas";
import { listarColetaneas } from "@/lib/conteudo";

export const metadata: Metadata = {
  title: "Resumos",
  description: "O resumo de cada semana, do mais recente ao mais antigo.",
};

export default async function Resumos() {
  const todas = await listarColetaneas();
  return (
    <>
      <h1 className="font-serif text-3xl font-bold tracking-tight lg:text-4xl">Resumos</h1>
      <p className="mt-2 text-muted">O resumo de cada semana, do mais recente ao mais antigo. Toque em um para ler.</p>
      {todas.length ? (
        <ListaColetaneas itens={todas} titulo="Todas as semanas" className="mt-8" agrupar />
      ) : (
        <p className="mt-8 text-muted">Ainda não há nenhum resumo por aqui. Volte quando a primeira semana for gerada.</p>
      )}
    </>
  );
}
