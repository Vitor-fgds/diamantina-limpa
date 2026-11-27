# Icone

Ícone de traço de 2 px desenhado como máscara CSS: herda a cor do texto ao redor.

## Marcação
```html
<span class="icone i-busca" aria-hidden="true"></span>
<span class="icone icone--20 i-vidro" aria-hidden="true"></span>
```
Tamanhos: 24 px (padrão), `icone--20`, `icone--32`, `icone--48`. Mude a cor com `color` no elemento pai.

## Nomes
`i-comum`, `i-reciclavel`, `i-vidro`, `i-eletronico` · `i-busca`, `i-menu`, `i-fechar`, `i-check`, `i-chevron`, `i-seta`, `i-mais`, `i-local`, `i-mapa`, `i-caminhao`, `i-camera`, `i-megafone`, `i-excluir` · `i-sucesso`, `i-aviso`, `i-erro`, `i-info`, `i-relogio`, `i-ponto`, `i-pausa`.

## Faça e não faça
- Decorativo: `aria-hidden="true"`. Se o ícone é a única coisa num botão, o botão leva `aria-label`.
- Os SVGs originais estão no grupo de ativos Icones (traço em Tinta, #11242F).

## React
`window.DiamantinaLimpa.Icone` no navegador, ou `import { Icone } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Icone nome="busca" />
<Icone nome="vidro" tamanho={32} />
```
