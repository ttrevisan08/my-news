import Link from "next/link";
import { CartaoFoco } from "@/components/CartaoFoco";
import { CartaoTopico } from "@/components/CartaoTopico";
import { DestaquesSemana } from "@/components/DestaquesSemana";
import { ListaColetaneas } from "@/components/ListaColetaneas";
import { listarColetaneas, obterSemana } from "@/lib/conteudo";
import { periodoSemana } from "@/lib/formatar";
import { topicoPorSlug } from "@/lib/topicos";

export default async function Home() {
  const todas = await listarColetaneas();
  const visao = todas[0] ? await obterSemana(todas[0].semana) : null;

  if (!visao) {
    return (
      <div className="py-16 text-center">
        <h1 className="font-serif text-3xl font-bold">Seu resumo semanal de notícias</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">
          Ainda não há nenhum resumo por aqui. Assim que a primeira semana for gerada, você o verá nesta página.
        </p>
        <Link href="/resumos" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white">
          Ver resumos
        </Link>
      </div>
    );
  }

  const { coletanea, top10, topicos } = visao;
  // Focos do leitor (config: `destaque`) vêm primeiro e não se repetem na grade "Por assunto".
  const focos = topicos.flatMap((resumo) => {
    const topico = topicoPorSlug(resumo.slug);
    return topico?.destaque ? [{ topico, resumo }] : [];
  });
  const demais = topicos.filter((r) => !topicoPorSlug(r.slug)?.destaque);
  return (
    <>
      <header>
        <p className="text-sm font-medium uppercase tracking-wider text-accent">Semana de {periodoSemana(coletanea.semana)}</p>
        <h1 className="mt-2 font-serif text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{coletanea.titulo}</h1>
        {coletanea.resumo && <p className="mt-3 max-w-3xl text-lg leading-snug text-muted lg:text-xl">{coletanea.resumo}</p>}
      </header>

      {focos.length > 0 && (
        <section aria-labelledby="focos" className="mt-8">
          <h2 id="focos" className="font-serif text-2xl font-bold">
            Seus focos
          </h2>
          <p className="mt-1 text-muted">Os assuntos que você mais acompanha, com mais espaço e mais detalhes.</p>
          <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:gap-5">
            {focos.map(({ topico, resumo }) => (
              <li key={topico.slug}>
                <CartaoFoco topico={topico} resumo={resumo} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <DestaquesSemana itens={top10} semana={coletanea.semana} />

      <section aria-labelledby="assuntos" className="mt-10">
        <h2 id="assuntos" className="font-serif text-2xl font-bold">
          {focos.length ? "Mais assuntos da semana" : "Por assunto"}
        </h2>
        <p className="mt-1 text-muted">Escolha um tema para ver o que aconteceu nele durante a semana.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {demais.map((resumo) => {
            const topico = topicoPorSlug(resumo.slug);
            return topico ? (
              <li key={resumo.slug} className="flex">
                <div className="flex-1 [&>a]:h-full">
                  <CartaoTopico topico={topico} resumo={resumo} />
                </div>
              </li>
            ) : null;
          })}
        </ul>
      </section>

      <ListaColetaneas itens={todas.slice(1)} titulo="Resumos anteriores" />

      <p className="mt-10">
        <Link
          href="/resumos"
          className="inline-flex min-h-12 w-full items-center justify-between rounded-2xl border border-line bg-card px-4 font-medium transition-colors hover:border-accent sm:w-auto sm:gap-6"
        >
          Ver todos os resumos <span aria-hidden className="text-accent">→</span>
        </Link>
      </p>
    </>
  );
}
