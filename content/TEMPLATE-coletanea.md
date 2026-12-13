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
  * Top 5: pelo menos 1 item de Tecnologia ou Negócios (idealmente 2) quando a semana tiver notícia relevante.
  * Por tema: "Tecnologia e IA" e "Negócios" mais ricos que a média (panorama de 2 a 3 frases, mais itens, 2 a 3 frases por item com números, nomes e o "como funciona").
  * Para você: pelo menos metade dos itens ligada a Tecnologia/Negócios.
  * Em alta no X: dê preferência aos assuntos de Tecnologia/Negócios que de fato estiverem em alta (nunca invente).
- NUNCA omita gráficos e imagens explicativas: o site as mostra a partir de data/edicoes, mas só casa o item com a história se o link apontar a edição certa. Cite o gráfico no texto quando ele for o ponto da notícia.
- Fontes: edições da manhã (/p/DD-MM-AAAA), The News At Night (/p/night-NNN) e Al Jazeera (só em Geopolítica e mundo). Itens do The News podem linkar manhã e noite; para a noite use "[The News At Night de DD/MM](https://thenewscc.beehiiv.com/p/night-NNN)". Fontes em inglês, SEM traduzir, cada uma com seu link: Al Jazeera (2 a 4 matérias em Geopolítica e mundo, dentro do teto de 6 itens do tópico, "([Al Jazeera](https://www.aljazeera.com/...))"; fora do Top 5 salvo se for claramente a maior notícia da semana), TechCrunch (~4 a 6 itens de tech/startups em Tecnologia e IA / Negócios, "([TechCrunch](https://techcrunch.com/...))"; podem ir ao Top 5 e a "Para você") e Quanta Magazine (~3 a 5 itens em Ciência, "([Quanta Magazine](https://www.quantamagazine.org/...))"). Conte manhã, noite e os arquivos `*-aljazeera.json`, `*-techcrunch.json` e `*-quanta.json` em `edicoes`; liste em `fontes` só as que aparecem na coletânea.
- Preencha o frontmatter: semana = domingo que abre a semana (AAAA-MM-DD); edicoes = número de edições usadas.
- Mantenha as seções, os títulos e a ordem exatamente como abaixo. Os "###" de "Por tema" seguem src/config/topicos.ts.
- Depois de escrever, rode `npm run verificar -- content/coletaneas/<domingo>.md` e corrija o que ele apontar.
-->


## Top 5 da semana

1. **Título do item.** Resumo em 2 a 3 linhas, com as suas palavras. [Leia na edição de DD/MM](https://link-da-edicao)
2. **Título do item.** Resumo em 2 a 3 linhas. [Leia na edição de DD/MM](https://link-da-edicao)
3. **Título do item.** Resumo em 2 a 3 linhas. [Leia na edição de DD/MM](https://link-da-edicao)
4. **Título do item.** Resumo em 2 a 3 linhas. [Leia na edição de DD/MM](https://link-da-edicao)
5. **Título do item.** Resumo em 2 a 3 linhas. [Leia na edição de DD/MM](https://link-da-edicao)

## Por tema

<!--
Um "###" por tópico, com o título EXATAMENTE igual ao `titulo` de src/config/topicos.ts
(Geopolítica e mundo, Tecnologia e IA, Brasil, Política, Economia e mercado, Negócios, Saúde e ciência,
Ciência, Clima e meio ambiente, Educação, Esportes, Cultura e curiosidades, Outros assuntos). Siga a ordem desses tópicos.
Estrutura de cada tópico:
  1. Um parágrafo de PANORAMA (1 a 3 frases, com as suas palavras): o contexto, por que o assunto importou na semana.
  2. Uma lista com as principais histórias. Cada item: **título curto em negrito.** + resumo de 1 a 2 frases + link(s) da edição.
     (Tecnologia e IA e Negócios: panorama de 2 a 3 frases, mais itens e 2 a 3 frases por item.)
GEOPOLÍTICA E MUNDO TEM TETO: máximo 6 itens no total (The News + Al Jazeera), no máximo 1 item por tema/conflito/país
(junte as atualizações de um mesmo conflito em um item que cubra a semana; The News e Al Jazeera sobre o mesmo assunto = um item só)
e só o que tem relevância (impacto global, econômico, tecnológico ou no Brasil). Escolha primeiro os temas, depois a melhor fonte
(Al Jazeera: 2 a 4 itens, em inglês). O `verificar` dá ERRO se passar de 6 itens ou repetir tema.
Omita os tópicos sem notícia na semana. Notícia de categoria sem tópico próprio vai em "### Outros assuntos".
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

### Política

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Economia e mercado

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Negócios

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))
- **Short TechCrunch startup title.** One or two sentences in English (rodadas, aquisições). ([TechCrunch](https://techcrunch.com/...))

### Saúde e ciência

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Ciência

Panorama em 1 a 3 frases, em português.

- **Short Quanta title.** One or two sentences in English, not translated (~3 a 5 itens por semana). ([Quanta Magazine](https://www.quantamagazine.org/...))

### Clima e meio ambiente

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Educação

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Esportes

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

### Cultura e curiosidades

Panorama em 1 a 3 frases.

- **Título curto do item.** Resumo de 1 a 2 frases. ([edição de DD/MM](https://link-da-edicao))

## Temas recorrentes

<!-- Assuntos que apareceram em 3 ou mais edições da semana. Diga em quantas edições cada um surgiu. -->

- **Assunto** — apareceu em N edições. Uma linha sobre a evolução do tema.

## Para você

<!-- Guiada pelo perfil.md: 4 a 6 itens; pelo menos metade de Tecnologia/Negócios (IA, startups, SaaS B2B), explicando por que importam para você. -->

- **Item de Tecnologia ou Negócios.** Por que isso importa para você. ([edição de DD/MM](https://link-da-edicao))
- **Item de Tecnologia ou Negócios.** Por que isso importa para você. ([edição de DD/MM](https://link-da-edicao))
- **Item de outro interesse do perfil (contábil, Porto Alegre/RS, economia, política).** Por que isso importa para você. ([edição de DD/MM](https://link-da-edicao))

## Em alta no X

<!--
Seção preenchida pela rotina do Grok Bot.
Cruze os trends públicos do X (somente o que é público, sem dados de contas) com as manchetes da semana.
Liste de 3 a 5 assuntos que estão em alta no X e conectam com as notícias da coletânea,
em 1 a 2 linhas cada, citando a edição relacionada. Dê preferência aos de Tecnologia e Negócios. Não copie posts; descreva o assunto com as suas palavras.
Se não houver acesso aos trends, mantenha a frase abaixo.
-->

Nenhum destaque do X nesta semana.

## Para acompanhar na próxima semana

- Assunto ou evento que deve render desdobramentos, com uma linha de contexto.
