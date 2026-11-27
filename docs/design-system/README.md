> Cópia do design system "Diamantina Limpa". Neste repositório: componentes React em `frontend/src/design-system/` (39 componentes, portados da versão final do protótipo), estilos em `frontend/src/estilos/` (`tokens.css`, `componentes.css`, `telas.css`, tirados do protótipo), logos em `frontend/public/marca/`, ícones em `frontend/public/icones/`. Onde este texto citar `components/bundle.css`, `bundle.js` ou canvas, vale o equivalente acima.

Diamantina Limpa é o aplicativo web responsivo, usado principalmente no celular, que informa moradores, estudantes e turistas de Diamantina (MG) sobre a coleta de lixo: tipos de coleta e como descartar, mapa com pontos de coleta e rotas dos caminhões, a busca "Onde descarto isso?" e o reporte de problemas pela comunidade. Faz parte do projeto acadêmico Diamantina Inteligente (Engenharia de Software, UFVJM). O público inclui pessoas idosas e com baixa visão: toda tela precisa ser legível e fácil de tocar antes de ser bonita.

## Como usar este sistema

- Carregue, nesta ordem: `tokens.css` (cores, espaços, raios, bordas e demais tokens) e depois `components/bundle.css` (fontes do Google Fonts, atalhos de tipografia, ícones e todos os componentes).
- Os componentes existem de dois jeitos que dão o mesmo resultado: como marcação HTML com classes CSS e como componentes React. O README de cada componente (`components/<Componente>/README.md`) traz os dois.
- React: `components/bundle.js` define `window.DiamantinaLimpa` (React 18), com os 19 componentes e `TIPOS_COLETA`. Props em `components/index.d.ts`; o código-fonte em TypeScript está em `components/src/`. Num app, copie `components/src/` para o projeto e importe de lá.
- HTML: copie a marcação do README e troque só o texto. Use isso em telas estáticas e protótipos; no app, prefira os componentes React.
- Ponha a classe `dl` no elemento raiz (`<body class="dl">` ou o contêiner da tela). Ela aplica a fonte, a cor do texto, o fundo e o anel de foco.
- Use as variáveis pelo nome (`var(--cor-primaria)`, `var(--espaco-3)`); nunca copie o valor hexadecimal para o código.
- Num canvas de Design, copie `tokens.css`, `components/bundle.css` e `components/bundle.js` para a pasta do sistema no canvas e ligue os três, nessa ordem, no `<head>` de cada prancheta; monte os componentes com `x-import` (`DiamantinaLimpa.Botao` etc.). Logos e ícones são uploads: use o `/_blob/<id>` listado em Ativos.
- Só tema claro. Todo texto em português do Brasil.

## Conteúdo e tom de voz

- Fale com "você", em frases curtas, uma ideia por frase. Escreva para quem não conhece o assunto: "Pilhas e baterias nunca vão no lixo comum."
- Diga o que fazer, não a regra técnica: "Leve até o ponto de eletrônicos mais próximo", não "Descarte conforme a Resolução CONAMA 275".
- Botões dizem a ação com um verbo, sem ponto final: "Ver no mapa", "Reportar problema", "Tentar de novo".
- Estados sempre começam com uma palavra: "Sucesso:", "Atenção:", "Erro:", "Informação:". Nunca só a cor.
- Mensagem de erro diz o que houve e o que fazer agora: "Erro: o mapa não carregou. A lista de pontos abaixo continua funcionando."
- Títulos com maiúscula só na primeira palavra e em nomes próprios. Caixa alta só nos rótulos em `--fonte-mono`.
- Sem emoji, sem exclamação, sem gíria. Datas por extenso ("quinta-feira"), horas no formato "7h30".
- Nomes de tipo de coleta sempre escritos igual: Comum, Reciclável, Vidro, Eletrônico.

## Fundamentos visuais

### Cor

- Fundo da página em `cor-fundo`; cartões, campos e diálogos em `cor-superficie`; texto em `cor-texto` e texto de apoio em `cor-texto-suave`.
- `cor-primaria` (Tinta) é o botão principal, o rodapé e o logotipo. Texto sobre ela em `cor-sobre-primaria`; texto secundário sobre ela em `cor-sobre-primaria-suave`.
- `cor-pedra` (o calçamento de quartzito) é só fundo de faixa e de ilustração do estado vazio; o hover do botão secundário também usa Pedra.
- `cor-linha` é separador decorativo. Nunca é borda de controle: campos e chips usam `cor-borda-campo` com 2 px.
- Estados: `cor-sucesso`, `cor-aviso`, `cor-erro` e `cor-info` para texto e ícone, sempre sobre o fundo claro do mesmo estado (`-fundo`) ou sobre branco, sempre com ícone e palavra.
- Não use as cores de coleta para nada que não seja tipo de coleta, nem a cor da marca para indicar um tipo.

### Os quatro tipos de coleta

Cores fixas, próximas da CONAMA 275. Cada tipo é sempre reconhecido por cor, ícone, nome escrito e padrão de traço juntos.

| Tipo | O que vai | `-cor` (pino, linha, ícone) | `-texto` (texto, borda) | Ícone | Traço da rota |
| --- | --- | --- | --- | --- | --- |
| Comum | rejeito e orgânico | `cor-comum` #7D8790, ícone branco | `cor-comum-texto` #4E5862 | lixeira (`i-comum`) | sólido (`traco-comum`) |
| Reciclável | papel, plástico, metal | `cor-reciclavel` #1A56B8, ícone branco | `cor-reciclavel-texto` | setas em ciclo (`i-reciclavel`) | tracejado (`traco-reciclavel`) |
| Vidro | garrafas, potes, frascos | `cor-vidro` #0D6630, ícone branco | `cor-vidro-texto` | garrafa (`i-vidro`) | pontilhado (`traco-vidro`) |
| Eletrônico | eletrônicos, pilhas, baterias | `cor-eletronico` #F2912B, ícone Tinta | `cor-eletronico-texto` #9C4705 | pilha (`i-eletronico`) | traço-ponto (`traco-eletronico`) |

- Aplique a classe `tipo-comum`, `tipo-reciclavel`, `tipo-vidro` ou `tipo-eletronico` no componente: ela define `--tipo-cor`, `--tipo-texto`, `--tipo-clara`, `--tipo-icone` e `--tipo-traco` para chip, selo, marcador e legenda.
- Texto na cor de um tipo usa sempre a variante `-texto` (todas passam de 6:1 no branco). A `-cor` pura é só para preenchimento, linha e ícone.
- O laranja de Eletrônico tem 2,4:1 no branco: pinos e rotas levam sempre contorno Tinta, e o ícone sobre ele é Tinta, nunca branco.
- Rotas no mapa: linha de 6 px na cor do tipo, com o mesmo `stroke-dasharray` desenhado antes em Tinta com 9 px (contorno) e uma faixa branca de 14 px por baixo. Pontilhado e traço-ponto usam `stroke-linecap: round`.
- A base do mapa não tem azul nem verde: quadras cinza claro, ruas brancas, praças em Pedra. Água e áreas verdes ficam em tons neutros para não competir com Reciclável e Vidro.
- Em deuteranopia e protanopia a menor diferença entre dois tipos é ΔE2000 25. Em tritanopia azul e verde ficam próximos: o traço e o ícone resolvem.

### Tipografia

- Três famílias do Google Fonts, com acentuação completa: Jost (`--font-titulo`) em títulos e no logotipo; Hanken Grotesk (`--font-texto`) em texto, botões e formulários; IBM Plex Mono (`--font-mono`) só em sobretítulos em caixa alta e nomes de token.
- Texto corrido em `texto-corpo` (18/28). Nada abaixo de `texto-apoio` (16/24), nem legenda, nem nota.
- Títulos: `texto-display` (40/46; no celular `texto-display-celular`, 32/38), `texto-titulo` (28/34), `texto-subtitulo` (22/30).
- `texto-rotulo` (mono 14/20, caixa alta) nunca carrega informação que a pessoa precisa para agir.
- No CSS, use os atalhos `font: var(--texto-corpo)` etc. de `bundle.css`, ou as classes `.texto-corpo` etc. de `tokens.css`.
- Linhas de até 65 caracteres (`largura-texto`), alinhadas à esquerda, nunca justificadas. Negrito 600 para destacar; sublinhado só em link.
- O app respeita o zoom do navegador até 200% sem cortar texto.

### Espaço e layout

- Escala de `espaco-1` a `espaco-7` (4, 8, 16, 24, 40, 64, 96 px). Cartões com `espaco-4` por dentro; margem lateral mínima `espaco-3` no celular.
- Entre seções: `espaco-6` no celular, `espaco-7` no computador.
- Celular primeiro. Pontos de quebra: `quebra-tablet` 600 px, `quebra-desktop` 1024 px, `quebra-largo` 1280 px; conteúdo limitado a `largura-conteudo` (1200 px). Variáveis não funcionam dentro de `@media`: repita o número.
- Celular: uma coluna, mapa em tela cheia, legenda recolhida. Computador: lista à esquerda, mapa à direita.

### Forma, bordas e sombras

- Cantos retos (`raio-0`) em botões, cartões, diálogos e imagens; `raio-1` (2 px) em campos, chips, selos e pinos; `raio-circulo` só em pontos de status.
- `borda-1` em Linha separa cartões e seções. `borda-2` em `cor-borda-campo` contorna campos e chips. `borda-3` marca o item atual do menu.
- Nenhuma sombra (`sombra`: none). Aviso, diálogo e legenda flutuam com `borda-2` em `cor-texto`.
- Fundos chapados. Sem degradê, textura, transparência decorativa ou blur. A única transparência é `cor-veu`, atrás do diálogo.

### Foco, toque e movimento

- Foco: anel sólido de `foco-largura` (3 px) em `cor-foco`, afastado `foco-afastamento` (2 px), só em `:focus-visible`. Sobre Tinta o anel é `cor-foco-inverso` (Âmbar, 7,2:1).
- Todo controle tem `alvo-toque` (48 px) de altura; nada clicável abaixo de `alvo-minimo` (44 px). Deixe 8 px entre alvos vizinhos.
- Transições de `transicao` (120 ms) só em cor e borda. O esqueleto de carregamento pulsa devagar e para com `prefers-reduced-motion`.
- Desabilitado usa `cor-superficie-baixa`, `cor-texto-desabilitado` e `cor-borda-desabilitada`, com cursor `not-allowed`. Não use opacidade.

### Acessibilidade (WCAG 2.1 AA)

- Texto 4,5:1 sobre o fundo onde está; bordas de controle, ícones com significado e anel de foco 3:1. As notas de cada cor dizem sobre quais fundos ela passa.
- Rótulo visível em todo campo (`<label>`), dica abaixo, erro com `aria-invalid="true"` e `aria-describedby` apontando para a mensagem.
- Botão só com ícone sempre tem `aria-label`. Ícones decorativos têm `aria-hidden="true"`.
- Chips de filtro são `<button aria-pressed>`; o menu do celular usa `aria-expanded`; aviso usa `role="status"` (ou `role="alert"` no erro); diálogo usa `role="dialog"` e `aria-modal="true"`.
- Cada pino de mapa tem `aria-label` com tipo, nome e estado. O mapa sempre vem acompanhado de uma lista com os mesmos pontos.

## Iconografia

- Conjunto próprio de 24 ícones em traço de 2 px, grade de 24 px, cantos e pontas retos, como as letras da marca. SVGs no grupo Ícones; no CSS, como máscara que herda a cor do texto.
- Uso: `<span class="icone i-busca" aria-hidden="true"></span>`. Tamanhos: padrão 24 px, `icone--20`, `icone--32`, `icone--48`.
- Ícones dos tipos: `i-comum`, `i-reciclavel`, `i-vidro`, `i-eletronico`. Interface: `i-busca`, `i-menu`, `i-fechar`, `i-check`, `i-chevron`, `i-seta`, `i-mais`, `i-local`, `i-mapa`, `i-caminhao`, `i-camera`, `i-megafone`, `i-excluir`. Estados: `i-sucesso`, `i-aviso`, `i-erro`, `i-info`, `i-relogio` (Aberto), `i-ponto` (Ativo), `i-pausa` (Inativo).
- Sem emoji e sem ícones de outras bibliotecas. Se faltar um ícone, desenhe no mesmo traço e peça aprovação.

## Logotipo

- O símbolo é um diamante lapidado: a coroa sólida é a mesa da pedra e lembra o telhado do casario; o contorno de baixo vira uma seta que volta para a ponta, o ciclo do descarte. A palavra é "Diamantina" em Jost 600 e "Limpa" em Jost 400, em curvas.
- `logo-horizontal.svg` (Tinta) sobre fundos claros; `logo-horizontal-negativo.svg` (Névoa) sobre Tinta; `simbolo.svg` e `simbolo-negativo.svg` em espaços pequenos; `favicon.svg` na aba e no ícone do app.
- Área livre em volta igual à altura da coroa do símbolo. Largura mínima do logotipo: 160 px; símbolo: 24 px; abaixo disso, favicon.
- O logotipo é só Tinta ou Névoa. Nunca nas cores de coleta ou de estado; sem degradê, sombra, contorno, rotação ou distorção; nunca direto sobre foto ou mapa sem uma faixa sólida por trás.

## Assinatura

- Todo rodapé termina com "Projeto Diamantina Inteligente · Engenharia de Software · UFVJM". Veja o componente Rodape.

## Componentes

Todos com estados normal, foco visível, desabilitado e erro quando se aplicam. A marcação de cada um está no README do componente.

- Ações: Botao (primário, secundário, perigo, só ícone).
- Formulários: CampoTexto (inclui a busca), AreaTexto, Select, Checkbox, ChipFiltro.
- Exibição: SeloTipo, SeloStatus, Cartao, Icone.
- Feedback: Aviso (toast), Dialogo, EstadoVazio, Carregando (esqueleto), MensagemErro.
- Navegação: Cabecalho (vira botão "Menu" abaixo de 760 px de largura), Rodape.
- Mapa: MarcadorMapa, LegendaMapa.
