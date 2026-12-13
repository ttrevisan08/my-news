import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { buscarEdicao, type Edicao as EdicaoColetada } from "./fontes/thenews";
import { buscarNights } from "./fontes/thenews-night";
import { buscarAlJazeera, MIN_PONTOS, TETO_SEMANAL } from "./fontes/aljazeera";
import { buscarTechCrunch } from "./fontes/techcrunch";
import { buscarQuanta } from "./fontes/quanta";
import { mesclarSecoes } from "./fontes/rss";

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

const cache = path.join(".cache", "thenews");
const cacheAj = path.join(".cache", "aljazeera");
const cacheTc = path.join(".cache", "techcrunch");
const cacheQ = path.join(".cache", "quanta");
const idx = path.join("data", "edicoes");

/** Grava o conteúdo completo em .cache (fora do git) e o índice leve em data/edicoes. `nome` = AAAA-MM-DD, AAAA-MM-DD-night ou AAAA-MM-DD-aljazeera. */
async function salvar(ed: EdicaoColetada, nome: string, dirCache = cache) {
  await writeFile(path.join(dirCache, `${nome}.json`), JSON.stringify(ed, null, 2));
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
        ...(s.link ? { link: s.link } : {}),
      };
    }),
  };
  await writeFile(path.join(idx, `${nome}.json`), JSON.stringify(light, null, 2));
  return {
    categorias: light.categorias,
    comImg: light.manchetes.filter((m) => m.imagens.length).length,
    totalImg: light.manchetes.reduce((n, m) => n + m.imagens.length, 0),
  };
}

/**
 * Para fontes de RSS (feeds rolantes): une a edição coletada com o índice já salvo do dia, por link,
 * de modo que rodadas repetidas nunca encolham nem percam itens/imagens. Depois grava como `salvar`.
 */
async function salvarMesclando(ed: EdicaoColetada, nome: string, dirCache: string) {
  try {
    const antigo = JSON.parse(await readFile(path.join(idx, `${nome}.json`), "utf8")) as { manchetes?: EdicaoColetada["secoes"] };
    if (antigo.manchetes?.length) {
      ed = { ...ed, secoes: mesclarSecoes(antigo.manchetes.map((m) => ({ ...m, imagens: m.imagens ?? [], texto: m.texto ?? "" })), ed.secoes) };
    }
  } catch {
    // sem arquivo anterior: nada a mesclar
  }
  return { ed, ...(await salvar(ed, nome, dirCache)) };
}

/** Links (com imagem) já coletados de uma fonte RSS, para não buscar a imagem de novo. */
async function linksComImagem(sufixo: string): Promise<Set<string>> {
  const links = new Set<string>();
  for (const n of await readdir(idx).catch(() => [] as string[])) {
    if (!n.endsWith(`-${sufixo}.json`)) continue;
    const j = JSON.parse(await readFile(path.join(idx, n), "utf8")) as { manchetes?: { link?: string; imagens?: unknown[] }[] };
    for (const m of j.manchetes ?? []) if (m.link && m.imagens?.length) links.add(m.link.split(/[?#]/)[0]);
  }
  return links;
}

async function main() {
  const dia = arg("data");
  const semana = arg("semana") ?? ultimoDomingo();
  for (const v of [dia, arg("semana")]) {
    if (v && !ISO.test(v)) throw new Error(`Data inválida: ${v} (use AAAA-MM-DD)`);
  }
  const datas = dia ? [dia] : Array.from({ length: 7 }, (_, i) => somaDias(semana, i));

  await mkdir(cache, { recursive: true });
  await mkdir(idx, { recursive: true });
  await mkdir(cacheAj, { recursive: true });
  await mkdir(cacheTc, { recursive: true });
  await mkdir(cacheQ, { recursive: true });

  for (const [i, data] of datas.entries()) {
    if (i > 0) await sleep(800);
    try {
      const ed = await buscarEdicao(data);
      if (!ed || !ed.secoes.length) {
        console.log(`${data}: sem edição (404 ou ignorada)`);
        continue;
      }
      const resumo = await salvar(ed, ed.data);
      console.log(`${data}: ${ed.secoes.length} seções, ${resumo.comImg} com imagem (${resumo.totalImg} imagens) — ${resumo.categorias.join(", ")}`);
    } catch (e) {
      console.error(`${data}: erro — ${(e as Error).message}`);
    }
  }

  // The News At Night: descobre pelo sitemap e confirma a data de cada página. --sem-night pula esta etapa.
  if (!args.includes("--sem-night")) {
    const [ini, fim] = dia ? [dia, dia] : [datas[0], datas[datas.length - 1]];
    try {
      const nights = await buscarNights(ini, fim);
      if (!nights.length) console.log("night: nenhuma edição noturna no período");
      for (const n of nights) {
        const r = await salvar(n, `${n.data}-night`);
        console.log(`${n.data} (night): ${n.secoes.length} seções, ${r.comImg} com imagem (${r.totalImg} imagens) — ${r.categorias.join(", ")}`);
      }
    } catch (e) {
      console.error(`night: erro — ${(e as Error).message}`);
    }
  }

  // Al Jazeera English (RSS gratuito): só para Geopolítica e mundo. O feed guarda ~25 itens, então rode ao fim da semana.
  // Curado na coleta: até 5 itens novos por rodada, 1 por tema, sem ruído e com teto de 12 por semana (ver scripts/fontes/aljazeera.ts).
  if (!args.includes("--sem-aljazeera")) {
    const [ini, fim] = dia ? [dia, dia] : [datas[0], datas[datas.length - 1]];
    try {
      const { edicoes, feed, descartes, guardadosNaSemana } = await buscarAlJazeera(ini, fim);
      await writeFile(path.join(cacheAj, `feed-${new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())}.json`), JSON.stringify(feed, null, 2));
      const noFeed = feed.length ? `${feed[feed.length - 1].data} a ${feed[0].data}` : "vazio";
      if (!edicoes.length) console.log(`aljazeera: nenhum item novo de geopolítica entre ${ini} e ${fim} (o feed cobre ${noFeed}, ${feed.length} itens)`);
      console.log(
        `aljazeera: já guardados na semana: ${guardadosNaSemana} (teto semanal ${TETO_SEMANAL}). Descartados — ruído/fora de escopo: ${descartes.ruido + descartes.foraDeEscopo}, ` +
          `poucos pontos (<${MIN_PONTOS}): ${descartes.poucosPontos}, tema repetido na rodada: ${descartes.temaRepetido}, tema já guardado: ${descartes.temaGuardado}, acima do teto: ${descartes.teto}`,
      );
      let total = 0;
      let comImagem = 0;
      for (const e of edicoes) {
        const r = await salvarMesclando(e, `${e.data}-aljazeera`, cacheAj);
        total += r.ed.secoes.length;
        comImagem += r.comImg;
        console.log(`${e.data} (aljazeera): ${r.ed.secoes.length} itens, ${r.comImg} com imagem`);
      }
      if (edicoes.length) console.log(`aljazeera: ${total} itens mantidos, ${comImagem} com imagem (feed: ${feed.length} itens, ${noFeed})`);
    } catch (e) {
      console.error(`aljazeera: erro — ${(e as Error).message}`);
    }
  }

  // TechCrunch (RSS, inglês): Tecnologia e IA / Negócios. --sem-techcrunch pula. Imagens: og:image das páginas (tolerante a falha).
  if (!args.includes("--sem-techcrunch")) {
    const [ini, fim] = dia ? [dia, dia] : [datas[0], datas[datas.length - 1]];
    try {
      const { edicoes, feed, imagensBuscadas } = await buscarTechCrunch(ini, fim, await linksComImagem("techcrunch"));
      let total = 0;
      let comImagem = 0;
      for (const e of edicoes) {
        const r = await salvarMesclando(e, `${e.data}-techcrunch`, cacheTc);
        total += r.ed.secoes.length;
        comImagem += r.comImg;
        console.log(`${e.data} (techcrunch): ${r.ed.secoes.length} itens, ${r.comImg} com imagem`);
      }
      console.log(`techcrunch: ${total} itens no período (${comImagem} com imagem; feed: ${feed.length} itens; ${imagensBuscadas} páginas consultadas para imagem)`);
    } catch (e) {
      console.error(`techcrunch: erro — ${(e as Error).message}`);
    }
  }

  // Quanta Magazine (RSS, inglês): Ciência. --sem-quanta pula. O feed é curto, então a mesclagem por link é essencial.
  if (!args.includes("--sem-quanta")) {
    const [ini, fim] = dia ? [dia, dia] : [datas[0], datas[datas.length - 1]];
    try {
      const { edicoes, feed } = await buscarQuanta(ini, fim);
      let total = 0;
      let comImagem = 0;
      for (const e of edicoes) {
        const r = await salvarMesclando(e, `${e.data}-quanta`, cacheQ);
        total += r.ed.secoes.length;
        comImagem += r.comImg;
        console.log(`${e.data} (quanta): ${r.ed.secoes.length} itens, ${r.comImg} com imagem`);
      }
      console.log(`quanta: ${total} itens no período (${comImagem} com imagem; feed: ${feed.length} itens)`);
    } catch (e) {
      console.error(`quanta: erro — ${(e as Error).message}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});