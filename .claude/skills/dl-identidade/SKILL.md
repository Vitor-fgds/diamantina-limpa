---
name: dl-identidade
description: Identidade visual e telas do Diamantina Limpa. Use SEMPRE que criar ou alterar qualquer tela, componente, CSS, ícone, texto de interface ou imagem em frontend/, e ao conferir se uma tela segue o protótipo. Tem o mapa de linhas do protótipo (que nunca deve ser lido inteiro), a tabela de rotas e as regras de tom de voz.
---

# Identidade visual do Diamantina Limpa

A fonte da verdade é o protótipo aprovado `docs/prototipo/index.html` (475 KB, 5.595 linhas). O React deve
ficar **visualmente idêntico** a ele, com as mesmas classes CSS. O que já está pronto no frontend:

| Pronto | Onde | Use assim |
|---|---|---|
| Tokens, base, componentes e telas (CSS do protótipo, inteiro) | `src/estilos/{tokens,componentes,telas}.css` | Classes iguais às do protótipo. CSS novo só com tokens, na seção da tela em `telas.css` |
| 39 componentes React com as classes do protótipo | `src/design-system/` (`index.ts` exporta tudo) | `import { Botao, Cartao } from '../design-system'` |
| Textos das páginas de tipo, bairros, acessibilidade, tipos de reporte | `src/conteudo/` | Não reescreva textos à mão |
| Formatação, distância, busca, validações (com testes) | `src/utils/` | `formatarDias`, `pontosMaisPerto`, `buscarItens`... |
| Tipos da API | `src/tipos/api.ts` | Igual a `docs/API.md` |
| Logos, favicon, 40 ícones SVG | `public/marca/`, `public/icones/` | Logo: `/marca/logo-horizontal.svg`; ícone na tela: `<Icone nome="..." />` |
| Regras completas e uma página por componente | `docs/design-system/` | Leia só a página do componente em dúvida |

## Mapa do protótipo (leia só o trecho; Read está bloqueado, use sed)

```bash
sed -n '2519,2753p' docs/prototipo/index.html     # exemplo: HTML da tela do mapa
```

**Nunca** leia as linhas 8 e 5531–5550 (imagens e dados embutidos em base64, centenas de KB).

| Trecho | Linhas |
|---|---|
| Rotas do protótipo e organização do script (comentário) | 1139–1168 |
| `DADOS` (mesmo formato da API) · contas de demonstração | 1170–1250 |
| Textos e utilitários (já portados para `src/conteudo` e `src/utils`) | 1252–1520 |
| Componentes (já portados para `src/design-system`) | 1760–2318 |
| **HTML das telas** — Início 2322 · Tipo de coleta 2415 · Mapa 2519 · Onde descartar 2755 · Entrar 2821 · Criar conta 2849 · Reportar 2874 · Meus reportes 2993 · Detalhe do reporte 3037 · 404 3101 | 2322–3118 |
| **HTML do admin** — Painel 3120 · Pontos 3166 · Form. ponto 3209 · Rotas 3306 · Editor de rota 3344 · Reportes 3436 · Detalhe 3475 · 404 3553 | 3120–3564 |
| Estrutura: cabeçalho, rodapé, layout do admin, avisos | 3566–3656 |
| Lógica do admin: validações e mensagens (`validarPonto` 3810, `validarRota` 3832, filtros 3848) · salvar e confirmar 3993 · dados das telas 4063 | 3760–4323 |
| Lógica do app: Leaflet 4444 · navegação 4549 · mapa 4649 · perto de mim 4729 · busca 4756 · conta 4793 · reportar 4885–5110 · formulários do admin 4974 | 4324–5139 |
| Dados de cada tela (`renderVals`): busca 5152 · início 5172 · tipo 5193 · busca 5212 · mapa 5233 · reportar 5427 · meus reportes 5472 · detalhe 5487 | 5140–5530 |

Para portar uma tela: leia o HTML dela (tabela acima) e o trecho de `renderVals` que monta os dados. No HTML,
`C(Componente, {...})` vira `<Componente ... />`, `${esc(x)}` vira `{x}`, `${cond ? ... : ''}` vira `{cond && ...}`
e `.map(...)` continua `.map`. `vis.*` são dados que você calcula a partir da API e de `src/utils`.

## Rotas (hash do protótipo → React Router)

| Protótipo | React | Acesso |
|---|---|---|
| `#/` | `/` | público |
| `#/coleta/:tipo` | `/coleta/:tipo` (comum, reciclavel, vidro, eletronico; outro → 404) | público |
| `#/mapa?modo=&tipos=&ponto=&rota=&perto=1` e `#/mapa/rota/:id` | `/mapa` com os mesmos parâmetros (`/mapa/rota/:id` → `/mapa?modo=rotas&rota=:id`) | público |
| `#/onde-descartar?q=` | `/onde-descartar?q=` | público |
| `#/entrar?voltar=&expirou=1&saiu=1` · `#/criar-conta` | `/entrar` · `/criar-conta` | público |
| `#/reportar?lat=&lng=` | `/reportar` | cidadão (visitante → `/entrar?voltar=`) |
| `#/meus-reportes[/:id]` | `/meus-reportes[/:id]` | cidadão (só os dele) |
| `#/admin` · `/pontos[/novo|/:id]` · `/rotas[/nova|/:id]` · `/reportes[/:id]` | iguais, sem `#` | administrador |
| `#/tipos` (link do rodapé) | `/#tipos` (âncora da seção do Início) | público |
| `#/design-system` | não entra no app | – |

## Visual em teste (Fase 15)

Nome do produto na interface: **Separa Aí** (`NOME_SITE` em `src/hooks/useTituloPagina.ts`). Logo: diamante com as 4 peças nas
cores dos tipos e o texto em Jost convertido em contornos (`public/marca/`). "Diamantina Limpa" continua como nome do projeto e nos nomes técnicos.

`src/estilos/tema.css` vem por último e muda o visual do protótipo: primária verde-petróleo, cantos de 6/10/16 px
(`--raio-1..3`, `--raio-pilula`), sombras `--sombra-1..3`, bordas de 1 px, pinos em gota, cabeçalho translúcido e
`--cor-voce` (roxo) para "você" e o caminho traçado. As cores e os traços dos tipos **não** mudam. Enquanto o tema
estiver ativo, as regras 3 (sombra/canto) e de borda abaixo valem com esses tokens. Para voltar ao protótipo, tire o
`@import './tema.css'` de `estilos/index.css`.

## Regras visuais (resumo de `docs/design-system/README.md`)

1. Nunca escreva cor, tamanho de fonte ou espaçamento como número: `var(--cor-texto)`, `var(--espaco-3)`,
   `font: var(--texto-corpo)`. Faltou token? Pergunte antes de inventar.
2. Celular primeiro. Quebras: **600, 1024 e 1280 px** (o cabeçalho vira "Menu" abaixo de 760 px; ajustes finos em
   360 e 480). Repita o número na `@media`. Conteúdo até 1200 px.
3. Só tema claro. Sem sombra, degradê, transparência decorativa ou canto arredondado fora de `--raio-*`.
4. Cores de coleta só para tipo de coleta. Um tipo nunca aparece só pela cor: ícone + nome (+ traço no mapa).
   Texto na cor de um tipo usa `--cor-<tipo>-texto`.
5. Alvos de toque de 48 px (mínimo 44) com 8 px entre eles. Texto corrido 18 px, nada abaixo de 16 px.
6. Toda página termina com `<Rodape>` com a assinatura do projeto ("Projeto Diamantina Inteligente · Engenharia de Software · UFVJM"). Não altere.
7. Todo mapa vem com uma lista equivalente, acessível por teclado e leitor de tela.

## Tom de voz

- Fale com "você", frases curtas, uma ideia por frase. Diga o que fazer, não a regra técnica.
- Botão com verbo e sem ponto final: "Ver no mapa", "Reportar problema", "Tentar de novo".
- Estados começam com a palavra: "Sucesso:", "Atenção:", "Erro:", "Informação:" (o `Aviso` e o `MensagemErro`
  já põem; a mensagem começa com minúscula).
- Erro diz o que houve e o que fazer agora: "Erro: o mapa não carregou. A lista de pontos abaixo continua funcionando."
- Títulos com maiúscula só na primeira palavra. Sem emoji, sem exclamação. Horas "7h30"; datas por extenso.
- Nomes dos tipos sempre: Comum, Reciclável, Vidro, Eletrônico (use `NOME_TIPO`).
- Copie os textos do protótipo palavra por palavra; não "melhore" a redação.
