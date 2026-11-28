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
