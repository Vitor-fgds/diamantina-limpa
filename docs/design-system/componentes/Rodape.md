# Rodape

Faixa Tinta no fim de toda página, com logotipo em negativo, links de apoio e a assinatura do projeto.

## Marcação
```html
<footer class="rodape">
  <div class="rodape__grade">
    <div>
      <a class="rodape__marca" href="/"><img src="/marca/logo-horizontal-negativo.svg" alt="Diamantina Limpa, página inicial"></a>
      <p class="rodape__texto">Coleta de lixo em Diamantina (MG): tipos, pontos, rotas e reportes da comunidade.</p>
    </div>
    <nav aria-label="Links do rodapé">
      <ul class="rodape__links"><li><a href="/sobre">Sobre o projeto</a></li><li><a href="/acessibilidade">Acessibilidade</a></li></ul>
    </nav>
  </div>
  <div class="rodape__assinatura">
    <p>Projeto Diamantina Inteligente · Engenharia de Software · UFVJM</p>
  </div>
</footer>
```
Logo: `logo-horizontal-negativo.svg` (grupo Logos).

## Regras
- A assinatura é obrigatória e não muda de texto.
- Texto secundário em `cor-sobre-primaria-suave`; foco em `cor-foco-inverso` (Âmbar). Links com `alvo-minimo` de altura.
- No celular a grade empilha sozinha (`flex-wrap`).

## React
`window.DiamantinaLimpa.Rodape` no navegador, ou `import { Rodape } from './design-system'` no app. Monta exatamente a marcação acima; props completas em `components/index.d.ts`.
```tsx
<Rodape logoSrc="/marca/logo-horizontal-negativo.svg"
  links={[{ rotulo: 'Sobre o projeto', href: '/sobre' }, { rotulo: 'Acessibilidade', href: '/acessibilidade' }]} />
```
