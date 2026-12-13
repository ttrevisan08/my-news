# my news

Seu resumo semanal de notícias. O app reúne, uma vez por semana, um resumo editorial das edições do The News, com destaques, temas recorrentes e uma seção feita para você a partir do seu `perfil.md`.

- **Home (`/`)**: "Seus focos" (Tecnologia e IA e Negócios, em destaque), o Top 10 da semana (3 destaques maiores + 7 em lista compacta) e um card para cada outro grupo.
- **Tópicos (`/topicos/<slug>`)**: panorama, histórias e manchetes da semana de cada grupo. São 8 grupos: Geopolítica e mundo (`geopolitica`), Tecnologia e IA (`tecnologia`), Brasil (`brasil`), Economia e política (`economia-politica`, seção compacta), Negócios (`negocios`), Ciência e saúde (`ciencia-saude`), Educação (`educacao`) e Cultura e outros assuntos (`cultura`, que também recebe o que não tem grupo). Os endereços antigos (`politica`, `economia`, `saude`, `ciencia`, `clima`, `esportes`, `outros`) redirecionam de forma permanente (`next.config.ts`).
- **Resumos (`/resumos`)**: o arquivo de todas as semanas; cada uma em `/resumos/AAAA-MM-DD` (o domingo que abre a semana).

O repositório guarda só manchetes, links e resumos próprios. Leia as edições completas no site do The News.

## Como rodar

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # build de produção
npm run lint
```

## Variáveis de ambiente

- `SITE_PASSWORD` (opcional): quando definida, o site pede senha (Basic Auth). Qualquer usuário serve, a senha precisa ser igual a este valor. Sem a variável, o site é público.

```bash
SITE_PASSWORD=minha-senha npm run dev
```

## Conteúdo

- `data/edicoes/`: índices das edições (gerados por `npm run coletar -- --semana AAAA-MM-DD`): manchetes, imagens (URL + crédito) e o texto de cada história, usados nos cartões do site.
- `content/coletaneas/AAAA-MM-DD.md`: um resumo por semana (publicado em `/resumos/AAAA-MM-DD`), nomeada pelo domingo que abre a semana.
- `content/TEMPLATE-coletanea.md`: modelo das coletâneas.
- `perfil.md`: seus interesses, que guiam a seção "Para você".

Fontes: The News e The News At Night (português) e, em **inglês e sem tradução**, Al Jazeera (Geopolítica), TechCrunch (Tecnologia e Negócios) e Quanta Magazine (Ciência e saúde), todas por RSS público e gratuito. Flags do coletor: `--sem-night`, `--sem-aljazeera`, `--sem-techcrunch`, `--sem-quanta`. As fontes em inglês entram também na **coleta diária** (`npm run coletar -- --data AAAA-MM-DD`): cada coletor mescla por link com o arquivo do dia, então rodar várias vezes nunca perde itens de feeds rolantes.

A geração semanal está descrita em [ROTINA.md](./ROTINA.md).
