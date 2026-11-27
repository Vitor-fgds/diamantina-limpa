# Aviso

Aviso flutuante (toast) com ícone, palavra de estado, mensagem e botão de fechar.

## Marcação
```html
<div class="aviso aviso--sucesso" role="status">
  <span class="icone aviso__icone i-sucesso" aria-hidden="true"></span>
  <p class="aviso__texto"><strong>Sucesso:</strong> reporte enviado.</p>
  <button type="button" class="botao botao--icone" aria-label="Fechar aviso"><span class="icone i-fechar" aria-hidden="true"></span></button>
</div>
```
Variantes: `aviso--sucesso` (`i-sucesso`), `aviso--info` (`i-info`), `aviso--aviso` (`i-aviso`, palavra "Atenção"), `aviso--erro` (`i-erro`, `role="alert"`).

## Comportamento
No celular, preso ao rodapé da tela com `espaco-3` de margem; no computador, canto inferior direito, até 480 px. Fica até a pessoa fechar; nunca some sozinho em menos de 10 segundos. Um aviso por vez.

## Estados
Os quatro estados acima; o botão de fechar mostra o foco como os outros. Não tem desabilitado.

## React
`window.DiamantinaLimpa.Aviso` no navegador, ou `import { Aviso } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Aviso estado="sucesso" onFechar={() => setAviso(null)}>reporte enviado.</Aviso>
{/* o componente escreve "Sucesso:", "Informação:", "Atenção:" ou "Erro:" antes do texto */}
```
