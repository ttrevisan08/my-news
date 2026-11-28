# Rotina semanal

Esta rotina é executada automaticamente toda semana por uma rotina do **Grok Bot** (não pelo Claude Code na nuvem). Ela gera a coletânea da semana e publica o site.

Convenção: `<domingo>` é o domingo que abre a semana, no formato `AAAA-MM-DD` (por exemplo, `2026-11-22`).

## Passos

1. **Coletar as edições.** Rode `npm run coletar -- --semana <domingo>`. O comando salva o conteúdo completo em `.cache/thenews/` e os índices leves (data, título, link e manchetes) em `data/edicoes/`.
2. **Escrever a coletânea.** Leia `.cache/thenews/*.json`, o `perfil.md` e o `content/TEMPLATE-coletanea.md`. Escreva `content/coletaneas/<domingo>.md` seguindo o template, incluindo o frontmatter e a ordem das seções. Leia as diretrizes de escrita no comentário do topo do template.
3. **(Opcional) Em alta no X.** Se tiver acesso, use os trends públicos do X e cruze com as manchetes da semana para preencher a seção "Em alta no X". Sem acesso, mantenha a frase padrão do template.
4. **Validar.** Rode `npm run build && npm run lint`. Corrija o que falhar antes de seguir.
5. **Publicar.** Faça `git add content data`, depois `git commit -m "coletânea <domingo>"` e `git push`. A Vercel faz o deploy automaticamente.

## Regras de direitos autorais

- O repositório guarda apenas **manchetes, links e resumos próprios**, escritos com as palavras da rotina.
- Nunca copie trechos longos nem o texto completo das edições.
- Sempre linke a edição original.
- A pasta `.cache/` guarda o texto completo só para consulta local e **nunca vai para o git** (já está no `.gitignore`). Não use `git add -f` nela.
