# Dialogo

Diálogo de confirmação para ações que não dá para desfazer, sobre o véu escuro.

## Marcação
```html
<div class="veu">
  <div class="dialogo" role="dialog" aria-modal="true" aria-labelledby="d-titulo" aria-describedby="d-texto">
    <h2 class="dialogo__titulo" id="d-titulo">Excluir este reporte?</h2>
    <p class="dialogo__texto" id="d-texto">O reporte some do mapa para todo mundo. Não dá para desfazer.</p>
    <div class="dialogo__acoes">
      <button type="button" class="botao botao--secundario">Cancelar</button>
      <button type="button" class="botao botao--perigo">Excluir reporte</button>
    </div>
  </div>
</div>
```
O `.veu` cobre a tela (`position: fixed; inset: 0`, por conta de quem usa). Pode usar `<dialog>` nativo com as mesmas classes.

## Comportamento
Título em forma de pergunta; consequência em uma frase; botões com a ação, nunca "Sim/Não". Ao abrir, o foco vai para "Cancelar"; Tab fica preso no diálogo; Esc e "Cancelar" fecham; ao fechar, o foco volta ao botão de origem. No celular os botões empilham, com a ação em cima.

## React
`window.DiamantinaLimpa.Dialogo` no navegador, ou `import { Dialogo } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Dialogo aberto={confirmando} titulo="Excluir este reporte?" confirmar="Excluir reporte"
  onConfirmar={excluir} onCancelar={() => setConfirmando(false)}>
  O reporte some do mapa para todo mundo. Não dá para desfazer.
</Dialogo>
```
