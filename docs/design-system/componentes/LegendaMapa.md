# LegendaMapa

Legenda recolhível do mapa: para cada tipo, o pino, o traço da rota e o nome.

## Marcação
```html
<details class="legenda" open>
  <summary>Legenda <span class="icone i-chevron" aria-hidden="true"></span></summary>
  <ul>
    <li class="tipo-comum">
      <span class="legenda__pino"><span class="icone icone--20 i-comum" aria-hidden="true"></span></span>
      <svg class="legenda__traco" viewBox="0 0 52 12" aria-hidden="true">…linha Tinta de 8 px + linha da cor de 5 px com o mesmo stroke-dasharray…</svg>
      <span>Comum</span>
    </li>
    <!-- Reciclável, Vidro, Eletrônico -->
    <li><p class="legenda__nota">Pino: ponto de entrega. Linha: rota do caminhão.</p></li>
  </ul>
</details>
```
Traços: Comum sólido; Reciclável `12 6`; Vidro `0.1 9` com ponta redonda; Eletrônico `14 6 0.1 6` com ponta redonda (na escala da legenda; no mapa use os tokens `traco-*`).

## Comportamento
No celular começa fechada, no canto de baixo do mapa; no computador fica aberta ao lado. Nunca cobre o pino selecionado. O título "Legenda" tem 48 px e mostra o foco.

## React
`window.DiamantinaLimpa.LegendaMapa` no navegador, ou `import { LegendaMapa } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<LegendaMapa aberta={!ehCelular} />
```
