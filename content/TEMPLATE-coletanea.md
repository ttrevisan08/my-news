---
semana: "AAAA-MM-DD"
titulo: "Título curto e atraente da semana"
resumo: "Uma frase resumindo a semana."
fontes:
  - The News
  - The News At Night
  - Al Jazeera
  - TechCrunch
  - Quanta Magazine
edicoes: 0
geradoEm: "AAAA-MM-DDTHH:MM:SS-03:00"
---

<!--
DIRETRIZES DE ESCRITA (pode apagar este comentário ao gerar a coletânea)

- Tom: editorial, claro e direto, como um amigo bem informado. Sem sensacionalismo.
- Idioma: português do Brasil (pt-BR) para títulos de seções, Panorama, aberturas e conectivos; trate o leitor por "você".
  REGRA DE IDIOMA: o leitor NÃO quer tradução de notícias em inglês. Itens vindos de fontes em inglês (Al Jazeera, TechCrunch, Quanta Magazine e futuras) ficam em INGLÊS (título em negrito e resumo), sem traduzir. Fontes em português (The News, The News At Night) ficam em português.
- Nunca copie trechos longos das edições. Escreva apenas resumos curtos, com as suas palavras.
- Todo item deve apontar para a edição de origem com um link em markdown.
- Use só o que está em .cache/thenews/*.json; não invente fatos, números ou fontes.
- "Para você" segue o perfil.md: priorize os interesses principais e ignore o que está em "Pouco relevante".
- PRIORIDADE: Tecnologia e Negócios (perfil.md) recebem proporcionalmente mais espaço e profundidade:
  * Top 10: pelo menos 3 itens de Tecnologia ou Negócios (idealmente 4 ou mais) quando a semana tiver notícia relevante; sem itens nem temas repetidos.
  * Por tema: "Tecnologia e IA" e "Negócios" mais ricos que a média (panorama de 2 a 3 frases, mais itens, 2 a 3 frases por item com números, nomes e o "como funciona").
  * Para você: pelo menos metade dos itens ligada a Tecnologia/Negócios.
  * Em alta no X: dê preferência aos assuntos de Tecnologia/Negócios que de fato estiverem em alta (nunca invente).
- NUNCA omita gráficos e imagens explicativas: o site as mostra a partir de data/edicoes, mas só casa o item com a história se o link apontar a edição certa. Cite o gráfico no texto quando ele for o ponto da notícia.
- Fontes: edições da manhã (/p/DD-MM-AAAA), The News At Night (/p/night-NNN) e Al Jazeera (só em Geopolítica e mundo). Itens do The News podem linkar manhã e noite; para a noite use "[The News At Night de DD/MM](https://thenewscc.beehiiv.com/p/night-NNN)". Fontes em inglês, SEM traduzir, cada uma com seu link: Al Jazeera (2 a 4 matérias em Geopolítica e mundo, dentro do teto de 6 itens do tópico, "([Al Jazeera](https://www.aljazeera.com/...))"; fora do Top 10 salvo se for claramente a maior notícia da semana), TechCrunch (~4 a 6 itens de tech/startups em Tecnologia e IA / Negócios, "([TechCrunch](https://techcrunch.com/...))"; podem ir ao Top 10 e a "Para você") e Quanta Magazine (~3 a 5 itens em Ciência e saúde, "([Quanta Magazine](https://www.quantamagazine.org/...))"). Conte manhã, noite e os arquivos `*-aljazeera.json`, `*-techcrunch.json` e `*-quanta.json` em `edicoes`; liste em `fontes` só as que aparecem na coletânea.
- Preencha o frontmatter: semana = domingo que abre a semana (AAAA-MM-DD); edicoes = número de edições usadas.
- Mantenha as seções, os títulos e a ordem exatamente como abaixo. Os "###" de "Por tema" seguem src/config/topicos.ts.
- SEM REPETIÇÃO (o resumo precisa ser enxuto; detalhes em ROTINA.md, "Sem repetição"):
  * Cada história entra em UM único grupo de "Por tema": nunca repita o mesmo fato em dois "###". Escolha o grupo principal.
  * Um bullet por história: se várias fontes ou edições cobriram a mesma história, ou há ângulos sobrepostos do mesmo fato, junte em um bullet só, com todos os links. O idioma segue a fonte principal do bullet.
  * Top 10 = manchete + gancho: título em negrito + no máximo 1 frase curta (até ~25 palavras). A história completa fica em "Por tema" (as páginas de tópico leem só "Por tema").
  * Temas recorrentes: só o padrão da semana (em quantas edições, como evoluiu), uma linha, sem recontar fatos e números.
  * Para você: só o impacto ou a ação prática para você, sem reabrir a notícia. Em alta no X: só a reação nas redes. Para acompanhar: só o próximo passo.
  * Teto de itens por grupo: Geopolítica e mundo 6; Tecnologia e IA 10; Negócios 10; Brasil 6; Economia e política 8; Ciência e saúde 7; Educação 4; Cultura e outros assuntos 5.
- Depois de escrever, rode `npm run verificar -- content/coletaneas/<domingo>.md` e corrija o que ele apontar.
-->


## Top 10 da semana

<!-- Exatamente 10 itens, do mais ao menos importante, sem repetir item nem tema. Cada item = manchete + gancho: título em negrito + NO MÁXIMO 1 frase curta (até ~25 palavras); a história completa fica em "Por tema". No site, os 3 primeiros ganham destaque maior e os 7 seguintes aparecem em lista compacta. Item de fonte em inglês fica em inglês: "**Short title.** One short sentence. [TechCrunch](https://techcrunch.com/...)". -->

1. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
2. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
3. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
4. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
5. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
6. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
7. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
8. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
9. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
10. **Título do item.** Uma frase curta de gancho, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)

## Por tema

<!--
Um "###" por tópico, com o título EXATAMENTE igual ao `titulo` de src/config/topicos.ts
(os 8 grupos válidos, nesta ordem: Geopolítica e mundo, Tecnologia e IA, Brasil, Economia e política, Negócios,
Ciência e saúde, Educação, Cultura e outros assuntos). Não crie outros "###".
Estrutura de cada tópico:
  1. Um parágrafo de PANORAMA (1 a 3 frases, com as suas palavras): o contexto, por que o assunto importou na semana.
  2. Uma lista com as principais histórias. Cada item: **título curto em negrito.** + resumo de 1 a 2 frases + link(s) da edição.
     (Tecnologia e IA e Negócios: panorama de 2 a 3 frases, mais itens e 2 a 3 frases por item.)
GEOPOLÍTICA E MUNDO TEM TETO: máximo 6 itens no total (The News + Al Jazeera), no máximo 1 item por tema/conflito/país
(junte as atualizações de um mesmo conflito em um item que cubra a semana; The News e Al Jazeera sobre o mesmo assunto = um item só)
e só o que tem relevância (impacto global, econômico, tecnológico ou no Brasil). Escolha primeiro os temas, depois a melhor fonte
(Al Jazeera: 2 a 4 itens, em inglês). O `verificar` dá ERRO se passar de 6 itens ou repetir tema.
ECONOMIA E POLÍTICA É COMPACTA: no máximo ~8 itens curtos (1 frase cada), sem redundância (junte dólar, ajuste fiscal, juros e
as decisões do Congresso/STF que tratam do mesmo assunto). CIÊNCIA E SAÚDE reúne saúde, ciência, clima e meio ambiente (Quanta Magazine em inglês).
CULTURA E OUTROS ASSUNTOS reúne esportes, cultura, curiosidades e o que não couber em outro grupo.
Omita os grupos sem notícia na semana. Notícia de categoria sem grupo próprio vai em "### Cultura e outros assuntos".
CADA HISTÓRIA EM UM ÚNICO GRUPO e UM BULLET POR HISTÓRIA (junte fontes e ângulos sobrepostos do mesmo fato).
TETOS: Tecnologia e IA 10, Negócios 10, Brasil 6, Ciência e saúde 7, Educação 4, Cultura e outros assuntos 5.
-->

### Geopolítica e mundo

<!-- Teto: máx. 6 itens, 1 por tema/conflito/país, só com relevância global/econômica/tecnológica/Brasil. Panorama curto (1 a 2 frases). -->

Panorama em 1 a 3 frases: o que dominou o assunto nesta semana e por que importa.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))
- **Short Al Jazeera title.** One or two sentences in English, not translated. ([Al Jazeera](https://www.aljazeera.com/news/...))

### Tecnologia e IA

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))
- **Short TechCrunch title.** One or two sentences in English, not translated (~4 a 6 itens de tech/startups por semana, somando Tecnologia e Negócios). ([TechCrunch](https://techcrunch.com/...))

### Brasil

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Economia e política

<!-- Compacta: máx. ~8 itens curtos (1 frase), sem temas repetidos. Panorama de 1 a 2 frases. -->

Panorama em 1 a 2 frases: economia e política juntas, o que mais pesou na semana.

- **Título curto.** Uma frase. ([edição de DD/MM](https://link-da-edicao))
- **Título curto.** Uma frase. ([edição de DD/MM](https://link-da-edicao))

### Negócios

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))
- **Short TechCrunch startup title.** One or two sentences in English (rodadas, aquisições). ([TechCrunch](https://techcrunch.com/...))

### Ciência e saúde

Panorama em 1 a 3 frases, em português (saúde, ciência, clima e meio ambiente).

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))
- **Short Quanta title.** One or two sentences in English, not translated (~3 a 5 itens por semana). ([Quanta Magazine](https://www.quantamagazine.org/...))

### Educação

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Cultura e outros assuntos

Panorama em 1 a 3 frases (esportes, cultura, curiosidades e assuntos sem grupo próprio).

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

## Temas recorrentes

<!-- Assuntos que apareceram em 3 ou mais edições da semana. Diga em quantas edições cada um surgiu e como evoluiu, em uma linha: o padrão da semana, sem recontar fatos, números ou frases do Top 10 ou de Por tema. -->

- **Assunto** — apareceu em N edições. Uma linha sobre a evolução do tema.

## Para você

<!-- Guiada pelo perfil.md: 4 a 6 itens; pelo menos metade de Tecnologia/Negócios (IA, startups, SaaS B2B). Vá direto ao impacto ou à ação prática para você (no máximo 2 frases), sem reabrir a notícia nem repetir números e frases do Top 10 ou de Por tema. -->

- **Item de Tecnologia ou Negócios.** Por que isso importa para você. ([edição de DD/MM](https://link-da-edicao))
- **Item de Tecnologia ou Negócios.** Por que isso importa para você. ([edição de DD/MM](https://link-da-edicao))
- **Item de outro interesse do perfil (contábil, Porto Alegre/RS, economia, política).** Por que isso importa para você. ([edição de DD/MM](https://link-da-edicao))

## Em alta no X

<!--
Seção preenchida pela rotina do Grok Bot.
Cruze os trends públicos do X (somente o que é público, sem dados de contas) com as manchetes da semana.
Liste de 3 a 5 assuntos que estão em alta no X e conectam com as notícias da coletânea,
em 1 frase cada sobre a reação/debate nas redes (quem comentou e com que tom), sem recontar a notícia, citando a edição relacionada. Dê preferência aos de Tecnologia e Negócios. Não copie posts; descreva o assunto com as suas palavras.
Se não houver acesso aos trends, mantenha a frase abaixo.
-->

Nenhum destaque do X nesta semana.

## Para acompanhar na próxima semana

- Assunto ou evento que deve render desdobramentos: só o próximo passo (data ou evento esperado), em uma linha, sem recapitular a semana.
