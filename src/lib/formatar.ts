const base = (iso: string) => new Date(`${iso}T12:00:00Z`);

/** "sexta, 27 de novembro" */
export function diaCurto(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(base(iso))
    .replace("-feira", "");
}

/** "22 de novembro de 2026" */
export function dataLonga(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(base(iso));
}

/** "22 a 28 de novembro" (semana que começa no domingo) */
export function periodoSemana(domingo: string): string {
  const ini = base(domingo);
  const fim = new Date(ini);
  fim.setUTCDate(fim.getUTCDate() + 6);
  const f = (d: Date, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("pt-BR", { ...o, timeZone: "UTC" }).format(d);
  const mesmoMes = ini.getUTCMonth() === fim.getUTCMonth();
  return mesmoMes
    ? `${f(ini, { day: "numeric" })} a ${f(fim, { day: "numeric", month: "long" })}`
    : `${f(ini, { day: "numeric", month: "long" })} a ${f(fim, { day: "numeric", month: "long" })}`;
}

/** "Economia" a partir de "ECONOMIA" */
export function nomeCategoria(c: string): string {
  const t = c.toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** "27/11" a partir de "2026-11-27" */
export function dataCurta(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** Soma dias a uma data ISO (AAAA-MM-DD). */
export function somarDias(iso: string, n: number): string {
  const d = base(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Novembro de 2026" a partir de uma data ISO (mês do primeiro dia da semana). */
export function mesAno(iso: string): string {
  const t = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(base(iso));
  return t.charAt(0).toUpperCase() + t.slice(1);
}
