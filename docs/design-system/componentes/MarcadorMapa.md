# MarcadorMapa

Pino quadrado com ponta, na cor e com o ícone do tipo de coleta, que marca um ponto no mapa.

## Marcação
```html
<button type="button" class="marcador tipo-vidro" aria-label="Vidro: Contêiner do Largo do Mercado">
  <span class="marcador__corpo"><span class="icone i-vidro" aria-hidden="true"></span></span>
  <span class="marcador__ponta"></span>
</button>
```
Posicione o botão com a ponta (centro de baixo) sobre a coordenada: o pino tem 48 × 56 px (`marcador--selecionado`: 56 × 64 px, ícone `icone--32`).

## Estados
Normal (40 px de cor, borda branca, contorno Tinta); selecionado (`marcador--selecionado` + `aria-pressed="true"`, maior e com contorno de 3 px); foco; desabilitado = ponto inativo (`marcador--inativo`: cinza claro, contorno tracejado); erro = problema aberto no ponto (selo de atenção no canto, como na prévia, e "com problema reportado" no `aria-label`).

## Faça e não faça
- O `aria-label` diz tipo, nome e estado. O mapa sempre tem uma lista com os mesmos pontos.
- Nunca pino só com cor: o ícone vai sempre dentro.

## React
`window.DiamantinaLimpa.MarcadorMapa` no navegador, ou `import { MarcadorMapa } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<MarcadorMapa tipo="vidro" nome="Contêiner do Largo do Mercado"
  selecionado={sel === ponto.id} onClick={() => setSel(ponto.id)}
  style={{ position: 'absolute', left: x - 24, top: y - 56 }} />
{/* inativo e problema também são props; em Leaflet/MapLibre, renderize dentro do marcador HTML da biblioteca */}
```
