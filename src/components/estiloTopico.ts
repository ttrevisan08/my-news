import type { CSSProperties } from "react";
import type { Topico } from "@/config/topicos";

/** Define --t-claro/--t-escuro; a classe .topico escolhe a cor conforme o tema. */
export function estiloTopico(t: Topico): CSSProperties {
  return { "--t-claro": t.cor.claro, "--t-escuro": t.cor.escuro } as CSSProperties;
}
