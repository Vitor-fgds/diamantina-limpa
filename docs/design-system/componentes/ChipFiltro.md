# ChipFiltro

Botão marcável que filtra o mapa e as listas por tipo de coleta, com ícone, nome e visto quando marcado.

## Marcação
```html
<div role="group" aria-labelledby="filtro-rotulo">
  <span class="campo__rotulo" id="filtro-rotulo">Mostrar no mapa</span>
  <button type="button" class="chip tipo-vidro" aria-pressed="true">
    <span class="icone i-vidro" aria-hidden="true"></span>Vidro
    <span class="icone icone--20 i-check chip__marca" aria-hidden="true"></span>
  </button>
  <!-- repita com tipo-comum, tipo-reciclavel, tipo-eletronico -->
</div>
```
Alterne `aria-pressed` entre `"true"` e `"false"` no clique. Anuncie o resultado numa linha com `aria-live="polite"` ("Mostrando: Comum, Vidro.").

## Estados
Normal (branco, borda `cor-borda-campo`, ícone na cor `-texto` do tipo); marcado (fundo `-clara` do tipo, borda `-texto` do tipo, visto); foco; desabilitado (`disabled`, quando não há pontos do tipo na área); erro (`chip--erro` em cada chip do grupo + `campo__erro`: "Erro: escolha pelo menos um tipo.").

## Faça e não faça
- Sempre os quatro tipos, na ordem Comum, Reciclável, Vidro, Eletrônico.
- Nunca chip só com ícone ou só com cor.

## React
`window.DiamantinaLimpa.ChipFiltro` no navegador, ou `import { ChipFiltro } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<div role="group" aria-labelledby="filtro">
  <span className="campo__rotulo" id="filtro">Mostrar no mapa</span>
  {TIPOS_COLETA.map(({ tipo }) => (
    <ChipFiltro key={tipo} tipo={tipo} marcado={filtros[tipo]}
      onAlternar={(m) => setFiltros({ ...filtros, [tipo]: m })} />
  ))}
</div>
```
