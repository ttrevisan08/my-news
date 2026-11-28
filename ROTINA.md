# Rotina semanal

Esta rotina é executada automaticamente toda semana por uma rotina do **Grok Bot** (não pelo Claude Code na nuvem). Ela gera a coletânea da semana e publica o site. O site expõe o resumo de cada semana em `/resumos/<domingo>`, e o arquivo de todas as semanas fica em `/resumos`.

Convenção: `<domingo>` é o domingo que abre a semana, no formato `AAAA-MM-DD` (por exemplo, `2026-11-22`).

## Passos

1. **Coletar as edições.** Rode `npm run coletar -- --semana <domingo>`. O comando salva o conteúdo completo em `.cache/thenews/` e os índices leves (data, título, link e manchetes) em `data/edicoes/`.
2. **Escrever a coletânea.** Leia `.cache/thenews/*.json`, o `perfil.md` e o `content/TEMPLATE-coletanea.md`. Escreva `content/coletaneas/<domingo>.md` seguindo o template, incluindo o frontmatter e a ordem das seções (veja "Estrutura da coletânea" abaixo). Leia as diretrizes de escrita no comentário do topo do template.
3. **(Opcional) Em alta no X.** Se tiver acesso, use os trends públicos do X e cruze com as manchetes da semana para preencher a seção "Em alta no X". Sem acesso, mantenha a frase padrão do template.
4. **Verificar a coletânea.** Rode `npm run verificar -- content/coletaneas/<domingo>.md`.
   - Qualquer linha `ERRO` precisa ser corrigida antes de seguir (seção faltando, `###` que não é um tópico, item sem link, Top 5 sem 5 itens...). O comando sai com código 1 nesse caso.
   - Leia as linhas `AVISO`. Em especial, **`categorias SEM tópico`**: são categorias do The News que apareceram nas edições da semana e não estão mapeadas. Elas caem no card "Outros assuntos". Adicione cada uma em `categorias` do tópico certo em `src/config/topicos.ts` (veja abaixo) e rode `verificar` de novo; depois, cubra o assunto em "### Outros assuntos" ou no tópico correto.
   - Linhas `INFO` indicam tópicos que têm manchetes no índice, mas ainda não têm seção na coletânea.
5. **Validar o site.** Rode `npm run build && npm run lint`. Corrija o que falhar antes de seguir.
6. **Publicar.** Faça `git add content data` (e `src/config/topicos.ts`, se mudou), depois `git commit -m "coletânea <domingo>"` e `git push`. A Vercel faz o deploy automaticamente.

## Estrutura da coletânea

A home, as páginas `/topicos/<slug>` e `/resumos/<domingo>` leem a coletânea de forma estruturada, então o formato importa. A ordem das seções `##` é:

1. `## Top 5 da semana`: lista numerada; cada item começa com **título em negrito** e termina com o link da edição.
2. `## Por tema`: um `### <Título do tópico>` por tópico, **com o título exatamente igual ao `titulo` de `src/config/topicos.ts`** (sem diferença de maiúsculas ou acentos; o slug também é aceito). Os tópicos de hoje são:
   `Geopolítica e mundo`, `Tecnologia e IA`, `Brasil`, `Política`, `Economia e mercado`, `Negócios`, `Saúde e ciência`, `Clima e meio ambiente`, `Educação`, `Esportes`, `Cultura e curiosidades` e `Outros assuntos`.
   Dentro de cada um:
   - primeiro um parágrafo de **Panorama** (1 a 3 frases, com as suas palavras: o contexto e por que o assunto importou na semana);
   - depois uma lista com as principais histórias. Cada item: `**Título curto.**` + resumo de 1 a 2 frases + link(s) em markdown para a(s) edição(ões), por exemplo `([edição de 24/11](https://thenewscc.beehiiv.com/p/24-11-2026))`.
   - **Omita** os tópicos sem notícia na semana. Política não tem categoria própria no The News, então só aparece se você escrever essa seção.
3. `## Temas recorrentes`, `## Para você`, `## Em alta no X` e `## Para acompanhar na próxima semana`, como no template.

## Tópicos e categorias (`src/config/topicos.ts`)

Esse é o único arquivo a editar para mudar a organização do site. Cada tópico tem `slug`, `titulo`, `descricao`, `emoji`, `cor` e `categorias` (as categorias h6 do The News, como `MUNDO` ou `SAÚDE`; a comparação ignora maiúsculas e acentos).

- **Mapear uma categoria nova** a um tópico existente: acrescente o nome dela em `categorias` desse tópico.
- **Criar um tópico novo**: acrescente um item em `TOPICOS` (a posição define a ordem dos cards, e as páginas `/topicos/<slug>` passam a existir sozinhas). Use o `titulo` dele como `###` nas coletâneas.
- `ABERTURA` e `QUICK TAKES` são ignoradas nas páginas de tópico (`QUICK TAKES` é simplesmente ignorada).
- **Categorias sem mapeamento** não somem: caem no tópico "Outros assuntos", que só aparece na home quando tem conteúdo. Por isso o passo 4 olha a saída do `verificar` e mapeia as categorias novas.

## Como o site usa os dados

- "Manchetes da semana" de cada tópico vêm do índice `data/edicoes/*.json` (manchete + link da edição), agrupadas por dia. A semana vai de domingo a sábado; o domingo é o nome do arquivo da coletânea.
- A página `/resumos/<domingo>` mostra a coletânea inteira; `/resumos` lista todas as semanas, da mais recente à mais antiga. A home e os tópicos linkam para ela (`/resumos/<domingo>#<slug>`).
- O Panorama e os destaques de cada tópico vêm de `## Por tema` na coletânea.
- O número de "histórias" de um card é a quantidade de manchetes do índice no tópico; sem índice (Política, por exemplo), é a quantidade de itens da coletânea.

## Regras de direitos autorais

- O repositório guarda apenas **manchetes, links e resumos próprios**, escritos com as palavras da rotina.
- Nunca copie trechos longos nem o texto completo das edições.
- Sempre linke a edição original.
- A pasta `.cache/` guarda o texto completo só para consulta local e **nunca vai para o git** (já está no `.gitignore`). Não use `git add -f` nela.
