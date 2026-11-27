# MensagemErro

Bloco de erro dentro da página, com ícone, título começando por "Erro:", explicação e uma saída.

## Marcação
```html
<div class="mensagem-erro" role="alert">
  <span class="icone icone--32 i-erro" aria-hidden="true"></span>
  <div class="mensagem-erro__corpo">
    <p class="mensagem-erro__titulo">Erro: o mapa não carregou.</p>
    <p class="mensagem-erro__texto">Pode ser a internet. A lista de pontos abaixo continua funcionando.</p>
    <button type="button" class="botao botao--secundario">Tentar de novo</button>
  </div>
</div>
```

## Quando usar
Quando uma parte da tela falhou (mapa, lista, envio). Erro de um campo usa `campo__erro`; erro passageiro de uma ação usa Aviso `aviso--erro`.

## Faça e não faça
- Diga o que houve, sem culpar a pessoa, e o que ela pode fazer agora. Nunca código de erro sozinho.

## React
`window.DiamantinaLimpa.MensagemErro` no navegador, ou `import { MensagemErro } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<MensagemErro titulo="o mapa não carregou." onTentarDeNovo={recarregar}>
  Pode ser a internet. A lista de pontos abaixo continua funcionando.
</MensagemErro>
```
