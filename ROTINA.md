# Rotina semanal

Esta rotina é executada automaticamente toda semana por uma rotina do **Grok Bot** (não pelo Claude Code na nuvem). Ela gera a coletânea da semana e publica o site. O site expõe o resumo de cada semana em `/resumos/<domingo>`, e o arquivo de todas as semanas fica em `/resumos`.

Convenção: `<domingo>` é o domingo que abre a semana, no formato `AAAA-MM-DD` (por exemplo, `2026-11-22`).

## Passos

1. **Coletar as edições.** Rode `npm run coletar -- --semana <domingo>`. O comando salva o conteúdo completo em `.cache/thenews/` e os índices em `data/edicoes/` (data, título, link e, para cada manchete: categoria, `imagens` e `texto`, o corpo da história que o site usa como explicação). Além das 7 edições da manhã, ele busca as edições noturnas (**The News At Night**) e os RSS em inglês do **Al Jazeera** (Geopolítica e mundo), **TechCrunch** (Tecnologia e IA / Negócios) e **Quanta Magazine** (Ciência e saúde); veja "Fontes" abaixo. Use `--sem-night`, `--sem-aljazeera`, `--sem-techcrunch` ou `--sem-quanta` para pular uma dessas etapas. Os coletores de RSS **mesclam por link** com o arquivo do dia já existente: rodar de novo nunca encolhe nem perde itens (os feeds são rolantes). Anote quantas histórias saíram sem imagem na saída do comando: é normal que algumas não tenham.
   - **Nunca deixe de fora gráficos e imagens explicativas.** O índice guarda todas as imagens editoriais de cada história (não só a primeira), com o crédito e um `tipo` (`grafico` ou `foto`). Só são descartados pixels de rastreamento, capas, rodapé, enquete e criativos de patrocinadores (arquivo de marca como Magalu/KTO, ou imagem cujo link tem cara de anúncio: `utm_*`, `partner_id`, domínio de patrocinador). Um gráfico que linka para a fonte **é mantido**. Depois de coletar, confira o resumo de imagens (histórias com imagem e total de imagens): se uma história saiu com menos imagens do que a edição original, ajuste as regras em `scripts/fontes/thenews.ts` (`ARQUIVO_IGNORADO`, `LINK_PATROCINADO`) antes de seguir.
2. **Escrever a coletânea.** Leia `.cache/thenews/*.json` (inclui as noites, `AAAA-MM-DD-night.json`), os índices `data/edicoes/*-aljazeera.json`, `*-techcrunch.json` e `*-quanta.json` (e `.cache/aljazeera|techcrunch|quanta/` se precisar do feed), o `perfil.md` e o `content/TEMPLATE-coletanea.md`. Escreva `content/coletaneas/<domingo>.md` seguindo o template, incluindo o frontmatter e a ordem das seções (veja "Estrutura da coletânea" abaixo). Leia as diretrizes de escrita no comentário do topo do template.
3. **(Opcional) Em alta no X.** Se tiver acesso, use os trends públicos do X e cruze com as manchetes da semana para preencher a seção "Em alta no X". Sem acesso, mantenha a frase padrão do template.
4. **Verificar a coletânea.** Rode `npm run verificar -- content/coletaneas/<domingo>.md`.
   - Qualquer linha `ERRO` precisa ser corrigida antes de seguir (seção faltando, `###` que não é um tópico, item sem link, Top 10 sem exatamente 10 itens...). O comando sai com código 1 nesse caso.
   - Leia as linhas `AVISO`. Em especial, **`categorias SEM tópico`**: são categorias do The News que apareceram nas edições da semana e não estão mapeadas. Elas caem no grupo "Cultura e outros assuntos". Adicione cada uma em `categorias` do tópico certo em `src/config/topicos.ts` (veja abaixo) e rode `verificar` de novo; depois, cubra o assunto em "### Cultura e outros assuntos" ou no grupo correto.
   - **Geopolítica e mundo** tem teto: o `verificar` dá ERRO com mais de 6 itens ou com dois itens do mesmo tema (veja "Teto e relevância de Geopolítica e mundo").
   - **Repetição:** o `verificar` dá ERRO para a mesma matéria (link de TechCrunch, Al Jazeera ou Quanta) repetida em `Por tema`, para bullets quase idênticos e para item do Top 10 longo demais; dá AVISO para bullets semelhantes dentro de um grupo ou entre grupos, para Top 10 parecido com `Por tema`, para seções finais que recontam a notícia, para grupos acima do teto e para coletânea longa. Corrija os ERROS e revise os AVISOS (veja "Sem repetição").
   - Linhas `INFO` indicam tópicos que têm manchetes no índice, mas ainda não têm seção na coletânea.
5. **Validar o site.** Rode `npm run build && npm run lint`. Corrija o que falhar antes de seguir.
6. **Conferir o site.** Você não precisa colar imagens nem explicações no markdown: `/resumos/<domingo>` e `/topicos/<slug>` mostram sozinhas, a partir de `data/edicoes`, as imagens, a explicação curta e o "Ler mais" de cada história (e as imagens do Top 10, quando o item casa com uma história do índice). Fotos aparecem como miniatura; **gráficos e infográficos aparecem sem corte** e todas as imagens adicionais ficam visíveis no cartão (não só atrás do "Ler mais"); tocar numa imagem a amplia. Abra pelo menos uma história com gráfico para conferir. Escreva a coletânea como sempre, com as suas palavras e o link da edição.
7. **Publicar.** Faça `git add content data` (e `src/config/topicos.ts`, se mudou), depois `git commit -m "coletânea <domingo>"` e `git push`. A Vercel faz o deploy automaticamente.

## Regra de idioma (leia antes de escrever)

O leitor fala inglês e português e **não quer que o MyNews traduza notícias em inglês**.

- **Fontes em português** (The News, The News At Night): ficam em português.
- **Fontes em inglês** (Al Jazeera, TechCrunch, Quanta Magazine e qualquer fonte futura): manchete, resumo e explicação ficam em **inglês**, **sem tradução**, tanto no índice `data/edicoes` quanto nos itens da coletânea. O item pode ter um resumo próprio, escrito em inglês, com as suas palavras (nunca copie trechos longos).
- O resto da coletânea (títulos de seções, Panorama, textos de abertura, conectivos, "Para você", "Temas recorrentes") continua em **português**. Em itens de fontes em inglês, só o texto do item (negrito + resumo) fica em inglês; o link segue o padrão `([Al Jazeera](url))`, `([TechCrunch](url))`, `([Quanta Magazine](url))`.
- O site marca esses cartões com um selo discreto "EN" e `lang="en"`; o `verificar` avisa quando um item de fonte em inglês parece estar em português.

## Guias de curadoria das fontes em inglês

Itens por semana na coletânea (os índices em `data/edicoes` trazem mais candidatos; escolha os melhores):

- **TechCrunch** (tech/startups): **~4 a 6 itens**. Os de IA, big techs, chips e segurança vão em `### Tecnologia e IA` (categoria `TECHCRUNCH`); rodadas, aquisições, IPOs e startups vão em `### Negócios` (categoria `TECHCRUNCH STARTUPS`). Os mais relevantes também podem ir no Top 10 e em "Para você" (Tecnologia/Negócios são o foco máximo).
- **Quanta Magazine** (ciência): **~3 a 5 itens** em `### Ciência e saúde` (matemática, física, biologia, computação). Raramente entra no Top 10.
- **Al Jazeera**: **2 a 4** itens em `### Geopolítica e mundo`, em inglês, dentro do teto de 6 itens do tópico (veja "Teto e relevância de Geopolítica e mundo").
- Escreva **título em negrito e resumo em inglês**, e termine com o link: `- **Short title.** One or two sentences in English. ([TechCrunch](https://techcrunch.com/...))` ou `([Quanta Magazine](https://www.quantamagazine.org/...))`. O Panorama do tópico continua em português.
- Conte os índices dessas fontes (`*-aljazeera.json`, `*-techcrunch.json`, `*-quanta.json`) em `edicoes` e liste `TechCrunch` e `Quanta Magazine` em `fontes` no frontmatter, só quando houver item delas na coletânea.

## Teto e relevância de Geopolítica e mundo

Geopolítica é um tópico complementar: **não pode inchar** nem repetir assunto. Regras para escrever `### Geopolítica e mundo`:

- **Máximo de 6 itens por semana**, The News + The News At Night + Al Jazeera juntos.
- **No máximo 1 item por tema/conflito/país.** Atualizações de um mesmo conflito (Israel, Ucrânia–Rússia, Irã/Golfo, Iêmen, Líbano...) viram **um único item** que cobre a semana inteira, mesmo que venham de fontes ou idiomas diferentes (um item do The News e outro do Al Jazeera sobre o mesmo assunto contam como repetição).
- **Relevância mínima:** impacto global, econômico, tecnológico ou no Brasil. Pule atualizações rotineiras de conflitos em andamento, crimes comuns, tragédias locais, política interna sem efeito externo, a menos que seja uma virada de página.
- **Al Jazeera: 2 a 4** desses itens, em inglês, sem traduzir; o restante vem do The News, em português.
- **Ordem de decisão:** escolha primeiro os temas da semana (até 6), depois a melhor fonte para cada um.
- Tecnologia e Negócios continuam com prioridade, com teto de 10 itens cada; os demais grupos têm tetos próprios (veja "Sem repetição").

O que o site e as ferramentas fazem sozinhos:

- **Limite do tópico** (`limite` em `src/config/topicos.ts`, hoje `{ total: 8, porTema: 1 }` em Geopolítica e `{ total: 8, porTema: 2 }` em Economia e política; só Geopolítica usa a pontuação e o filtro de ruído geopolíticos): os itens da coletânea sempre aparecem; as manchetes brutas do índice só completam até 8 cartões e só entram se o tema (dicionário em `src/lib/temas.ts`) ainda não está representado, ficando com a mais relevante (The News, maior pontuação, mais recente). O restante é agrupado e a página mostra um aviso discreto. Isso vale em `/topicos/geopolitica` e em `/resumos/<domingo>`, e o número de "histórias" do card reflete o que é exibido. Para um tema novo ou alias, edite só `TEMAS` em `src/lib/temas.ts`.
- **Coleta:** o Al Jazeera já entra filtrado, com 1 item por tema e teto semanal (veja "Fontes").
- **`npm run verificar`** barra violações em Geopolítica e mundo: **ERRO** com mais de 6 itens ou com dois itens do mesmo tema (listando quais colidem, inclusive pt × en); **AVISO** com mais de 4 itens do Al Jazeera ou Panorama longo.

## Coleta diária

As fontes em inglês (Al Jazeera, TechCrunch, Quanta) têm feeds rolantes que guardam poucos itens, então a rotina **diária** deve rodar `npm run coletar -- --data AAAA-MM-DD --sem-night` (ou a coleta completa do dia) e commitar `data/edicoes`. Como cada coletor mescla por link, a rodada diária só acrescenta; a semanal confere e completa. Sem a coleta diária, o que sair do feed antes do fim da semana se perde.

## Sem repetição: cada informação aparece uma vez só (leia antes de escrever)

O resumo semanal precisa ser enxuto. O leitor reclamou de notícias repetidas ou semelhantes e de informações repetidas ao longo do resumo, que o deixavam bem mais longo do que precisava. Regras obrigatórias:

1. **Cada história entra em um único grupo de `## Por tema`.** Nunca repita o mesmo fato ou notícia em dois `###` diferentes (por exemplo, em Geopolítica e mundo e em Tecnologia e IA, em Brasil e em Economia e política, ou em Tecnologia e IA e em Negócios). Escolha o grupo principal, o mais adequado ao foco da notícia. Se outro grupo precisar citar o assunto no Panorama, faça isso em poucas palavras, sem recontar a notícia.
2. **Um bullet por história, também dentro do mesmo grupo.** Se The News, The News At Night, TechCrunch, Al Jazeera ou Quanta cobriram a mesma história, ou se há ângulos sobrepostos do mesmo fato (por exemplo, a onda de calor e as enchentes do mesmo evento climático), junte tudo em **um único bullet**, com os links de todas as fontes usadas. O idioma segue a fonte principal do bullet: se ela for em inglês, o bullet fica em inglês; se for em português, fica em português, e um link complementar em inglês não vira um segundo bullet. Não crie bullets "guarda-chuva" ("Também no radar", "Meta, dois movimentos") que misturam histórias já contadas em outros bullets.
3. **Papel de cada seção** (o site mostra o Top 10 na home e no topo de `/resumos/<domingo>`; as páginas `/topicos/<slug>` e os grupos de `/resumos/<domingo>` mostram os bullets de `## Por tema`, com imagens e explicação. Por isso a história completa fica em `Por tema`):
   - **Top 10 da semana = manchete + gancho.** Cada item: **título em negrito** + **no máximo 1 frase curta** (até ~25 palavras / ~180 caracteres) dizendo o que aconteceu e por que importa, + link(s). Sem segundo parágrafo, sem lista de números, sem contexto que já está no bullet de `Por tema`. A história completa continua no grupo certo de `Por tema` (é de lá que a página do tópico a lê). Os 10 itens continuam sendo de temas diferentes entre si.
   - **Por tema = a história completa**, uma vez só, no grupo certo (regras 1 e 2).
   - **Temas recorrentes = o padrão da semana.** Diga em quantas edições o assunto apareceu e como evoluiu, em **uma linha** (até ~25 palavras depois do nome do tema). Não reconte fatos, números ou frases já escritos no Top 10 ou em `Por tema`.
   - **Para você = impacto ou ação prática para você.** Comece pelo que muda para você (IA, startups, SaaS B2B, mercado contábil, Porto Alegre/RS) e não reabra a notícia: nada de repetir o que aconteceu, os números ou as frases do Top 10 ou de `Por tema`. No máximo 2 frases por item. Item de fonte em inglês continua em inglês.
   - **Em alta no X = a reação nas redes.** Diga quem comentou (contas/posts reais que você leu) e qual foi o tom do debate, em 1 frase. Não reconte a notícia.
   - **Para acompanhar na próxima semana = o próximo passo.** Uma linha por item, com a data ou o evento esperado, sem recapitular a semana.
   - **Panorama** de cada grupo: 1 a 3 frases de contexto; não liste de novo, uma a uma, as histórias dos bullets.
4. **Teto enxuto por grupo** (itens em `## Por tema`):

| Grupo | Máximo de itens |
| --- | --- |
| Geopolítica e mundo | 6 (ERRO acima disso; 1 por tema/conflito/país) |
| Tecnologia e IA | 10 |
| Negócios | 10 |
| Brasil | 6 |
| Economia e política | 8 (itens curtos, 1 frase) |
| Ciência e saúde | 7 |
| Educação | 4 |
| Cultura e outros assuntos | 5 |

   Tecnologia e IA e Negócios continuam com prioridade: podem ter mais itens e itens mais ricos (2 a 3 frases) que os demais, mas sem passar de 10 e sem virar parede de texto. Prefira menos itens, bem escolhidos, a muitos itens parecidos.
5. **Tamanho total:** mire em até ~3.300 palavras por coletânea (as semanas anteriores tinham ~3.900 a 4.300, boa parte em repetição).
6. **Confira antes de publicar:** rode `npm run verificar -- content/coletaneas/<domingo>.md`. Ele aponta mesma matéria repetida, bullets semelhantes dentro de `Por tema` ou entre grupos, Top 10 longo ou quase copiado de `Por tema`, seções finais que recontam a notícia, tetos por grupo e tamanho total. Corrija todo `ERRO` e revise cada `AVISO` de repetição ou tamanho antes de publicar.

## Prioridades de conteúdo (leia antes de escrever)

1. **Gráficos e imagens explicativas nunca ficam de fora.** O site mostra as imagens do índice sozinho; a sua parte é garantir que o item da coletânea aponte para a edição certa (é isso que casa o item com a história e suas imagens) e citar o gráfico no texto quando ele for o ponto da notícia ("um gráfico do Financial Times mostra...").
2. **Tecnologia e Negócios têm prioridade** (ver `perfil.md`). Na prática:
   - **Top 10:** pelo menos 3 itens de Tecnologia ou Negócios quando a semana tiver notícia relevante nessas áreas (idealmente 4 ou mais). Se as manchetes macro (política, dólar) tomarem o Top 10 inteiro, reveja: tire ou funda itens parecidos. Sem itens nem temas repetidos; Geopolítica segue o teto abaixo e o Al Jazeera só entra se for claramente a maior notícia da semana.
   - **Por tema:** as seções "Tecnologia e IA" e "Negócios" devem ser **mais ricas que a média**: panorama de 2 a 3 frases, mais itens (até 10 cada), 2 a 3 frases por item com os números e nomes que explicam a notícia (valores, empresas, como funciona), sempre com o link da edição.
   - **Para você:** pelo menos metade dos itens ligada a Tecnologia/Negócios (IA, startups, SaaS B2B), com o porquê para você; o resto segue os outros interesses do perfil.
   - **Em alta no X:** priorize os assuntos de Tecnologia e Negócios entre os que estiverem em alta, sem inventar: só o que de fato apareceu nos trends públicos.
   - Itens de Tecnologia e Negócios também podem citar as edições noturnas (links `/p/night-NNN`).

## Fontes

- **The News** (manhã): `https://thenewscc.beehiiv.com/p/DD-MM-AAAA`. Fonte principal, uma edição por dia, com categorias `h6`.
- **The News At Night** (noite): `https://thenewscc.beehiiv.com/p/night-NNN` (fonte `the-news-night`; arquivo `data/edicoes/AAAA-MM-DD-night.json`, ao lado do da manhã, que continua intacto). O coletor descobre os números pelo `sitemap.xml` público (lastmod perto da semana) e **confirma a data lendo cada página** ("26/11/2026" na descrição). A edição noturna não tem `h6`: os blocos são separados por um título "…." e cada um começa com um rótulo em MAIÚSCULAS (NEED TO KNOW, FOTO DO DIA, FECHAMENTO DO MERCADO, COLLAB COM …, ASPAS DO DIA, AROUND THE WEB, EXTRA, DÊNIUS GAMES…) ou com a manchete da notícia (título com minúsculas). O parser (`scripts/fontes/thenews-night.ts`) mantém as notícias, o NEED TO KNOW, a FOTO DO DIA (com a imagem) e o FECHAMENTO DO MERCADO (dólar, bitcoin, euro, Ibovespa...), e descarta COLLAB (anúncio), jogos, enquete, indicação, extras, aspas e redes sociais. Como não há categoria, ela é inferida por palavras-chave (Tecnologia e Negócios pesam mais): é uma heurística de organização, ajustável em `REGRAS_CATEGORIA`. Notícia que não encaixa fica na categoria `NIGHT` (vai para "Cultura e outros assuntos", sem aviso no `verificar`); cada tópico do NEED TO KNOW que é classificado vira um item próprio (só com a manchete) e o restante fica junto em `NEED TO KNOW`, que não entra nos tópicos. No site, a noite aparece como "The News At Night" no dia correspondente, com link para a edição noturna.
- **TechCrunch** (inglês, **não traduzido**; Tecnologia e IA / Negócios): RSS público `https://techcrunch.com/feed/` (devolve 403 sem User-Agent de navegador completo; o coletor usa um; ~20 itens; sem imagens no feed). Fonte `techcrunch`; arquivo `data/edicoes/AAAA-MM-DD-techcrunch.json`. O coletor (`scripts/fontes/techcrunch.ts`) guarda manchete, link, data, descrição curta e a imagem `og:image` da página do artigo (UA de navegador, timeout de 10 s, 3 consultas simultâneas, tolerante a falha; descarta logos, ícones, pixels e imagens de anúncio/patrocinador). Itens de startups/venture/fintech ou com "raises/acquires/IPO..." no título ficam na categoria `TECHCRUNCH STARTUPS` (→ Negócios); o resto em `TECHCRUNCH` (→ Tecnologia e IA). Ignora eventos, patrocinados e promoções. Se o feed ficar instável, a alternativa testada é o Ars Technica (`https://feeds.arstechnica.com/arstechnica/index`, tem `media:content`).
- **Quanta Magazine** (inglês, **não traduzido**; Ciência e saúde): RSS público `https://www.quantamagazine.org/feed/` (HTTP 200; traz poucos itens, com `description` e imagem em `media:content`). Fonte `quanta`; arquivo `data/edicoes/AAAA-MM-DD-quanta.json`; categoria `QUANTA` (→ Ciência e saúde). Fallback se ficar ruim: Nature (`https://www.nature.com/nature.rss`).
- **Al Jazeera** (inglês, **não traduzido**, complementar, só Geopolítica e mundo): RSS público `https://www.aljazeera.com/xml/rss/all.xml` (HTTP 200 com User-Agent de navegador; `https://www.aljazeera.com/rss` redireciona para o mesmo feed). Fonte `al-jazeera`; arquivo `data/edicoes/AAAA-MM-DD-aljazeera.json`. O coletor (`scripts/fontes/aljazeera.ts`) guarda manchete, link da matéria (sem `traffic_source`), data, a descrição curta do feed e no máximo uma imagem (`og:image` da página, crédito `Al Jazeera`) — **não** baixa o corpo da matéria. Filtra esporte, opinião, features/lifestyle, vídeos, blogs ao vivo, ruído (tiroteios e crimes locais, surtos de doença, incidentes cibernéticos e notícias corporativas de tech/negócios, "who is", "what we know") e o que não é geopolítica; exige pelo menos 5 pontos de relevância (`src/lib/relevancia-geo.ts`); guarda no máximo **5 itens novos por execução**, **1 por tema** (`src/lib/temas.ts`, também contra o que já está guardado na mesma semana domingo–sábado, America/Sao_Paulo) e no máximo **12 itens por semana** (os já guardados contam; nada existente é apagado). A saída do `coletar` informa quantos foram descartados por ruído, pontos, tema repetido, tema já guardado e teto. Na coletânea, escolha **2 a 4** desses itens para `### Geopolítica e mundo`, escreva título e resumo em **inglês** (sem traduzir; veja "Regra de idioma") e termine com `([Al Jazeera](https://www.aljazeera.com/...))`. Não coloque essas matérias no Top 10, a menos que alguma seja claramente a maior notícia da semana. Tecnologia e Negócios continuam com prioridade no Top 10, Por tema, Para você e Em alta no X.
  - **Limite do feed:** o RSS público guarda só os ~25 itens mais recentes (quando a janela já passou, o item some). Rode a coleta no **fim da semana** (ou mais de uma vez durante a semana); do contrário, as matérias de segunda a sexta podem já ter saído do feed. Não há API paga nem feeds por seção confiáveis (`/news/rss` etc. deram 404).
- **Não usadas, e por quê:** *The Bizness* (`the-bizness.beehiiv.com`) mostra "Account no longer exists", o feed dá 404 e `business.thenews.com.br` cai num muro de inscrição; *The Tech Drop* é outra newsletter (dicas de consumo), não é da família The News. Fontes em inglês entram só pelos coletores de RSS acima e ficam em inglês.

## Estrutura da coletânea

A home, as páginas `/topicos/<slug>` e `/resumos/<domingo>` leem a coletânea de forma estruturada, então o formato importa. A ordem das seções `##` é:

1. `## Top 10 da semana` (manchete + gancho: **título em negrito** + no máximo 1 frase curta, até ~25 palavras; a história completa fica em `Por tema`, veja "Sem repetição"): lista numerada com **exatamente 10 itens** (o `verificar` dá ERRO com qualquer outro número, item sem link ou título repetido); cada item começa com **título em negrito** e termina com o link da edição. Item de fonte em inglês fica em inglês e termina com `[TechCrunch](url)` etc. No site, os 3 primeiros têm destaque maior e os 7 seguintes aparecem numa lista/grade compacta.
2. `## Por tema`: um `### <Título do tópico>` por tópico, **com o título exatamente igual ao `titulo` de `src/config/topicos.ts`** (sem diferença de maiúsculas ou acentos; o slug também é aceito). Os grupos de hoje estão na lista "Grupos `###` válidos" no fim deste arquivo.
   Dentro de cada um:
   - primeiro um parágrafo de **Panorama** (1 a 3 frases, com as suas palavras: o contexto e por que o assunto importou na semana);
   - depois uma lista com as principais histórias. Cada item: `**Título curto.**` + resumo de 1 a 2 frases + link(s) em markdown para a(s) edição(ões), por exemplo `([edição de 24/11](https://thenewscc.beehiiv.com/p/24-11-2026))`. Itens das fontes em inglês ficam em inglês e usam `([Al Jazeera](https://www.aljazeera.com/...))`, `([TechCrunch](https://techcrunch.com/...))` ou `([Quanta Magazine](https://www.quantamagazine.org/...))`. Quanta (inglês) e saúde/clima do The News (português) dividem o grupo `Ciência e saúde`; cada item mantém o idioma da fonte.
   - **Omita** os grupos sem notícia na semana.
   Tecnologia e IA e Negócios vêm mais completos que os demais (ver "Prioridades de conteúdo").
3. `## Temas recorrentes`, `## Para você`, `## Em alta no X` e `## Para acompanhar na próxima semana`, como no template.

## Tópicos e categorias (`src/config/topicos.ts`)

Esse é o único arquivo a editar para mudar a organização do site. Cada tópico tem `slug`, `titulo`, `descricao`, `emoji`, `cor` e `categorias` (as categorias h6 do The News, como `MUNDO` ou `SAÚDE`, e as das fontes em inglês: `AL JAZEERA`, `TECHCRUNCH`, `TECHCRUNCH STARTUPS`, `QUANTA`; a comparação ignora maiúsculas e acentos).

- **Mapear uma categoria nova** a um tópico existente: acrescente o nome dela em `categorias` desse tópico.
- **Criar um tópico novo**: acrescente um item em `TOPICOS` (a posição define a ordem dos cards, e as páginas `/topicos/<slug>` passam a existir sozinhas). Use o `titulo` dele como `###` nas coletâneas.
- `destaque: true` marca os focos do leitor (hoje **Tecnologia e IA** e **Negócios**): a home os mostra primeiro, em cards grandes na seção "Seus focos", e não os repete na grade "Mais assuntos da semana". Para mudar os focos, mexa só nessa flag.
- `ABERTURA`, `QUICK TAKES` e `NEED TO KNOW` (resto da edição noturna) são ignoradas nas páginas de tópico.
- **Categorias sem mapeamento** não somem: caem no grupo "Cultura e outros assuntos" (o `TOPICO_FALLBACK`, que é o último da lista, sem duplicata), que só aparece na home quando tem conteúdo. Por isso o passo 4 olha a saída do `verificar` e mapeia as categorias novas.

## Como o site usa os dados

- As histórias de cada tópico vêm do índice `data/edicoes/*.json` (manchete, imagens, texto e link da edição) e aparecem como cartões, agrupadas por dia. Um item de "Destaques" da coletânea que corresponde a uma história do índice (mesma edição + palavras em comum) vira o próprio cartão, com a sua frase em "Em resumo", e a história não se repete. Itens sem correspondência continuam como texto. A semana vai de domingo a sábado; o domingo é o nome do arquivo da coletânea.
- A página `/resumos/<domingo>` mostra a coletânea inteira; `/resumos` lista todas as semanas, da mais recente à mais antiga. A home e os tópicos linkam para ela (`/resumos/<domingo>#<slug>`).
- O Panorama e os destaques de cada tópico vêm de `## Por tema` na coletânea.
- O número de "histórias" de um card é a quantidade de cartões exibidos (manchetes do índice no tópico, já com o limite de Geopolítica aplicado); sem índice, é a quantidade de itens da coletânea.

## Regras de direitos autorais

- O repositório guarda apenas **manchetes, links e resumos próprios**, escritos com as palavras da rotina.
- **Exceção intencional:** `data/edicoes/` guarda também o corpo de cada história (campo `texto`, usado como explicação no site) e as URLs das imagens com seus créditos. As imagens são carregadas direto do CDN do Beehiiv (hotlink); nenhum arquivo de imagem é copiado para o repositório. As fontes em inglês guardam só título, link, descrição curta do feed e uma imagem (URL com crédito, em hotlink). Nunca grave texto ou imagem de patrocinador (APRESENTADO POR, COLLAB COM …, Magalu, KTO etc.).
- Na coletânea em markdown, continue sem copiar trechos longos: escreva com as suas palavras.
- Todo cartão e todo item linkam a edição original ("Leia na edição de DD/MM").
- A pasta `.cache/` guarda o texto completo de todas as seções (inclusive patrocinadores e Quick takes) só para consulta local e **nunca vai para o git** (já está no `.gitignore`). Não use `git add -f` nela.

## Índice de navegação

`/resumos/<domingo>` e as páginas de tópico têm um índice sempre acessível: barra lateral fixa no desktop e botão flutuante "Índice" (folha inferior) no celular. Os itens vêm dos títulos da coletânea (`## Top 10`, os `###` de cada tópico, as demais `##`), então o contrato de títulos acima continua valendo.

## Grupos `###` válidos (em "## Por tema")

Use exatamente estes 8 títulos, nesta ordem (o `verificar` dá ERRO para um `###` desconhecido e AVISO quando é só o nome de uma categoria, como "Política"); omita os que não tiverem notícia na semana:

| Título do `###` | Slug (`/topicos/<slug>`) | Categorias que alimentam o grupo |
| --- | --- | --- |
| `### Geopolítica e mundo` | `geopolitica` | MUNDO, AL JAZEERA |
| `### Tecnologia e IA` | `tecnologia` | TECNOLOGIA, TECH, TECHCRUNCH |
| `### Brasil` | `brasil` | BRASIL |
| `### Economia e política` | `economia-politica` | ECONOMIA, POLÍTICA |
| `### Negócios` | `negocios` | NEGÓCIOS, TECHCRUNCH STARTUPS |
| `### Ciência e saúde` | `ciencia-saude` | SAÚDE, QUANTA, CIÊNCIA, MEIO AMBIENTE |
| `### Educação` | `educacao` | EDUCAÇÃO |
| `### Cultura e outros assuntos` | `cultura` | ESPORTES, TENDÊNCIA(S), TRENDING, ENTRETENIMENTO, VARIEDADES, CURTINHAS, DICAS, HAPPY HOUR, FOTO DO DIA, MÍDIA e tudo o que não tem grupo (fallback) |

- **Economia e política é compacta:** no máximo ~8 itens curtos (1 frase), sem redundância (um item só para dólar/ajuste fiscal, outro para o STF etc.) e panorama de 1 a 2 frases. No site, `limite: { total: 8, porTema: 2 }` aplica o mesmo teto aos cartões; o `verificar` avisa acima de 8 itens.
- **Ciência e saúde** reúne saúde, ciência, clima e meio ambiente; os itens do Quanta Magazine continuam em inglês.
- **Cultura e outros assuntos** reúne esportes, cultura, curiosidades e o fallback.
- Grupos extintos (Política, Economia e mercado, Saúde e ciência, Ciência, Clima e meio ambiente, Esportes, Cultura e curiosidades, Outros assuntos) não existem mais; as rotas antigas `/topicos/politica|economia|saude|ciencia|clima|esportes|outros` (e `/topicos/<slug>/<semana>`) redirecionam de forma permanente para o novo grupo (`SLUGS_LEGADOS` em `next.config.ts`).
