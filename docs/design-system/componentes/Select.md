# Select

Lista de opções nativa (`<select>`) com a seta desenhada pelo sistema.

## Quando usar
Para escolher entre 4 a 15 opções conhecidas (bairro, tipo de problema). Para até 4 opções visíveis prefira Checkbox ou ChipFiltro.

## Marcação
```html
<div class="campo">
  <label class="campo__rotulo" for="bairro">Bairro</label>
  <div class="campo__caixa campo__caixa--select">
    <select class="campo__controle" id="bairro">
      <option value="">Escolha o bairro</option>
      <option value="centro">Centro</option>
    </select>
    <span class="icone i-chevron" aria-hidden="true"></span>
  </div>
</div>
```

## Estados
Normal, foco, desabilitado (`disabled`) e erro (`aria-invalid="true"` + `campo__erro` com `aria-describedby`).

## React
`window.DiamantinaLimpa.Select` no navegador, ou `import { Select } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Select rotulo="Bairro" placeholder="Escolha o bairro"
  opcoes={[{ valor: 'centro', rotulo: 'Centro' }, { valor: 'rio-grande', rotulo: 'Rio Grande' }]}
  value={bairro} onChange={(e) => setBairro(e.target.value)} />
```
