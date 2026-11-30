import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { buscarEdicao } from "./fontes/thenews";

const args = process.argv.slice(2);
const arg = (nome: string) => {
  const i = args.indexOf(`--${nome}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const somaDias = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function ultimoDomingo(): string {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const dow = new Date(`${hoje}T12:00:00Z`).getUTCDay(); // 0 = domingo
  return somaDias(hoje, -(dow === 0 ? 7 : dow));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const dia = arg("data");
  const semana = arg("semana") ?? ultimoDomingo();
  for (const v of [dia, arg("semana")]) {
    if (v && !ISO.test(v)) throw new Error(`Data inválida: ${v} (use AAAA-MM-DD)`);
  }
  const datas = dia ? [dia] : Array.from({ length: 7 }, (_, i) => somaDias(semana, i));

  const cache = path.join(".cache", "thenews");
  const idx = path.join("data", "edicoes");
  await mkdir(cache, { recursive: true });
  await mkdir(idx, { recursive: true });

  for (const [i, data] of datas.entries()) {
    if (i > 0) await sleep(800);
    try {
      const ed = await buscarEdicao(data);
      if (!ed || !ed.secoes.length) {
        console.log(`${data}: sem edição (404 ou ignorada)`);
        continue;
      }
      await writeFile(path.join(cache, `${data}.json`), JSON.stringify(ed, null, 2));
      // ABERTURA sem manchete não agrega nada ao índice leve
      const secoesIdx = ed.secoes.filter((s) => !(s.categoria === "ABERTURA" && !s.manchete.trim()));
      const light = {
        data: ed.data,
        fonte: ed.fonte,
        titulo: ed.titulo,
        link: ed.link,
        categorias: [...new Set(secoesIdx.map((s) => s.categoria))],
        // Exceção consciente: o corpo da história (explicação) e as imagens/créditos vão para o índice,
        // porque o .cache não existe em produção. ABERTURA e QUICK TAKES ficam só com a manchete.
        manchetes: secoesIdx.map((s) => {
          const leve = /^(ABERTURA|QUICK TAKES)$/i.test(s.categoria);
          return {
            categoria: s.categoria,
            manchete: s.manchete,
            imagens: leve ? [] : s.imagens,
            texto: leve ? "" : s.texto,
          };
        }),
      };
      await writeFile(path.join(idx, `${data}.json`), JSON.stringify(light, null, 2));
      const comImg = light.manchetes.filter((m) => m.imagens.length).length;
      console.log(`${data}: ${ed.secoes.length} seções, ${comImg} com imagem — ${light.categorias.join(", ")}`);
    } catch (e) {
      console.error(`${data}: erro — ${(e as Error).message}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
