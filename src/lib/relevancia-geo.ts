/**
 * Relevância geopolítica de uma manchete (puro, sem dependências): usado pelo coletor do Al Jazeera
 * (scripts/fontes/aljazeera.ts) e pela camada de renderização (src/lib/semana.ts), para que os dois
 * lados ordenem e filtrem exatamente do mesmo jeito.
 */

/** Esporte, celebridades/lifestyle, bichos e crime comum sem ângulo geopolítico. */
export const FORA_DE_ESCOPO =
  /\b(football|soccer|cricket|tennis|nba|nfl|premier league|champions league|world cup|olympics?|golf|formula (one|1)|grand prix|marathon|celebrit\w*|actor|actress|singer|rapper|film festival|box office|fashion|zoo|cubs?|pets?|recipe|horoscope|murder|serial killer|firing squad|jail sentence|stabbing|mangione|lottery|weather forecast)\b/i;

/** Crimes e tragédias locais, surtos de doença, "explainers" genéricos e formatos ao vivo/vídeo. */
const RUIDO_LOCAL =
  /\b(shooting|shootings|shootout|gunman|gunmen|shot dead|stabbed|stabbing|subway|police custody|in custody|outbreak|virus|quarantin\w*|epidemic|measles|cholera|nipah|bird flu|live updates?|as it happened|watch live|live blog|liveblog|in pictures|photos?:|video:|podcast)\b|^(live|watch|video|listen)\s*:|\b(who is|who are|what we know|what to know|explained|everything you need to know)\b/i;

/** Incidentes cibernéticos e notícias corporativas de tecnologia/negócios (cobertas por TechCrunch/The News). */
const RUIDO_CORPORATIVO =
  /\b(cyber ?security incident|cyber ?attack\w*|cyber ?incident|data breach|ransomware|hacked|hackers?|earnings|quarterly|shares (fall|rise|jump|drop|slump)|stock (price|market)|ipo|startup|layoffs?|app store|smartphone|chatbot|gadget|crypto\w*|bitcoin)\b/i;

/** Se houver ângulo de Estado/segurança nacional, o incidente cibernético deixa de ser "só corporativo". */
const ANGULO_ESTADO = /\b(state-sponsored|nation-state|sanctions?|nato|spy|spies|espionage|military|war|russia\w*|china|chinese|iran\w*|north korea)\b/i;

/** true se a manchete parece ruído para Geopolítica e mundo (crime local, surto, corporativo, "ao vivo"...). */
export function ehRuidoGeo(titulo: string, descricao = ""): boolean {
  if (RUIDO_LOCAL.test(titulo)) return true;
  const t = `${titulo} ${descricao}`;
  if (FORA_DE_ESCOPO.test(t)) return true;
  if (RUIDO_CORPORATIVO.test(titulo) && !ANGULO_ESTADO.test(t)) return true;
  return false;
}

const PONTOS_CONFLITO =
  /\b(war|wars|attack\w*|strikes?|struck|airstrikes?|missiles?|drones?|troops|army|military|ceasefire|truce|killed|kills|bombing|offensive|invasion|siege|hostages?|rebels?|militants?|hezbollah|hamas|houthis?|separatist|coup|nuclear|shot down|downed)\b/gi;
const PONTOS_DIPLOMACIA =
  /\b(talks|summit|sanctions?|diplomat\w*|treaty|negotiat\w*|envoy|ambassador|united nations|\bUN\b|nato|\beu\b|security council|foreign minister|prime minister|president|government|parliament|election\w*|polls?|vote|protest\w*|deadline|tariffs?|embargo|arms|refugees?|migrants?|border)\b/gi;
const REGIOES =
  /\b(gaza|israel|palestin\w*|iran|iraq|syria|lebanon|yemen|ukraine|russia|china|taiwan|venezuela|sudan|pakistan|afghanistan|india|korea|hormuz|nigeria|africa|europe|serbia|gulf|saudi|turkey|egypt|libya|myanmar|haiti)\b/gi;

const contar = (re: RegExp, s: string) => new Set([...s.matchAll(re)].map((m) => m[0].toLowerCase())).size;

/** Relevância geopolítica: conflito pesa mais que diplomacia, que pesa mais que a simples menção a uma região. */
export function pontuar(titulo: string, descricao: string): number {
  const t = `${titulo} ${descricao}`;
  return contar(PONTOS_CONFLITO, t) * 3 + contar(PONTOS_DIPLOMACIA, t) * 2 + contar(REGIOES, t) + contar(PONTOS_CONFLITO, titulo) * 2;
}
