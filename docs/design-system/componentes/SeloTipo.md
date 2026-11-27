# SeloTipo

Selo que identifica o tipo de coleta com quadrado colorido, ícone e nome.

## Marcação
```html
<span class="selo-tipo tipo-reciclavel">
  <span class="selo-tipo__icone"><span class="icone icone--20 i-reciclavel" aria-hidden="true"></span></span>Reciclável
</span>
```

## Estados
Só informa, não é clicável: não tem foco, desabilitado nem erro. Para filtrar, use ChipFiltro.

## Faça e não faça
- O nome vai sempre escrito. Nunca o selo só com ícone ou só com cor.

## React
`window.DiamantinaLimpa.SeloTipo` no navegador, ou `import { SeloTipo } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<SeloTipo tipo="vidro" />
```
