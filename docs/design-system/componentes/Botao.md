# Botao

Botão de ação com 48 px de altura, cantos retos e texto em Hanken Grotesk 600 de 18 px.

## Quando usar
- `botao--primario`: a ação principal da tela. No máximo um por tela.
- `botao--secundario`: ações de apoio ("Como descartar", "Tentar de novo").
- `botao--perigo`: apagar ou cancelar algo, sempre depois de um Dialogo de confirmação.
- `botao--icone`: ações universais (buscar, fechar), sempre com `aria-label`.
- `botao--bloco`: ocupa a largura toda; use no botão principal no celular.

## Marcação
```html
<button type="button" class="botao botao--primario">Ver pontos</button>
<button type="button" class="botao botao--secundario">Como descartar</button>
<button type="button" class="botao botao--perigo">Excluir reporte</button>
<button type="button" class="botao botao--icone" aria-label="Buscar"><span class="icone i-busca" aria-hidden="true"></span></button>
<!-- carregando -->
<button type="button" class="botao botao--primario" aria-busy="true"><span class="botao__giro" aria-hidden="true"></span>Enviando…</button>
```
Um link que parece botão usa `<a class="botao botao--primario" href="…">`.

## Estados
Normal; ao passar (primário vai para `cor-primaria-hover`, secundário para `cor-pedra`, perigo para `cor-erro-hover`); pressionado desce 1 px; foco com anel de `foco-largura` em `cor-foco`; desabilitado com `disabled` (cores de desabilitado, sem opacidade); carregando com `aria-busy="true"` e o giro. Botão não tem estado de erro: o erro aparece numa MensagemErro ou no campo.

## Faça e não faça
- Texto com verbo e sem ponto final: "Reportar problema", não "OK" nem "Clique aqui".
- Nunca dois botões primários lado a lado. Nunca botão só com ícone para ações específicas do app.

## React
`window.DiamantinaLimpa.Botao` no navegador, ou `import { Botao } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Botao onClick={verPontos}>Ver pontos</Botao>
<Botao variante="secundario" icone="mapa">Ver no mapa</Botao>
<Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir reporte</Botao>
<Botao variante="icone" icone="busca" aria-label="Buscar" />
<Botao carregando={enviando} bloco>Enviar reporte</Botao>
```
