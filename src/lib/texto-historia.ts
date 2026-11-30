/** Divide o corpo de uma história em: explicação curta (2–4 frases) e o restante (atrás de "Ler mais"). */

const FRASE = /(?<=[.!?…])["”)]?\s+(?=[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ0-9"“(¿¡])/;
const ALVO_FRASES = 3;
const MAX_FRASES = 4;
const MAX_CARACTERES = 520;

export type TextoDividido = { resumo: string; resto: string[] };

export function dividirTexto(texto: string): TextoDividido {
  const paragrafos = texto
    .split(/\n{2,}/)
    .map((p) => p.replace(/^•\s*/, "").trim())
    .filter(Boolean);
  if (!paragrafos.length) return { resumo: "", resto: [] };

  const frases = paragrafos.flatMap((p, i) => p.split(FRASE).map((t) => ({ t: t.trim(), i })));
  const escolhidas: typeof frases = [];
  let chars = 0;
  for (const f of frases) {
    if (escolhidas.length >= MAX_FRASES) break;
    if (escolhidas.length >= ALVO_FRASES && chars >= 200) break;
    if (escolhidas.length >= 2 && chars + f.t.length > MAX_CARACTERES) break;
    escolhidas.push(f);
    chars += f.t.length + 1;
  }
  const resumo = escolhidas.map((f) => f.t).join(" ");
  const restoDoParagrafo = frases
    .slice(escolhidas.length)
    .filter((f) => f.i === escolhidas[escolhidas.length - 1].i)
    .map((f) => f.t)
    .join(" ");
  const ultimo = escolhidas[escolhidas.length - 1].i;
  const resto = [restoDoParagrafo, ...paragrafos.slice(ultimo + 1)].filter(Boolean);
  return { resumo, resto };
}

/** Texto corrido de um item da coletânea sem o título em negrito e sem o "(edição de ...)" final. */
export function leadDoItem(html: string): string {
  return html
    .replace(/<strong>[\s\S]*?<\/strong>/, "")
    .replace(/\s*\(\s*<a [^>]*>[^<]*<\/a>\s*\)\s*/g, " ")
    .replace(/<a [^>]*>[^<]*<\/a>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .replace(/^[.:\s]+/, "")
    .replace(/[\s(]+$/, "")
    .trim();
}
