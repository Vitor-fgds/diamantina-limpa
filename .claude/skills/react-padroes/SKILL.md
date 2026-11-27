---
name: react-padroes
description: Arquitetura e padrões do frontend React do Diamantina Limpa (rotas, dados, sessão, formulários, responsividade, acessibilidade, segurança, desempenho e testes). Use ao criar ou mudar páginas, hooks, chamadas à API, formulários ou testes em frontend/.
---

# Padrões do frontend

## Pastas

```
src/
  main.tsx               fontes + estilos + <App/> (não mexa na ordem dos imports)
  App.tsx                QueryClientProvider + ProvedorLink + ProvedorAvisos + RouterProvider
  rotas.tsx              createBrowserRouter com todas as rotas (tabela na skill dl-identidade)
  layouts/               LayoutPublico (Cabecalho + <Outlet/> + Rodape) · LayoutAdmin (MenuAdmin + <Outlet/>)
  paginas/publico/       Inicio, TipoColeta, OndeDescartar, NaoEncontrada
  paginas/mapa/          PaginaMapa e seus pedaços (lazy: carrega o Leaflet só aqui)
  paginas/cidadao/       Entrar, CriarConta, Reportar, MeusReportes, DetalheReporte
  paginas/admin/         Painel, Pontos, PontoForm, Rotas, RotaForm, Reportes, ReporteDetalhe (lazy)
  api/                   cliente.ts, chaves.ts, publico.ts, conta.ts, reportes.ts, admin.ts (hooks)
  sessao/                useSessao, RotaProtegida
  avisos/                ProvedorAvisos + useAvisos (aviso flutuante do protótipo)
  hooks/                 useTituloPagina, useAnuncioRota, useMediaQuery...
  design-system/ estilos/ conteudo/ utils/ tipos/     já prontos
```

Uma página = um arquivo `PascalCase.tsx` com `export default`. Componentes só da página ficam ao lado dela.
Lógica pura (filtros, view-models) em funções testáveis, fora do JSX.

## Rotas

- `createBrowserRouter` + `RouterProvider`. `lazy` em `paginas/mapa` e `paginas/admin` (o Leaflet e o admin não
  pesam no Início). `errorElement` com `MensagemErro`.
- `ProvedorLink render={({ href, ...p }) => <Link to={href} {...p} />}` na raiz: os links do design system viram
  links do router.
- Estado que a pessoa quer compartilhar ou voltar (filtros do mapa, busca, filtros do admin) fica na URL
  (`useSearchParams`). Voltar do navegador deve desfazer.
- Feche o menu do celular ao trocar de rota: `<Cabecalho key={location.pathname} ... />`.

## Dados (TanStack Query)

- `api/cliente.ts` é o único lugar com `fetch`:
  - `credentials: 'same-origin'`; JSON por padrão; `FormData` sem `Content-Type` manual (o navegador põe o boundary).
  - Em `POST/PUT/PATCH/DELETE`, lê o cookie `XSRF-TOKEN` e manda `X-XSRF-TOKEN`. Sem cookie? Chame
    `GET /api/auth/csrf` uma vez e tente de novo.
  - Resposta não-ok → `throw new ErroApi(problema)` com `status`, `detail` e `errors` (ProblemDetail).
  - 401 fora de `/api/auth/*` → limpa a sessão e leva a `/entrar?expirou=1&voltar=<rota atual>`.
- Chaves em `api/chaves.ts` (`['pontos']`, `['reportes','meus']`...). Listas públicas com `staleTime: 5 min`.
- Mutations invalidam as chaves afetadas (salvar ponto → `pontos` e `painel`). Botão em `carregando` enquanto envia.
- Estados de toda lista: `Carregando` (com o texto do protótipo), `MensagemErro` com "Tentar de novo"
  (`refetch`), `EstadoVazio` com ação.

## Sessão e acesso

- `useSessao()` = `useQuery(['sessao'], GET /api/auth/me)`; 401 → `null` (visitante), sem tela de erro.
- `RotaProtegida perfil="USUARIO|ADMIN"`: visitante → `/entrar?voltar=`; cidadão em rota de admin → 404 (não
  revele que existe).
- **Redirecionamento seguro**: `voltar` só é aceito se começar com `/` e não com `//` ou `/\`; senão vai para `/`.
- Nada de token no `localStorage`: a sessão é o cookie HttpOnly.

## Formulários

- react-hook-form + zod. Esquemas com as mesmas regras e mensagens de `docs/REQUISITOS.md` e do protótipo
  (`src/utils/validar.ts` tem as funções). Valide ao sair do campo e ao enviar; não grite enquanto digita
  (exceção: requisitos da senha, ao vivo).
- Erro 422 do servidor: `errors` de `ErroApi` → `setError(campo, ...)`. Admin: `ResumoErros` no topo com links e
  foco (aumente `tentativa` a cada envio).
- Atributos certos: `type="email" autoComplete="email" inputMode="email"`; senha `current-password` /
  `new-password`; busca `type="search" enterKeyHint="search"`.
- Depois de salvar: `Aviso` de sucesso e navegação para a lista; nunca deixe a pessoa sem retorno.

## Acessibilidade (WCAG 2.1 AA)

- `useTituloPagina('Mapa da coleta')` → `document.title = "Mapa da coleta · Diamantina Limpa"`.
- Ao trocar de rota: foco no `h1` (`tabIndex={-1}`) e texto no `#anuncio-rota` (região `aria-live`), como no
  protótipo. "Pular para o conteúdo" leva ao `main#conteudo`.
- Resultados que mudam sem recarregar (busca, filtros, contador) com `aria-live="polite"`.
- Use os componentes: eles já têm rótulos, `aria-invalid`, `aria-describedby`, `aria-pressed`, foco preso no diálogo.
- Botão só com ícone exige `aria-label`. Imagem informativa tem `alt`; decorativa, `alt=""`.

## Responsividade (obrigatória em toda tela)

- Celular primeiro; quebras 600, 1024 e 1280 px (cabeçalho em 760). Sem larguras fixas em px para blocos;
  use `min()`, `clamp()`, grid com `minmax`.
- Sem rolagem horizontal de 320 a 1920 px; retrato e paisagem; zoom de 200%.
- Tabelas do admin viram cartões (já no CSS via `data-rotulo`). Mapa: painel inferior no celular, coluna no
  computador. Botão principal em bloco no celular (`acoes--bloco`).
- Antes de concluir: Playwright MCP em 360, 768, 1024 e 1440 px (e 390 para comparar com o protótipo).

## Segurança no navegador

- Proibido `dangerouslySetInnerHTML` (regra no ESLint). Texto de usuário sempre como texto.
- Links externos: `target="_blank" rel="noopener noreferrer"` e aviso para leitor de tela ("abre em outra aba").
- Nada de segredo em variável `VITE_*` (vai para o navegador).
- Prévia da foto com `URL.createObjectURL` e `revokeObjectURL` ao trocar ou sair.

## Desempenho

- Rotas pesadas em `lazy`. Leaflet e `leaflet.css` só dentro de `paginas/mapa` e dos mapas pequenos.
- Imagens com `width`/`height` ou `aspect-ratio`; miniaturas com `loading="lazy"`.
- `useMemo` só em cálculos sobre listas (filtros do mapa, busca); não memorize tudo.

## Testes (Vitest + Testing Library)

- Rodar: `docker compose exec frontend npm test` (silencioso) e `npm run lint`.
- Teste o que quebra o uso: cliente da API (CSRF, ErroApi, 401), RotaProtegida e `voltar`, esquemas zod,
  view-models do mapa (filtros ↔ URL), formulário de reporte (validação de foto).
- Mock de `fetch` com `vi.stubGlobal('fetch', ...)`; sem servidor de mentira adicional.
- Consulte por papel e nome (`getByRole('button', { name: 'Ver no mapa' })`): testa a acessibilidade junto.
