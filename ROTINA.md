# Rotina semanal

Esta rotina é executada automaticamente toda semana por uma rotina do **Grok Bot** (não pelo Claude Code na nuvem). Ela gera a coletânea da semana e publica o site. O site expõe o resumo de cada semana em `/resumos/<domingo>`, e o arquivo de todas as semanas fica em `/resumos`.

Convenção: `<domingo>` é o domingo que abre a semana, no formato `AAAA-MM-DD` (por exemplo, `2026-11-22`).

## Passos

1. **Coletar as edições.** Rode `npm run coletar -- --semana <domingo>`. O comando salva o conteúdo completo em `.cache/thenews/` e os índices em `data/edicoes/` (data, título, link e, para cada manchete: categoria, `imagens` e `texto`, o corpo da história que o site usa como explicação). Além das 7 edições da manhã, ele busca as edições noturnas (**The News At Night**) e o RSS do **Al Jazeera** (só para Geopolítica e mundo; veja "Fontes" abaixo). Use `--sem-night` ou `--sem-aljazeera` para pular uma dessas etapas. Anote quantas histórias saíram sem imagem na saída do comando: é normal que algumas não tenham.
   - **Nunca deixe de fora gráficos e imagens explicativas.** O índice guarda todas as imagens editoriais de cada história (não só a primeira), com o crédito e um `tipo` (`grafico` ou `foto`). Só são descartados pixels de rastreamento, capas, rodapé, enquete e criativos de patrocinadores (arquivo de marca como Magalu/KTO, ou imagem cujo link tem cara de anúncio: `utm_*`, `partner_id`, domínio de patrocinador). Um gráfico que linka para a fonte **é mantido**. Depois de coletar, confira o resumo de imagens (histórias com imagem e total de imagens): se uma história saiu com menos imagens do que a edição original, ajuste as regras em `scripts/fontes/thenews.ts` (`ARQUIVO_IGNORADO`, `LINK_PATROCINADO`) antes de seguir.
2. **Escrever a coletânea.** Leia `.cache/thenews/*.json` (inclui as noites, `AAAA-MM-DD-night.json`), os índices `data/edicoes/*-aljazeera.json` (e `.cache/aljazeera/` se precisar do feed), o `perfil.md` e o `content/TEMPLATE-coletanea.md`. Escreva `content/coletaneas/<domingo>.md` seguindo o template, incluindo o frontmatter e a ordem das seções (veja "Estrutura da coletânea" abaixo). Leia as diretrizes de escrita no comentário do topo do template.
3. **(Opcional) Em alta no X.** Se tiver acesso, use os trends públicos do X e cruze com as manchetes da semana para preencher a seção "Em alta no X". Sem acesso, mantenha a frase padrão do template.
4. **Verificar a coletânea.** Rode `npm run verificar -- content/coletaneas/<domingo>.md`.
   - Qualquer linha `ERRO` precisa ser corrigida antes de seguir (seção faltando, `###` que não é um tópico, item sem link, Top 5 sem 5 itens...). O comando sai com código 1 nesse caso.
   - Leia as linhas `AVISO`. Em especial, **`categorias SEM tópico`**: são categorias do The News que apareceram nas edições da semana e não estão mapeadas. Elas caem no card "Outros assuntos". Adicione cada uma em `categorias` do tópico certo em `src/config/topicos.ts` (veja abaixo) e rode `verificar` de novo; depois, cubra o assunto em "### Outros assuntos" ou no tópico correto.
   - Linhas `INFO` indicam tópicos que têm manchetes no índice, mas ainda não têm seção na coletânea.
5. **Validar o site.** Rode `npm run build && npm run lint`. Corrija o que falhar antes de seguir.
6. **Conferir o site.** Você não precisa colar imagens nem explicações no markdown: `/resumos/<domingo>` e `/topicos/<slug>` mostram sozinhas, a partir de `data/edicoes`, as imagens, a explicação curta e o "Ler mais" de cada história (e as imagens do Top 5, quando o item casa com uma história do índice). Fotos aparecem como miniatura; **gráficos e infográficos aparecem sem corte** e todas as imagens adicionais ficam visíveis no cartão (não só atrás do "Ler mais"); tocar numa imagem a amplia. Abra pelo menos uma história com gráfico para conferir. Escreva a coletânea como sempre, com as suas palavras e o link da edição.
7. **Publicar.** Faça `git add content data` (e `src/config/topicos.ts`, se mudou), depois `git commit -m "coletânea <domingo>"` e `git push`. A Vercel faz o deploy automaticamente.

## Prioridades de conteúdo (leia antes de escrever)

1. **Gráficos e imagens explicativas nunca ficam de fora.** O site mostra as imagens do índice sozinho; a sua parte é garantir que o item da coletânea aponte para a edição certa (é isso que casa o item com a história e suas imagens) e citar o gráfico no texto quando ele for o ponto da notícia ("um gráfico do Financial Times mostra...").
2. **Tecnologia e Negócios têm prioridade** (ver `perfil.md`). Na prática:
   - **Top 5:** pelo menos 1 item de Tecnologia ou Negócios quando a semana tiver notícia relevante nessas áreas (idealmente 2). Se as manchetes macro (política, dólar) tomarem o Top 5 inteiro, reveja: tire ou funda itens parecidos.
   - **Por tema:** as seções "Tecnologia e IA" e "Negócios" devem ser **mais ricas que a média**: panorama de 2 a 3 frases, mais itens, 2 a 3 frases por item com os números e nomes que explicam a notícia (valores, empresas, como funciona), sempre com o link da edição.
   - **Para você:** pelo menos metade dos itens ligada a Tecnologia/Negócios (IA, startups, SaaS B2B), com o porquê para você; o resto segue os outros interesses do perfil.
   - **Em alta no X:** priorize os assuntos de Tecnologia e Negócios entre os que estiverem em alta, sem inventar: só o que de fato apareceu nos trends públicos.
   - Itens de Tecnologia e Negócios também podem citar as edições noturnas (links `/p/night-NNN`).

## Fontes

- **The News** (manhã): `https://thenewscc.beehiiv.com/p/DD-MM-AAAA`. Fonte principal, uma edição por dia, com categorias `h6`.
- **The News At Night** (noite): `https://thenewscc.beehiiv.com/p/night-NNN` (fonte `the-news-night`; arquivo `data/edicoes/AAAA-MM-DD-night.json`, ao lado do da manhã, que continua intacto). O coletor descobre os números pelo `sitemap.xml` público (lastmod perto da semana) e **confirma a data lendo cada página** ("26/11/2026" na descrição). A edição noturna não tem `h6`: os blocos são separados por um título "…." e cada um começa com um rótulo em MAIÚSCULAS (NEED TO KNOW, FOTO DO DIA, FECHAMENTO DO MERCADO, COLLAB COM …, ASPAS DO DIA, AROUND THE WEB, EXTRA, DÊNIUS GAMES…) ou com a manchete da notícia (título com minúsculas). O parser (`scripts/fontes/thenews-night.ts`) mantém as notícias, o NEED TO KNOW, a FOTO DO DIA (com a imagem) e o FECHAMENTO DO MERCADO (dólar, bitcoin, euro, Ibovespa...), e descarta COLLAB (anúncio), jogos, enquete, indicação, extras, aspas e redes sociais. Como não há categoria, ela é inferida por palavras-chave (Tecnologia e Negócios pesam mais): é uma heurística de organização, ajustável em `REGRAS_CATEGORIA`. Notícia que não encaixa fica na categoria `NIGHT` (vai para "Outros assuntos", sem aviso no `verificar`); cada tópico do NEED TO KNOW que é classificado vira um item próprio (só com a manchete) e o restante fica junto em `NEED TO KNOW`, que não entra nos tópicos. No site, a noite aparece como "The News At Night" no dia correspondente, com link para a edição noturna.
- **Al Jazeera** (inglês, complementar, só Geopolítica e mundo): RSS público `https://www.aljazeera.com/xml/rss/all.xml` (HTTP 200 com User-Agent de navegador; `https://www.aljazeera.com/rss` redireciona para o mesmo feed). Fonte `al-jazeera`; arquivo `data/edicoes/AAAA-MM-DD-aljazeera.json`. O coletor (`scripts/fontes/aljazeera.ts`) guarda manchete, link da matéria (sem `traffic_source`), data, a descrição curta do feed e no máximo uma imagem (`og:image` da página, crédito `Al Jazeera`) — **não** baixa o corpo da matéria. Filtra esporte, opinião, features/lifestyle, vídeos, blogs ao vivo e o que não é geopolítica, e mantém no máximo ~10 candidatos da janela domingo–sábado (America/Sao_Paulo). Na coletânea, escolha **3 a 5** desses itens para `### Geopolítica e mundo`, escreva o resumo em **pt-BR** (trate o leitor por "você") e termine com `([Al Jazeera](https://www.aljazeera.com/...))`. Se o `texto` do índice ainda estiver em inglês, parafraseie os fatos em português no índice também, sem inventar. Não coloque essas matérias no Top 5, a menos que alguma seja claramente a maior notícia da semana. Tecnologia e Negócios continuam com prioridade no Top 5, Por tema, Para você e Em alta no X.
  - **Limite do feed:** o RSS público guarda só os ~25 itens mais recentes (quando a janela já passou, o item some). Rode a coleta no **fim da semana** (ou mais de uma vez durante a semana); do contrário, as matérias de segunda a sexta podem já ter saído do feed. Não há API paga nem feeds por seção confiáveis (`/news/rss` etc. deram 404).
- **Não usadas, e por quê:** *The Bizness* (`the-bizness.beehiiv.com`) mostra "Account no longer exists", o feed dá 404 e `business.thenews.com.br` cai num muro de inscrição; *The Tech Drop* é outra newsletter (dicas de consumo), não é da família The News. Outras fontes em inglês (TechCrunch etc.) continuam de fora: o site é pt-BR. A exceção é o Al Jazeera, e só no tópico de geopolítica, sempre escrito em português.

## Estrutura da coletânea

A home, as páginas `/topicos/<slug>` e `/resumos/<domingo>` leem a coletânea de forma estruturada, então o formato importa. A ordem das seções `##` é:

1. `## Top 5 da semana`: lista numerada; cada item começa com **título em negrito** e termina com o link da edição.
2. `## Por tema`: um `### <Título do tópico>` por tópico, **com o título exatamente igual ao `titulo` de `src/config/topicos.ts`** (sem diferença de maiúsculas ou acentos; o slug também é aceito). Os tópicos de hoje são:
   `Geopolítica e mundo`, `Tecnologia e IA`, `Brasil`, `Política`, `Economia e mercado`, `Negócios`, `Saúde e ciência`, `Clima e meio ambiente`, `Educação`, `Esportes`, `Cultura e curiosidades` e `Outros assuntos`.
   Dentro de cada um:
   - primeiro um parágrafo de **Panorama** (1 a 3 frases, com as suas palavras: o contexto e por que o assunto importou na semana);
   - depois uma lista com as principais histórias. Cada item: `**Título curto.**` + resumo de 1 a 2 frases + link(s) em markdown para a(s) edição(ões), por exemplo `([edição de 24/11](https://thenewscc.beehiiv.com/p/24-11-2026))`. Itens do Al Jazeera usam `([Al Jazeera](https://www.aljazeera.com/...))`.
   - **Omita** os tópicos sem notícia na semana. Política não tem categoria própria no The News, então só aparece se você escrever essa seção.
   Tecnologia e IA e Negócios vêm mais completos que os demais (ver "Prioridades de conteúdo").
3. `## Temas recorrentes`, `## Para você`, `## Em alta no X` e `## Para acompanhar na próxima semana`, como no template.

## Tópicos e categorias (`src/config/topicos.ts`)

Esse é o único arquivo a editar para mudar a organização do site. Cada tópico tem `slug`, `titulo`, `descricao`, `emoji`, `cor` e `categorias` (as categorias h6 do The News, como `MUNDO` ou `SAÚDE`; a comparação ignora maiúsculas e acentos).

- **Mapear uma categoria nova** a um tópico existente: acrescente o nome dela em `categorias` desse tópico.
- **Criar um tópico novo**: acrescente um item em `TOPICOS` (a posição define a ordem dos cards, e as páginas `/topicos/<slug>` passam a existir sozinhas). Use o `titulo` dele como `###` nas coletâneas.
- `destaque: true` marca os focos do leitor (hoje **Tecnologia e IA** e **Negócios**): a home os mostra primeiro, em cards grandes na seção "Seus focos", e não os repete na grade "Mais assuntos da semana". Para mudar os focos, mexa só nessa flag.
- `ABERTURA`, `QUICK TAKES` e `NEED TO KNOW` (resto da edição noturna) são ignoradas nas páginas de tópico.
- **Categorias sem mapeamento** não somem: caem no tópico "Outros assuntos", que só aparece na home quando tem conteúdo. Por isso o passo 4 olha a saída do `verificar` e mapeia as categorias novas.

## Como o site usa os dados

- As histórias de cada tópico vêm do índice `data/edicoes/*.json` (manchete, imagens, texto e link da edição) e aparecem como cartões, agrupadas por dia. Um item de "Destaques" da coletânea que corresponde a uma história do índice (mesma edição + palavras em comum) vira o próprio cartão, com a sua frase em "Em resumo", e a história não se repete. Itens sem correspondência continuam como texto. A semana vai de domingo a sábado; o domingo é o nome do arquivo da coletânea.
- A página `/resumos/<domingo>` mostra a coletânea inteira; `/resumos` lista todas as semanas, da mais recente à mais antiga. A home e os tópicos linkam para ela (`/resumos/<domingo>#<slug>`).
- O Panorama e os destaques de cada tópico vêm de `## Por tema` na coletânea.
- O número de "histórias" de um card é a quantidade de manchetes do índice no tópico; sem índice (Política, por exemplo), é a quantidade de itens da coletânea.

## Regras de direitos autorais

- O repositório guarda apenas **manchetes, links e resumos próprios**, escritos com as palavras da rotina.
- **Exceção intencional:** `data/edicoes/` guarda também o corpo de cada história (campo `texto`, usado como explicação no site) e as URLs das imagens com seus créditos. As imagens são carregadas direto do CDN do Beehiiv (hotlink); nenhum arquivo de imagem é copiado para o repositório. Nunca grave texto ou imagem de patrocinador (APRESENTADO POR, COLLAB COM …, Magalu, KTO etc.).
- Na coletânea em markdown, continue sem copiar trechos longos: escreva com as suas palavras.
- Todo cartão e todo item linkam a edição original ("Leia na edição de DD/MM").
- A pasta `.cache/` guarda o texto completo de todas as seções (inclusive patrocinadores e Quick takes) só para consulta local e **nunca vai para o git** (já está no `.gitignore`). Não use `git add -f` nela.

## Índice de navegação

`/resumos/<domingo>` e as páginas de tópico têm um índice sempre acessível: barra lateral fixa no desktop e botão flutuante "Índice" (folha inferior) no celular. Os itens vêm dos títulos da coletânea (`## Top 5`, os `###` de cada tópico, as demais `##`), então o contrato de títulos acima continua valendo.
