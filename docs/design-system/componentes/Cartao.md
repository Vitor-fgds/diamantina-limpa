# Cartao

Cartão branco de cantos retos para pontos de coleta, reportes e resultados da busca; quando leva a outra tela, a área toda é clicável.

## Marcação
```html
<article class="cartao cartao--link">
  <span class="selo-tipo tipo-vidro">…</span>
  <h3 class="cartao__titulo"><a href="/pontos/123">Contêiner de vidro · Largo do Mercado</a></h3>
  <p class="cartao__linha"><span class="icone icone--20 i-local" aria-hidden="true"></span><span>350 m de você</span></p>
  <div class="cartao__acoes"><button type="button" class="botao botao--secundario">Ver rota</button></div>
</article>
```
O link no título se estende pelo cartão inteiro; botões em `cartao__acoes` continuam clicáveis por cima. Sem link, use só `cartao`.

## Estados
Normal (borda `cor-linha`); ao passar (borda `cor-texto`); foco (anel no cartão inteiro); desabilitado (ponto inativo: fundo `cor-superficie-baixa`, título em `cor-texto-suave`, SeloStatus Inativo, sem link); erro (MensagemErro curta ou `campo__erro` dentro, com "Tentar de novo").

## Faça e não faça
- Um cartão, um assunto. Título curto com o nome do lugar; metadados com ícone na frente.
- Sem sombra e sem borda colorida à esquerda.

## React
`window.DiamantinaLimpa.Cartao` no navegador, ou `import { Cartao } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Cartao
  titulo="Contêiner de vidro · Largo do Mercado" href={`/pontos/${ponto.id}`}
  selos={<><SeloTipo tipo="vidro" /><SeloStatus status="ativo" /></>}
  linhas={[{ icone: 'local', texto: '350 m de você' }, { icone: 'relogio', texto: 'Aberto 24 horas' }]}
/>
```
