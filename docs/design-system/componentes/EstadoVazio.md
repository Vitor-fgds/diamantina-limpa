# EstadoVazio

Bloco centralizado para quando uma lista ou busca não tem resultado: figura em Pedra, título, explicação e uma ação.

## Marcação
```html
<div class="vazio">
  <div class="vazio__figura" aria-hidden="true"><span class="icone icone--48 i-busca"></span></div>
  <h2 class="vazio__titulo">Nada encontrado para “isopor colorido”</h2>
  <p class="vazio__texto">Confira a escrita ou tente uma palavra mais simples, como “isopor”.</p>
  <button type="button" class="botao botao--secundario">Ver todos os tipos de lixo</button>
</div>
```
Troque o ícone pelo assunto: `i-busca` (busca), `i-megafone` (sem reportes), `i-local` (sem pontos por perto).

## Faça e não faça
- Diga por que está vazio e o que fazer. Nada de ilustração genérica ou humor.

## React
`window.DiamantinaLimpa.EstadoVazio` no navegador, ou `import { EstadoVazio } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<EstadoVazio icone="megafone" titulo="Nenhum problema reportado aqui"
  texto="Viu lixo acumulado ou o caminhão não passou? Conte para a prefeitura."
  acao={<Botao>Reportar um problema</Botao>} />
```
