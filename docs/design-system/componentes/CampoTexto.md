# CampoTexto

Campo de texto de uma linha com rótulo visível, dica e mensagem de erro; inclui a variante de busca com ícone.

## Quando usar
Para nome, endereço, telefone e a busca "Onde descarto isso?". Para textos longos use AreaTexto.

## Marcação
```html
<div class="campo">
  <label class="campo__rotulo" for="end">Endereço ou ponto de referência</label>
  <input class="campo__controle" id="end" type="text" aria-describedby="end-dica">
  <p class="campo__dica" id="end-dica">Ex.: em frente ao Mercado Velho.</p>
</div>

<!-- busca -->
<div class="campo">
  <label class="campo__rotulo" for="busca">Onde descarto isso?</label>
  <div class="campo__caixa campo__caixa--busca">
    <span class="icone i-busca" aria-hidden="true"></span>
    <input class="campo__controle" id="busca" type="search" placeholder="Ex.: pilha, caixa de pizza">
  </div>
</div>

<!-- erro -->
<input class="campo__controle" id="tel" type="tel" aria-invalid="true" aria-describedby="tel-erro">
<p class="campo__erro" id="tel-erro"><span class="icone i-erro" aria-hidden="true"></span><span>Erro: o telefone precisa ter DDD e 8 ou 9 números.</span></p>
```
Campo opcional: acrescente `<span class="campo__opcional">(opcional)</span>` ao rótulo.

## Estados
Normal (borda de 2 px em `cor-borda-campo`); ao passar e com foco a borda vai para `cor-texto` e aparece o anel de foco; desabilitado com `disabled`; erro com `aria-invalid="true"`, borda `cor-erro` e `campo__erro` ligado por `aria-describedby`.

## Faça e não faça
- O rótulo fica sempre visível acima. O placeholder é só exemplo, nunca o rótulo.
- A mensagem de erro começa com "Erro:" e diz como corrigir.

## React
`window.DiamantinaLimpa.CampoTexto` no navegador, ou `import { CampoTexto } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<CampoTexto rotulo="Onde descarto isso?" busca placeholder="Ex.: pilha, caixa de pizza"
  value={termo} onChange={(e) => setTermo(e.target.value)} />
<CampoTexto rotulo="Telefone para retorno" type="tel" opcional
  value={tel} onChange={(e) => setTel(e.target.value)} erro={erroTel} />
```
