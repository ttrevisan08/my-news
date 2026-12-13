import { diaCurto } from "@/lib/formatar";
import { diasSemDestaque, idDia, rotuloFonte, type ResumoTopico } from "@/lib/semana";
import { leadDoItem } from "@/lib/texto-historia";
import { CartaoHistoria } from "./CartaoHistoria";

/**
 * Panorama + destaques da coletânea + cartões das histórias de um tópico.
 * `titulos`: na página do tópico cada bloco tem título e id (alvos do índice); no resumo da semana,
 * o tópico já tem o próprio título e só os dias são rotulados.
 */
export function HistoriasTopico({ resumo, titulos }: { resumo: ResumoTopico; titulos: boolean }) {
  const dias = diasSemDestaque(resumo);
  // Hierarquia: página do tópico h1 > h2 (seção) > h3 (dia) > h4 (cartão);
  // resumo da semana h2 (Por tema) > h3 (tópico) > h4 (dia / cartão de destaque) > h5 (cartão do dia).
  const Sub = titulos ? "h3" : "h4";
  const nivelDestaque = titulos ? 3 : 4;
  const nivelDia = titulos ? 4 : 5;

  return (
    <>
      {resumo.panorama && (
        <section aria-labelledby={titulos ? "panorama" : undefined} className="mt-8 first:mt-4">
          {titulos && (
            <h2 id="panorama" className="font-serif text-2xl font-bold">
              Panorama
            </h2>
          )}
          <div className="prose mt-2" dangerouslySetInnerHTML={{ __html: resumo.panorama }} />
        </section>
      )}

      {resumo.itens.length > 0 && (
        <section aria-labelledby={titulos ? "destaques-topico" : undefined} className="mt-8">
          {titulos && (
            <h2 id="destaques-topico" className="font-serif text-2xl font-bold">
              Destaques
            </h2>
          )}
          <ul className="mt-3 space-y-4">
            {resumo.itens.map((item, k) => {
              const h = resumo.casados[k];
              return (
                <li key={k}>
                  {h ? (
                    <CartaoHistoria historia={h} nivel={nivelDestaque} lead={leadDoItem(item.html)} />
                  ) : (
                    <div className="prose rounded-2xl border border-line bg-card p-4 text-[16px] leading-relaxed" dangerouslySetInnerHTML={{ __html: item.html }} />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {resumo.agrupadas > 0 && (
        <p className="mt-6 text-sm text-muted">
          Mostrando as {resumo.historias} histórias mais relevantes; outras {resumo.agrupadas} manchetes da semana foram agrupadas por tema ou ficaram abaixo do teto.
        </p>
      )}

      {dias.length > 0 && (
        <section aria-labelledby={titulos ? "historias" : undefined} className="mt-10">
          {titulos && (
            <h2 id="historias" className="font-serif text-2xl font-bold">
              {resumo.itens.length ? "Mais histórias da semana" : "Histórias da semana"}
            </h2>
          )}
          {dias.map((d) => (
            <div key={idDia(d)} className="mt-6">
              <Sub id={titulos ? `dia-${idDia(d)}` : undefined} className="text-sm font-semibold uppercase tracking-wider text-muted first-letter:uppercase">
                {diaCurto(d.data)}
                {rotuloFonte(d) && <span className="normal-case"> · {rotuloFonte(d)}</span>}
              </Sub>
              <ul className="mt-2 space-y-4">
                {d.manchetes.map((m) => (
                  <li key={m.manchete}>
                    <CartaoHistoria historia={{ ...m, data: d.data, link: m.link ?? d.link, fonte: d.fonte }} nivel={nivelDia} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
