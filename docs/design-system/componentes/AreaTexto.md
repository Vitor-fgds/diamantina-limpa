# AreaTexto

Área de texto para descrições longas, como o relato de um problema, com contador de caracteres na dica.

## Marcação
```html
<div class="campo">
  <label class="campo__rotulo" for="desc">Descreva o problema</label>
  <textarea class="campo__controle" id="desc" maxlength="500" aria-describedby="desc-dica"></textarea>
  <p class="campo__dica" id="desc-dica">0 de 500 caracteres.</p>
</div>
```
Altura mínima de 132 px; a pessoa pode aumentar na vertical.

## Estados
Iguais aos do CampoTexto: normal, foco, desabilitado (`disabled`) e erro (`aria-invalid="true"` + `campo__erro`).

## Faça e não faça
- Atualize o contador enquanto a pessoa digita e anuncie o limite antes de ele chegar, não depois.

## React
`window.DiamantinaLimpa.AreaTexto` no navegador, ou `import { AreaTexto } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<AreaTexto rotulo="Descreva o problema" maxLength={500} contador
  value={texto} onChange={(e) => setTexto(e.target.value)} erro={texto.length < 10 ? 'escreva pelo menos 10 caracteres.' : undefined} />
```
