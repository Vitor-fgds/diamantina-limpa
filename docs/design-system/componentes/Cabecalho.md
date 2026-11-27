# Cabecalho

Cabeçalho branco com o logotipo e os links principais; abaixo de 760 px de largura os links viram o botão "Menu".

## Marcação
```html
<header class="cabecalho">
  <div class="cabecalho__barra">
    <a class="cabecalho__marca" href="/"><img src="/marca/logo-horizontal.svg" alt="Diamantina Limpa, página inicial"></a>
    <button type="button" class="botao botao--secundario cabecalho__menu" aria-expanded="false" aria-controls="menu">
      <span class="icone i-menu" aria-hidden="true"></span>Menu
    </button>
    <nav class="cabecalho__nav" id="menu" aria-label="Principal">
      <ul>
        <li><a href="/">Início</a></li>
        <li><a href="/mapa" aria-current="page">Mapa</a></li>
      </ul>
    </nav>
  </div>
</header>
```
O cabeçalho usa `@container`: ele se adapta à própria largura, não à da tela. Ao tocar em "Menu", ponha `cabecalho--aberto` no `<header>`, `aria-expanded="true"` no botão e troque o texto e o ícone para "Fechar" (`i-fechar`). No celular, ponha `flex-wrap: wrap` na barra para o menu abrir embaixo.

## Estados dos links
Normal; ao passar (traço de 3 px em `cor-borda-campo`); página atual com `aria-current="page"` (traço `cor-primaria`; no celular, faixa à esquerda e fundo `cor-fundo`); foco. Desabilitado e erro não se aplicam: um link que não leva a lugar nenhum não aparece.

## Faça e não faça
- O botão diz "Menu" com ícone, nunca só os três traços.
- O menu aberto empurra o conteúdo para baixo; não cobre a tela.

## React
`window.DiamantinaLimpa.Cabecalho` no navegador, ou `import { Cabecalho } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Cabecalho logoSrc="/marca/logo-horizontal.svg" links={[
  { rotulo: 'Início', href: '/' },
  { rotulo: 'Tipos de coleta', href: '/tipos' },
  { rotulo: 'Mapa', href: '/mapa', atual: true },
  { rotulo: 'Onde descarto?', href: '/busca' },
  { rotulo: 'Reportar', href: '/reportar' },
]} />
{/* com roteador: renderLink={(l, p) => <Link to={l.href} {...p}>{l.rotulo}</Link>} */}
```
