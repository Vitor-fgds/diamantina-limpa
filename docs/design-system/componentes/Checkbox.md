# Checkbox

Caixa de marcar de 28 px dentro de uma linha clicável de 48 px, com o texto ao lado.

## Marcação
```html
<label class="caixa">
  <input type="checkbox" class="i-check">
  <span>Avisar um dia antes da coleta</span>
</label>
```
A classe `i-check` no `<input>` fornece o visto. Desabilitado: `disabled` no input e `caixa--desabilitada` no label.

## Estados
Normal, marcado (fundo `cor-primaria`, visto em `cor-sobre-primaria`), foco, desabilitado e erro (`aria-invalid="true"` + `campo__erro`).

## Faça e não faça
- O texto diz o que acontece quando marcado, em afirmativa.
- Para filtrar tipos de coleta use ChipFiltro, não Checkbox.

## React
`window.DiamantinaLimpa.Checkbox` no navegador, ou `import { Checkbox } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Checkbox checked={avisar} onChange={(e) => setAvisar(e.target.checked)}>Avisar um dia antes da coleta</Checkbox>
```
