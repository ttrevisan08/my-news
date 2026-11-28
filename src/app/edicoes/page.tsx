import type { Metadata } from "next";
import { LinhaDoTempo } from "@/components/LinhaDoTempo";
import { listarEdicoes } from "@/lib/conteudo";
import { diaCurto } from "@/lib/formatar";

export const metadata: Metadata = {
  title: "Edições",
  description: "Linha do tempo das manchetes de cada edição, com filtro por categoria.",
};

export default async function Edicoes() {
  const edicoes = await listarEdicoes();
  const categorias = [...new Set(edicoes.flatMap((e) => e.categorias))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const dias = edicoes.map((e) => ({
    data: e.data,
    rotulo: diaCurto(e.data),
    link: e.link,
    titulo: e.titulo,
    manchetes: e.manchetes,
  }));

  return (
    <>
      <h1 className="font-serif text-3xl font-bold tracking-tight">Edições</h1>
      <p className="mt-2 mb-6 text-muted">As manchetes de cada dia. Toque em uma delas para ler a edição completa no The News.</p>
      {dias.length ? (
        <LinhaDoTempo dias={dias} categorias={categorias} />
      ) : (
        <p className="text-muted">Nenhuma edição coletada ainda.</p>
      )}
    </>
  );
}
