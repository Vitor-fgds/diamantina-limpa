# SeloStatus

Selo de status com ícone e palavra: Aberto, Resolvido (reportes), Ativo e Inativo (pontos de coleta).

## Marcação
```html
<span class="selo-status selo-status--aberto"><span class="icone icone--20 i-relogio" aria-hidden="true"></span>Aberto</span>
<span class="selo-status selo-status--resolvido"><span class="icone icone--20 i-sucesso" aria-hidden="true"></span>Resolvido</span>
<span class="selo-status selo-status--ativo"><span class="icone icone--20 i-ponto" aria-hidden="true"></span>Ativo</span>
<span class="selo-status selo-status--inativo"><span class="icone icone--20 i-pausa" aria-hidden="true"></span>Inativo</span>
```

## Estados
Não é clicável: sem foco, desabilitado ou erro. Cada status tem cor, ícone e palavra próprios.

## React
`window.DiamantinaLimpa.SeloStatus` no navegador, ou `import { SeloStatus } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<SeloStatus status="aberto" />  {/* aberto | resolvido | ativo | inativo */}
```
