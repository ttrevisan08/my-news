import Link from "next/link";
import { periodoSemana } from "@/lib/formatar";

type Vizinha = { semana: string; titulo: string } | null;

const CARTAO =
  "flex min-h-16 flex-col justify-center rounded-xl border border-line bg-card px-4 py-2 transition-colors hover:border-accent";

/** Semana anterior (mais antiga) e próxima (mais recente), com volta ao arquivo. */
export function NavegacaoSemanas({ anterior, proxima }: { anterior: Vizinha; proxima: Vizinha }) {
  return (
    <nav aria-label="Outras semanas" className="mt-14 border-t border-line pt-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {anterior ? (
          <Link href={`/resumos/${anterior.semana}`} className={CARTAO}>
            <span className="text-xs text-muted">← Semana anterior</span>
            <span className="text-[15px] font-medium leading-snug">{periodoSemana(anterior.semana)}</span>
            <span className="line-clamp-1 text-sm text-muted">{anterior.titulo}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
        {proxima ? (
          <Link href={`/resumos/${proxima.semana}`} className={`${CARTAO} sm:text-right`}>
            <span className="text-xs text-muted">Próxima semana →</span>
            <span className="text-[15px] font-medium leading-snug">{periodoSemana(proxima.semana)}</span>
            <span className="line-clamp-1 text-sm text-muted">{proxima.titulo}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
      </div>
      <p className="mt-3 text-center">
        <Link href="/resumos" className="inline-flex min-h-11 items-center rounded-lg px-3 text-[15px] font-medium text-accent hover:underline">
          Ver todos os resumos
        </Link>
      </p>
    </nav>
  );
}
