# Carregando

Esqueleto de carregamento que imita a forma do conteúdo, com texto para leitor de tela.

## Marcação
```html
<div aria-busy="true">
  <p role="status" class="campo__dica">Carregando pontos de coleta…</p>
  <div class="cartao" aria-hidden="true">
    <span class="esqueleto" style="width: 128px; height: 40px"></span>
    <span class="esqueleto esqueleto--titulo"></span>
    <span class="esqueleto esqueleto--linha" style="width: 90%"></span>
  </div>
</div>
```
Peças: `esqueleto--titulo` (28 px), `esqueleto--linha` (18 px) ou `esqueleto` com tamanho próprio.

## Comportamento
Pulsa devagar e para com `prefers-reduced-motion`. Depois de 10 segundos sem resposta, troque por MensagemErro. Em botões, use o giro do Botao (`aria-busy`).

## React
`window.DiamantinaLimpa.Carregando` no navegador, ou `import { Carregando } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Carregando texto="Carregando pontos de coleta…" cartoes={3} />
```
