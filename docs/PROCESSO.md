# Separa Aí (projeto Diamantina Limpa) · processo de desenvolvimento

> Documento vivo: o Claude Code completa uma parte ao fechar cada fase (skill `documentacao`).
> Meta: no máximo 12 páginas em PDF. Frases curtas, tabelas no lugar de parágrafos, sem código longo.

## 1. Visão geral

Aplicativo web responsivo que informa a população de Diamantina (MG) sobre a coleta de lixo e recebe reportes de
problemas. Primeira versão desenvolvida em uma semana, em 14 fases, com Claude Code. Escopo e regras:
`docs/REQUISITOS.md`.

Entregue: página inicial com "Onde descarto isso?", páginas dos 4 tipos de coleta, mapa de pontos e rotas com
filtros e "Perto de mim", conta de cidadão com reporte de problemas (foto opcional) e acompanhamento, e área do
administrador (painel, pontos, rotas e reportes). Roda com Git e Docker em qualquer computador (`docker compose up`)
e é publicado no Render a partir da branch `main` (endereço público em `docs/MANUAL_DO_USUARIO.md`, "Como acessar").

## 2. Arquitetura

| Camada | Tecnologia | Papel |
|---|---|---|
| Interface | React 19 + Vite + TypeScript, React Router, TanStack Query, Leaflet | Telas, mapa, busca no aparelho |
| API | Spring Boot 4 (Java 25): Web, Security, Data JPA, Validation | Regras de negócio, sessão, upload |
| Dados | PostgreSQL 17 + Flyway | Pontos, rotas, itens, usuários, reportes |
| Execução | Docker (dev: 3 containers; produção: banco + aplicação) e Render | Mesmo ambiente em qualquer computador |

| Pasta | Conteúdo |
|---|---|
| `backend/` | API Spring Boot por domínio: `coleta/`, `reporte/`, `conta/`, `painel/`, `seguranca/`, `comum/` (erros), `config/`, `seed/`; migrations em `resources/db` |
| `frontend/` | `src/paginas/` (publico, mapa, cidadao, admin), `api/`, `sessao/`, `layouts/`, `design-system/`, `estilos/` |
| `docs/` | Requisitos, contrato da API, banco, plano, este documento, manual, protótipo |
| raiz | `Dockerfile` (React + API num container), `docker-compose.yml` (produção), `compose.dev.yaml` (dev), `render.yaml` |

Caminho de uma requisição (cidadão envia um reporte):

1. O React monta o `multipart` e o `api/cliente.ts` acrescenta o cabeçalho `X-XSRF-TOKEN`.
2. O Spring Security confere o CSRF, lê o JWT do cookie `DL_SESSAO` e exige o perfil.
3. O `ReporteController` valida o DTO; o `ReporteService` aplica as regras (local, limite do dia) e processa a foto.
4. O repositório grava no PostgreSQL; a foto vai para `UPLOAD_DIR` (apagada se a transação desfizer).
5. A resposta volta como DTO (JSON de `docs/API.md`) ou ProblemDetail em português, e o TanStack Query atualiza as telas.

Em produção, o mesmo processo Java serve o site: caminho fora de `/api` sem arquivo correspondente devolve o
`index.html` e o React Router escolhe a tela (`config/ConfiguracaoWeb.java`).

## 3. Processo e ferramentas

- **Scrum adaptado**: cada fase é uma sprint curta com objetivo, critério de pronto ("Verifique" do plano) e revisão.
- **Git**: `main` só com o que roda; `dev` com tudo; uma branch `fase/NN-nome` por fase, pull request e tag `fase-NN`.
- **Claude Code**: `CLAUDE.md` com as regras do projeto, skills do projeto e de terceiros, Plan Mode nas fases
  de maior risco, Sonnet para implementar e Opus para planejar.
- **Protótipo primeiro**: identidade visual e telas feitas antes no Claude Design; o código segue o protótipo.

| Skill | Para quê | Fases |
|---|---|---|
| `docker-ambiente` | Compose de dev e de produção, portas, testes em container | 01, 12 |
| `spring-api-padroes` | Camadas, DTOs, erros, segurança, upload, seed, testes do backend | 01–05, 11–13 |
| `react-padroes` | Rotas, dados, sessão, formulários, acessibilidade e testes do frontend | 06–10 |
| `dl-identidade` | Identidade visual, mapa de linhas do protótipo, tom de voz | 06–10 |
| `mapa-leaflet` | Pinos, rotas, filtros na URL, Perto de mim, editores do admin | 08–10 |
| `usabilidade-sus` | Checklist por tela, auditoria em várias larguras, roteiro do SUS | 07–11 |
| `fluxo-git` e `documentacao` | Branches, commits, diário, manual | todas |
| `render-deploy` | Dockerfile, `render.yaml` e tutorial do Render | 12, 13 |
| De terceiros: `web-design-guidelines`, `vercel-react-best-practices`, `insecure-defaults`, Context7 | Revisão de interface, desempenho, padrões inseguros, documentação atual das bibliotecas | 07–13 |

Lições:

- Regras curtas no `CLAUDE.md` e detalhes nas skills: cada sessão carrega só o que a fase precisa.
- Testes escritos junto com o código pegaram falhas que a leitura não pegaria (CSRF desligado pelo resource
  server na Fase 4, IP forjável na Fase 11).
- Plan Mode valeu a pena nas fases de maior risco (segurança, mapa, reportes); nas outras, o prompt da fase bastou.
- Conferir a tela no navegador (Playwright) em 390 e 1440 px achou problemas que os testes não viam.
- Documentação da biblioteca pelo Context7 evitou APIs depreciadas das versões novas (Boot 4, Security 7, zod 4).

## 4. Padrões de projeto

| Padrão | Onde | Por quê |
|---|---|---|
| DTO + Adapter (mapeador entidade → DTO) | `coleta/dto`, `conta/dto`, `reporte/dto` (`XxxDto.de(entidade)`) | A entidade JPA nunca sai do service; o JSON segue `docs/API.md` |
| Camadas (Controller → Service → Repository) | `coleta/ColetaPublicaController.java`, `ColetaAdminController.java` → `PontoService`, `RotaService` → repositórios | Controller só cuida de HTTP (status, cache); regras e mensagens ficam no service |
| Repository | `*Repository` (Spring Data JPA) com `@EntityGraph` e `join fetch` | Consultas num lugar só, sem N+1 |
| Template Method | `comum/TratadorDeErros.java` estende `ResponseEntityExceptionHandler` | Reaproveita o fluxo do Spring e troca só as mensagens (ProblemDetail em português) |
| Cadeia de Responsabilidade | `seguranca/ConfiguracaoSeguranca.java` (filtros do Spring Security + `FiltroRenovacaoSessao`) | Cada filtro cuida de uma coisa: CSRF, leitura do JWT, renovação, autorização |
| Strategy | `seguranca/ResolvedorDeTokenDoCookie.java` (`BearerTokenResolver`) | Troca de onde o resource server lê o token (cookie em vez do cabeçalho) sem mexer no resto |
| Observer (sincronização da transação) | `reporte/ReporteService.java` (`TransactionSynchronization.afterCompletion`) | A foto gravada antes do banco é apagada se a transação desfizer; o service não precisa de try/catch em volta do commit |
| Injeção de Dependência / Singleton | Beans por construtor (`AdminBootstrap`, `SeedDemo`, `ProcessadorDeImagem`) | Classes testáveis; o teste do seed monta a sua instância com outra pasta |
| Adapter (front) | `frontend/src/Provedores.tsx` (`ProvedorLink` → `Link` do React Router) | O design system não conhece o router; os links dele viram navegação sem recarregar |
| Provider/Context | `frontend/src/avisos/ProvedorAvisos.tsx`, `Provedores.tsx` | Aviso flutuante e dados ficam disponíveis a qualquer página sem passar props |
| Observer (cache do TanStack Query) | `frontend/src/api/publico.ts`, `sessao/useSessao.ts` | Telas assinam a mesma chave (`sessao`, `pontos`); mudou o cache, todas se atualizam |
| Guarda de rota (Proxy) | `frontend/src/sessao/RotaProtegida.tsx` | Um ponto só decide quem entra em cada área; as páginas não repetem a checagem |
| View model (Presentation Model) | `frontend/src/paginas/publico/modelos.ts`, `paginas/cidadao/modelos.ts` | As telas recebem textos e links prontos de funções puras; o JSX só desenha e a lógica é testada sem navegador |
| Estado na URL (máquina de estados pura) | `frontend/src/paginas/mapa/filtros.ts` | `lerFiltros` → transição (`selecionarPonto`, `alternarTipo`...) → `escreverFiltros`; o link é compartilhável e o voltar do navegador desfaz |
| Reducer + validador puro | `frontend/src/paginas/admin/modelos.ts` (`redutorPonto`, `validarPonto`, `redutorRota`, `validarRota`) | Formulários de ponto e rota com grupos dinâmicos (horários por tipo, trajeto clicado) num `useReducer`; a validação devolve erros por campo e a lista do resumo na ordem da página, e os 422 do servidor entram na mesma estrutura |
| Portal React em marcador Leaflet (Adapter) | `frontend/src/paginas/mapa/MapaLeaflet.tsx` (`MarcadorPortal`) | O pino continua um botão do design system (teclado, `aria-label`), mas quem posiciona e anima é o Leaflet: nada de redesenhar o React a cada movimento do mapa |
| Proxy de serviço externo (Gateway) | `backend/.../geo/CaminhoPelasRuas.java`, `geo/BuscaDeEnderecos.java` | O navegador só fala com a nossa API; o servidor consulta o OSRM e o Nominatim com limite, cache e mensagens próprias |
| Carga sob demanda (Lazy Loading / Proxy virtual) | `frontend/src/rotas.tsx`, `paginas/mapa/PaginaMapa.tsx`, `paginas/cidadao/MapaMiniSobDemanda.tsx` | O mapa, as telas do cidadão (formulários) e o Leaflet (156 KB) só baixam quando usados; se o mapa pequeno falhar, um aviso ocupa o lugar dele (Error Boundary) |

## 5. Refatorações

| Fase | O que mudou | Motivo | Resultado |
|---|---|---|---|
| 09 | Telas do cidadão (react-hook-form + zod) passaram a carregar sob demanda em `rotas.tsx` | O pacote do Início passou de 500 KB e o Vite avisou | Pacote principal 566 → 416 KB |
| 10 | Cliente da API passou a revalidar os GETs por 5 min depois de uma escrita (`cache: 'no-cache'`) | Depois de salvar, a lista e o mapa vinham da cópia de 5 min do navegador (`Cache-Control` público) | Ponto, rota e situação aparecem na hora para quem mudou |
| 09 | `.pagina-form` deixou de zerar o recuo lateral de `.conteudo` (vinha do protótipo) | Entrar e Criar conta encostavam na borda do celular | Margem de 16 px de 320 a 1920 px |
| 11 | `reporte/`: `ProcessadorDeImagem` com dois `catch` no lugar de `instanceof`; `ReporteService` ganhou `inicioDo(dia)` e a constante `RAIO_DA_TERRA_METROS` | Tratamento de erro escondido e conta de data repetida; número mágico | Mesmo comportamento, código mais direto; testes do backend passando |
| 11 | `seguranca/`: `RespostasDeSeguranca.commence` escolhe só a mensagem e escreve uma vez; `LimitadorDeTentativas.registrar` com `Stream.concat`; variável local em `FiltroRenovacaoSessao` | Chamadas quase iguais e cópias de lista à mão | Menos linhas, a lista continua imutável |
| 11 | `paginas/mapa/filtros.ts`: `pontoEscolhido`/`rotaEscolhida` (antes três `find` iguais), `lerFiltros` sem ternário triplo nem testes redundantes, `tituloLista` usa `rotasVisiveis` | Mesma busca e o mesmo critério de "visível" escritos em vários lugares | Uma fonte só para cada regra |
| 11 | `paginas/mapa/`: `ConteudoPainel` com `LinhaEndereco`, `ListaPontos` e `ConteudoPerto` (`switch` por estado); `MapaLeaflet` com `posicao`, `modificadorRota` e `camadaPino`; `usePertoDeMim` sem condição redundante nem limpeza duplicada | Marcação repetida (endereço ×3, lista ×2) e ternários aninhados | Marcação, classes e textos iguais; 92 testes do frontend passando |

| 15 | `MapaLeaflet`: pinos saíram da camada redesenhada a cada `move` e viraram marcadores do Leaflet com portal; blocos do OpenStreetMap sem o filtro CSS cinza; zoom inteiro e animado; enquadrar só quando o alvo muda | O mapa travava ao arrastar (pinos atrasados, um render React por quadro) e voltava ao enquadramento a cada render | 0 renders do React ao arrastar; blocos nítidos |
| 15 | Revisão de responsividade com auditoria automática (22 telas × 10 tamanhos, de 320 a 1920 px, paisagem e zoom de 200%): faixa de tipos que rolava para o lado virou o botão "Tipos" com painel 2 × 2; grades sem item sobrando (último ímpar ocupa a linha, 3 cartões em 3 colunas, filtros e dias por container query); cartões de tipo com subgrid; cabeçalho alinhado à largura do conteúdo; controles sem quebrar palavra no meio | O visual "quebrava" em outros aparelhos: rolagem lateral, cartão sozinho na última linha, logo fora do alinhamento do texto e "Todo/s" no filtro | 0 rolagens horizontais e 0 textos estourando em todas as telas |
| 15 | Layout do mapa: filtros e lista num cartão flutuante com uma rolagem só; mesma consulta de "painel ao lado" no CSS e no JS (`PAINEL_LATERAL`) | Em notebook (tela baixa ou escala de 125–150%) a lista ficava com 30 px ou sumia | Lista visível e rolável de 320 a 1920 px |

## 6. Segurança (OWASP Top 10)

| Risco | Medida | Onde |
|---|---|---|
| A04:2025 Falhas criptográficas | Senhas só em BCrypt (custo 12); o admin inicial vem de `ADMIN_*` e nunca é sobrescrito | `seguranca/ConfiguracaoSeguranca.java`, `seguranca/AdminBootstrap.java` |
| A07:2025 Falhas de autenticação | JWT HS256 de 60 min em cookie HttpOnly/SameSite=Lax/Secure; mensagem genérica no login; e-mail inexistente também roda o BCrypt (mesmo tempo); 5 erros de login por minuto por IP+e-mail e 5 contas por hora por IP (429 + `Retry-After`); token vencido apaga o cookie | `seguranca/`, `conta/ContaService.java` |
| A01:2025 Controle de acesso | `/api/admin/**` só ADMIN; resto de `/api` exige sessão; GETs públicos liberados; CSRF para SPA (`csrf.spa()`) em todo POST/PUT/PATCH/DELETE; token só do cookie (cabeçalho `Authorization` ignorado) | `seguranca/ConfiguracaoSeguranca.java` |
| A02:2025 Configuração incorreta | CSP restritiva, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS em HTTPS; sem CORS (mesma origem) | `seguranca/ConfiguracaoSeguranca.java` |
| A01:2025 Controle de acesso (CSRF) | O resource server desliga o CSRF quando acha token; como o nosso vem de cookie, o `CsrfFilter` recebe o matcher padrão de volta e toda escrita logada exige `X-XSRF-TOKEN` (achado na Fase 4) | `seguranca/ConfiguracaoSeguranca.java` |
| A05:2025 Injeção (validação de entrada) | Admin só envia DTOs validados (dias SEG–DOM, coordenadas válidas, nome sem só espaços); ações do admin vão para o log com ids | `coleta/PontoService.java`, `RotaService.java` |
| A01:2025 Controle de acesso (reportes) | Cidadão busca só por `id` + autor: reporte ou foto de outra pessoa dá 404 (não revela que existe); o JSON do cidadão não tem autor; só o admin resolve | `reporte/ReporteService.java`, `reporte/dto/ReporteDto.java` |
| A08:2025 Integridade de dados (upload) | Foto conferida pelos bytes iniciais (nome e `Content-Type` ignorados); largura e altura lidas antes de decodificar (até 8000 px e 40 MP); regravada em JPEG sem EXIF/GPS; nome UUID e caminho confinado em `UPLOAD_DIR`; 5 MB no multipart e no service | `reporte/ProcessadorDeImagem.java`, `ArmazenamentoDeFotos.java` |
| A06:2025 Design inseguro (abuso) | 10 reportes por dia por pessoa, contados no banco no fuso de Brasília (429 + `Retry-After` até a meia-noite) | `reporte/ReporteService.java` |
| A10:2025 Tratamento de exceções | Erro inesperado vira 500 genérico com id de ocorrência no log; nada de mensagem interna ou pilha na resposta | `comum/TratadorDeErros.java` |
| A01:2025 Controle de acesso (redirecionamento aberto) | O `voltar` do /entrar só aceita caminho do próprio site (recusa `https://`, `//`, `/\` e caracteres de controle); sessão só no cookie HttpOnly, nada no `localStorage`; cidadão em rota de admin vê 404 | `frontend/src/sessao/voltar.ts`, `RotaProtegida.tsx` |
| A02:2025 Configuração incorreta | Segredos só no `.env`, sem valor padrão; `PropriedadesDl` barra a subida se faltar algum; portas só em 127.0.0.1; erros e health sem detalhes | `application.yml`, `config/PropriedadesDl.java`, `compose.dev.yaml` |
| A02:2025 Configuração incorreta (produção) | Imagem com usuário sem privilégios e só o JRE; perfil prod sem Swagger; HSTS de 1 ano em HTTPS; banco sem porta publicada e site só em 127.0.0.1; fontes servidas como arquivo para a CSP continuar `font-src 'self'` | `Dockerfile`, `docker-compose.yml`, `seguranca/ConfiguracaoSeguranca.java`, `frontend/vite.config.ts` |
| A02:2025 Configuração incorreta (Render) | Banco só na rede privada (`ipAllowList: []`); `JWT_SECRET` gerado pelo Render; senhas pedidas na criação (`sync: false`), nunca no `render.yaml`; `COOKIE_SECURE=true` | `render.yaml` |
| A02:2025 Configuração incorreta (serviço externo, Fase 14) | A busca de endereços passa pelo servidor: a CSP continua `connect-src 'self'` e o IP de quem usa o site não vai para o Nominatim. Texto de 3 a 120 caracteres, 1 consulta por segundo, cache de 24 h, 20 buscas por minuto por IP (429) e 503 com mensagem simples se o serviço cair | `geo/BuscaDeEnderecos.java` |
| A02:2025 Configuração incorreta (serviço externo, Fase 15) | "Traçar rota" passa pelo servidor (OSRM da FOSSGIS): `connect-src 'self'` continua; posição só quando você pede, com 5 casas, sem gravar nem ir ao log; cache de 10 min com 4 casas; 30 caminhos por minuto por IP (429); origem e destino a até 15 km do centro (422). | `geo/CaminhoPelasRuas.java`, `seguranca/ConfiguracaoSeguranca.java` |
| A04:2025 Design inseguro (conteúdo falso, Fase 14) | O admin descarta reporte falso, golpe ou fake news com motivo obrigatório; a foto é apagada do disco depois do commit e o reporte sai da lista principal | `reporte/Reporte.java`, `reporte/ReporteService.java`, `V4__reporte_descartado.sql` |
| A07:2025 Falhas de autenticação (achado na Fase 13, auditoria de padrões inseguros) | `.env.example` da `main` vinha com a senha do banco `troque-esta-senha` (agora vazia: o compose não sobe sem ela) e `DEMO_SENHA` não tinha regra, então as contas de demonstração do site público podiam ter senha trivial (agora a mesma regra do cadastro; fora dela o seed não cria as contas) | `.env.producao.example`, `seed/SeedDemo.java` |
| A07:2025 Falhas de autenticação (achado na Fase 11, auditoria de padrões inseguros) | O perfil prod usava `forward-headers-strategy: framework`, que toma o 1º IP do `X-Forwarded-For` (escolhido pelo cliente): trocando o cabeçalho a cada tentativa, o limite de login e cadastro nunca disparava. Agora é `native` (RemoteIpValve: só confia em proxy interno e lê da direita), com teste em Tomcat real; `ADMIN_SENHA` passou a seguir a regra de senha do cadastro | `application.yml`, `config/PropriedadesDl.java`, `seguranca/IpAtrasDoProxyHttpRealTests.java` |

## 7. Testes

| Tipo | Ferramenta | O que cobre | Quantidade |
|---|---|---|---|
| Integração da API | JUnit 5 + MockMvc | Flyway V1–V4, health público, cadastro, login, limites (429), 401/403, CSRF, logout, renovação e vencimento do token, cabeçalhos | 20 |
| Integração da API da coleta | JUnit 5 + MockMvc | Formato do contrato (horas "HH:mm", tipos em ordem), cache de 5 min, RN01–RN03 e RN07 com 422 por campo, CRUD, `atualizado_em`, 401/403, CSRF com sessão, painel | 19 |
| Integração da API de reportes | JUnit 5 + MockMvc (fotos num `@TempDir`) | JPG com EXIF, PNG e WebP → JPEG sem metadados; GIF renomeado → 415; 6 MB → 413; RN04 (descrição e local) → 422; 11º do dia → 429; outro dono → 404; JSON sem autor; filtros do admin; resolver duas vezes → 409; painel; descartar (motivo obrigatório, 409, fora da lista padrão, sem foto) | 18 |
| Busca de endereços | JUnit 5 + `MockRestServiceServer` (Nominatim simulado) | Só resultados em Diamantina, nome curto, cache, 422 de texto, 503 se o serviço cair, limite por IP | 4 |
| Integração HTTP real | JUnit 5 + servidor em porta aleatória | Cookie `XSRF-TOKEN` legível e conferido no cabeçalho | 1 |
| Integração do domínio | JUnit 5 + Spring Boot Test (banco `diamantina_teste`) | Schema validado, contagens dos dados, tipos do ponto, ordem do trajeto, JSON "HH:mm", 1 consulta por listagem, admin sem duplicar, seed idempotente, fotos de demonstração recriadas, `DEMO_SENHA` fraca recusada | 13 |
| Unidade | JUnit 5 + MockMvc standalone | ProblemDetail de cada erro, foto PNG → JPEG 1600 px, conteúdo falso → 415, fallback da SPA (rota do React × API × arquivo), `DATABASE_URL` do Render → JDBC | 12 |
| Unidade do frontend | Vitest | Utilitários (formatação, distância, Como chegar, busca, validações), `voltarSeguro` e destino depois de entrar | 25 |
| Cliente da API | Vitest (`fetch` simulado) | `X-XSRF-TOKEN`, pedido de `/api/auth/csrf`, ProblemDetail → `ErroApi`, 401 → sessão expirada, nova tentativa com token velho, falha de rede, revalidação após escrita | 8 |
| Rotas | Vitest + Testing Library (`createMemoryRouter`) | Visitante → `/entrar?voltar=`, cidadão no admin → 404, admin com menu, 404 pública, `/mapa/rota/:id` | 8 |
| Telas públicas | Vitest + Testing Library (`fetch` simulado) | Cartões dos tipos, caminhão de hoje, página de tipo, sugestões e resultado da busca; teclado nas sugestões (setas, Esc, Enter), "Nada encontrado" | 6 |
| Filtros do mapa | Vitest | URL ↔ estado (padrões, inválidos, `tipos=` vazio), transições, rótulo do pino, títulos, enquadramento | 12 |
| Tela do mapa | Vitest + Testing Library (Leaflet simulado) | Lista e inativo, chips e voltar do navegador, detalhe do ponto (Como chegar, Reportar aqui), rota, Perto de mim negado, sem GPS e longe, busca por endereço | 8 |
| Telas do cidadão | Vitest + Testing Library (`fetch` e mapa simulados) | Regras e mensagens da conta e do reporte, corpo multipart, resumo e linha do tempo; login com erro e voltar, sessão expirada, e-mail em uso no campo, reporte em 4 etapas (foto recusada, texto mantido ao voltar, envio), reporte de outra pessoa → 404, foto que sumiu vira "Sem foto" | 11 |
| Lógica do admin | Vitest | Mensagens e ordem de `validarPonto`/`validarRota`, 422 do servidor nos campos, redutores (horários, trajeto, bairros marcados à mão), corpo do envio, filtros ↔ URL, contadores | 10 |
| Telas do admin | Vitest + Testing Library (`fetch` e mapa simulados) | Inativar com diálogo e foco no "Reativar", busca e "Limpar filtros", resumo de erros com foco e 422 no campo, resolver com observação, descartar com motivo obrigatório, confirmação ao sair com mudanças, 404 do admin | 7 |

## 8. Usabilidade e acessibilidade

<!-- Fase 11: problemas da auditoria (gravidade · tela · correção). Depois do plano: nota do teste SUS, participantes, tarefas, principais problemas e correções. -->

Auditoria da Fase 11 com Playwright: 23 telas (públicas, cidadão e admin) em 8 tamanhos (360×740 a 1920×1080, retrato e paisagem), medindo rolagem horizontal, `h1` único, nome e rótulo de controles, `alt` de imagens e alvos de toque em 360 px. Nenhuma tela teve rolagem horizontal.

| Gravidade | Tela | Problema | Correção |
|---|---|---|---|
| Média | Início, Tipo de coleta | "Ver a rota no mapa" e "Ver pontos no mapa" com 28 px de altura | Link com `min-height: var(--alvo-minimo)` (44 px), na largura do texto |
| Baixa | Admin (todas) | Logo do menu com 32 px de altura | `min-height: var(--alvo-minimo)` em `.menu-admin__marca` |
| Baixa | Migalhas (cidadão, tipo de coleta, admin) | "Início" e "Rotas" com 37 e 40 px de largura | `min-width: var(--alvo-minimo)` em `.migalhas a` |
| — | Todas | Falsos positivos conferidos: logo com `<img alt>`, cartões e itens de reporte clicáveis por inteiro (`::after`), campos de foto `aria-hidden` acionados por botões, `h1` ausente só antes de a página carregar | Nenhuma |

## 9. Diário das fases

<!-- Uma entrada por fase, no máximo 8 linhas:
### Fase NN — nome (data)
- Entregue: ...
- Decisões: ...
- Problemas e soluções: ...
- Claude Code: modelo, Plan Mode sim/não, o que precisou de correção humana.
-->

### Fase 01 — Docker e esqueleto (27/11)
- Entregue: `backend/` pelo Spring Initializr (Boot 4.2.0, Java 25), migrations V1–V3, `application.yml` com perfis dev/test/prod, segurança provisória, README do backend.
- Decisões: springdoc 3.2.1 (linha para Boot 4); dev libera tudo, os demais perfis só o health (a Fase 3 substitui).
- Problemas e soluções: nenhum; o compose e o init do banco de testes funcionaram sem ajuste.
- Claude Code: Sonnet, sem Plan Mode, sem correção humana.

### Fase 02 — Domínio do backend (27/11)
- Entregue: entidades e repositories de todas as tabelas, DTOs (record) de `docs/API.md` com `de(entidade)`, `TratadorDeErros` com ProblemDetail, `AdminBootstrap`, `SeedDemo` (fotos processadas para JPEG com nome aleatório, sequência do protocolo acertada).
- Decisões: `TipoColeta` é enum com conversor; a tabela `tipo_coleta` tem a entidade de leitura `TipoColetaRegistro`. `ProcessadorDeImagem` já faz JPG/PNG (o seed precisa); WebP entra na Fase 5.
- Problemas e soluções: o `DL_SEED_DEMO=true` do `.env` vencia o perfil test (variável de ambiente tem precedência sobre o yml) e o seed gravou no banco de testes; o surefire agora passa `dl.seed-demo=false` como propriedade de sistema.
- Claude Code: Sonnet, sem Plan Mode, sem correção humana.

### Fase 03 — Segurança e contas (27/11)
- Entregue: `/api/auth` (csrf, cadastro, login, logout, me), JWT HS256 no cookie `DL_SESSAO` com renovação após 15 min, CSRF para SPA, limites de tentativa, 401/403 em ProblemDetail, CSP e cabeçalhos.
- Decisões: o resolvedor ignora o cookie nas rotas públicas (sessão vencida não quebra o mapa nem o login); o limite de login conta só erros e é checado antes da senha; Swagger tem cadeia própria no dev (precisa de estilo inline).
- Problemas e soluções: o spring-security-test troca o repositório de CSRF do MockMvc por um de sessão; o cookie real ganhou um teste com servidor em porta aleatória.
- Claude Code: Plan Mode com Opus; sem correção humana.

### Fase 04 — API da coleta (27/11)
- Entregue: GETs públicos de tipos, pontos, rotas e itens com cache de 5 min; admin com painel, CRUD de pontos (inativar/reativar) e de rotas.
- Decisões: horários validados no service com erro em `horarios.<tipo>`; `atualizado_em` gravado pelo service (mudança só nos horários ou no trajeto não dispara o `@PreUpdate`); o painel já conta os reportes.
- Problemas e soluções: o teste "POST sem CSRF" passou com 201: o resource server ignora o CSRF quando acha token, e o nosso vem do cookie. O `CsrfFilter` voltou a exigir o token em toda escrita.
- Claude Code: Sonnet; sem correção humana.

### Fase 05 — API de reportes (27/11)
- Entregue: criar reporte (multipart `dados` + `foto`), meus reportes, detalhe e foto do cidadão; lista com filtros, detalhe e resolver do admin.
- Decisões: WebP pelo TwelveMonkeys `imageio-webp`; foto apagada no rollback por `TransactionSynchronization`; erro de local em `errors.local`; descrição conferida também sem espaços (o CHECK do banco usa `btrim`).
- Problemas e soluções: o MockMvc não aplica o limite do multipart, então o service também barra acima de 5 MB (413 com o tamanho); filtro inválido e parte `dados` ausente davam texto em inglês e viraram 400 em português.
- Claude Code: Plan Mode (opusplan); sem correção humana.

### Fase 06 — Base do frontend (27/11)
- Entregue: roteador com todas as rotas (mapa e admin sob demanda), layouts público e do admin, 404, `api/cliente.ts`, hooks de dados e de sessão, `RotaProtegida`, aviso flutuante, título, foco no h1 e anúncio da troca de página.
- Decisões: o cliente tenta de novo uma vez quando o token CSRF está velho (trocado no login); erros 4xx não são repetidos pelo TanStack Query.
- Problemas e soluções: no StrictMode o efeito de foco rodava duas vezes e focava o h1 na primeira carga; ao sair, a guarda mandava para `/entrar?voltar=` antes da navegação (o router usa transições) e passou a navegar com `flushSync` antes de limpar a sessão; `.conteudo` e `.secao` no mesmo elemento zeravam a margem lateral.
- Claude Code: Sonnet; sem correção humana.

### Fase 07 — Telas públicas (27/11)
- Entregue: Início (busca com sugestões, caminhão de hoje, cartões dos tipos, como funciona), página de cada tipo e "Onde descarto isso?" com resultado, "Nada encontrado" e "Mais buscados", todas com dados da API e estados de carregando e erro.
- Decisões: a busca roda no aparelho sobre `GET /api/itens` e o termo fica na URL (`?q=`), então voltar refaz a busca; listas do cadastro seguem a ordem do id, como no protótipo.
- Problemas e soluções: a regra que nega a leitura do protótipo também bloqueava o `sed`; os trechos foram lidos pelo servidor local (`npx serve`). No jsdom, `scrollTo` foi simulado no setup dos testes.
- Claude Code: Sonnet; 1 decisão humana (como ler o protótipo).

### Fase 08 — Mapa (27/11)
- Entregue: `/mapa` com pinos e rotas por cor, ícone e traço; chips de tipo e Pontos/Rotas na URL; painel lateral (computador) e inferior (celular) com lista, detalhe do ponto e da rota; "Perto de mim" com todos os estados; zoom, legenda e crédito do OpenStreetMap.
- Decisões: pinos são botões do design system numa camada sobre o Leaflet (teclado e leitor de tela); a lista do painel é o equivalente do mapa; o Leaflet fica num segundo nível de carga sob demanda, com "Tentar de novo" se falhar.
- Problemas e soluções: o enquadramento animado era cortado pelo redimensionamento inicial (passou a ser sem animação, como no protótipo); a legenda cobria pinos (a folga direita mede a legenda); o React Compiler barrou um `lazy` criado no render (trocado por `use()` com promessa que se refaz após falha).
- Claude Code: Plan Mode (Opus no plano, Sonnet na execução); protótipo lido pelo Playwright.

### Fase 09 — Conta e reportes do cidadão (27/11)
- Entregue: Entrar (avisos de saída, sessão expirada e motivo do voltar), Criar conta (requisitos ao vivo, erros do servidor nos campos), Reportar (4 etapas no celular, página única no computador, local por arrasto, toque, setas ou localização, foto com prévia), sucesso com protocolo, Meus reportes e detalhe com linha do tempo, foto e mapa.
- Decisões: regras dos formulários num `superRefine` do zod (as mensagens do protótipo valem sempre, inclusive "as senhas não são iguais"); um só formulário para as 4 etapas, então voltar não perde nada; mapa pequeno compartilhado entre reporte e detalhe.
- Problemas e soluções: o React Compiler barrou `handleSubmit` criado no render (passou para dentro do evento); o pacote principal passou de 500 KB (telas do cidadão sob demanda).
- Claude Code: Sonnet; protótipo lido pelo Playwright; roteiro criar conta → reportar com foto → meus reportes → sair → entrar conferido em 390 e 1440 px.

### Fase 10 — Área do administrador (27/11)
- Entregue: Painel, Pontos (busca e filtros na URL, inativar/reativar), formulário de ponto (mapa, horários por tipo, resumo de erros), Rotas (excluir), editor de rota (cliques, desfazer, limpar, linha ao vivo no traço do tipo, Enter no mapa), Reportes (filtros) e detalhe (autor, foto, mapa, resolver com observação).
- Decisões: formulários com `useReducer` e validadores puros do protótipo (em vez de react-hook-form); 422 do servidor no mesmo resumo; confirmação ao sair com mudanças; foco levado ao novo botão quando o antigo some.
- Problemas e soluções: depois de salvar, as listas vinham do cache HTTP de 5 min; o cliente passou a revalidar por 5 min após uma escrita.
- Claude Code: Plan Mode; telas comparadas com o protótipo em 390 e 1440 px pelo Playwright; revisão web-design-guidelines.

### Fase 11 — Revisão (27/11)
- Entregue: auditoria de padrões inseguros (IP real atrás do proxy, regra de senha no `ADMIN_SENHA`), dica da observação ao resolver corrigida, simplificação de `reporte/`, `seguranca/` e `paginas/mapa/`.
- Decisões: perfil prod com `forward-headers-strategy: native` (só confia em proxy interno); refatorações sem mudar comportamento, conferidas pelo diff e pelos testes.
- Problemas e soluções: com `framework`, trocar o `X-Forwarded-For` driblava o limite de login; novo teste em Tomcat real cobre o caso.
- Claude Code: Sonnet, sem Plan Mode; dois agentes code-simplifier em paralelo (backend e frontend), diffs revistos antes do commit.
- Depois do merge: auditoria de responsividade e acessibilidade (seção 8); alvos de toque ajustados só no CSS.

### Fase 12 — Produção (27/11)
- Entregue: `Dockerfile` multi-stage (React + API num container), `docker-compose.yml` de produção, fallback da SPA com cache longo em `/assets`, HSTS, README da `main`, manual com 13 capturas, `PROCESSO.md` completo.
- Decisões: o próprio Spring serve o build do React (um container, mesma origem, sem CORS); `deploy/render/README.md` passa a ir para a `main`.
- Problemas e soluções: no build, o Vite embutia fontes pequenas como `data:` e a CSP as barrava (fontes agora sempre em arquivo). As capturas revelaram o texto do Início colado na borda (`.destaque__grade` zerava o recuo do `.conteudo`) e o **Entrar** caindo para a segunda linha no celular; corrigidos no CSS e conferidos de 320 a 1440 px.
- Validação: projeto isolado `dl-teste` com banco zerado, dois containers healthy, login do admin, reporte com foto, testes do backend e do frontend passando.
- Claude Code: Sonnet, sem Plan Mode; capturas e roteiro pelo Playwright.

### Fase 13 — Render (27/11)
- Entregue: `render.yaml` corrigido, conversão de `DATABASE_URL` para JDBC, fotos de demonstração recriadas a cada subida, "Sem foto" no lugar de imagem quebrada, tutorial do Render reescrito, auditoria de padrões inseguros.
- Decisões: a aplicação lê o endereço do banco no formato do Render (`config/UrlDoBancoDoRender.java`, um `EnvironmentPostProcessor`) em vez de montar a URL no `render.yaml`; o Docker local continua com `DB_URL`.
- Problemas e soluções: a documentação atual do Blueprint só aceita `connectionString`, `user`, `password` e `database` em `fromDatabase`; o `render.yaml` usava `host` e `port` e falharia na criação. O `Workflow` do plugin insecure-defaults não existe nesta versão do Claude Code: a auditoria foi feita à mão com as 6 categorias do plugin.
- Validação: imagem rodando como no Render (`PORT=10000`, `DATABASE_URL`, 512 MB, container novo a cada subida): 273 MB em uso, fotos recriadas, login com cookie `Secure` atrás do proxy.
- Claude Code: Sonnet, sem Plan Mode; documentação do Render lida por um agente web-fetch.

### Fase 14 — Ajustes do uso (30/11)
- Entregue: Perto de mim com o motivo real da falha; busca por endereço (mapa e cadastro de ponto); "Usar minha localização" no ponto; bairro só pela escolha do admin; cabeçalho numa linha em qualquer largura; ativos antes dos inativos; descartar reporte falso (status `DESCARTADO`, V4); rotas mais largas na cor da legenda; páginas de tipo com "Para onde vai", "Por que separar" e "Cuidados e por quê"; "Descarte em:" numa coluna alinhada.
- Decisões: geocodificação pelo backend (Nominatim) em vez do navegador, para manter `connect-src 'self'`; descartar em vez de apagar, para guardar o registro com motivo.
- Problemas e soluções: o GPS funcionava, mas toda falha (GPS desligado, tempo esgotado, página sem https) aparecia como "sem permissão"; agora há nova tentativa com precisão baixa e uma mensagem por caso. O cabeçalho quebrava em 320, 440–520 e 800–1024 px porque a barra usava `flex-wrap`.
- Claude Code: Plan Mode com Opus; perguntas ao usuário sobre busca, descarte e bairros; testes de ponta a ponta com o Playwright.
- Correção depois da publicação: no Render as rotas saíam no azul padrão do Leaflet. O `react-leaflet` aplica `pathOptions` com `setStyle`, que ignora `className`; no desenvolvimento o modo estrito do React montava o mapa duas vezes e escondia o defeito. Classe e `interactive` agora vão como props da `Polyline`, conferidas com o build de produção (`vite preview`).
- Pedido depois da publicação: bairro "Outro" (com nome opcional) no cadastro de ponto; saiu o texto "perto de <bairro>", que comparava com só 10 pontos fixos e errava muito. Reportes mostram o link "Abrir o local no OpenStreetMap".

### Fase 15 — Mapa inteligente (02/12)
- Entregue: distância de você até cada ponto (posição acompanhada desde que o mapa abre); "Traçar rota" a pé ou de carro desenhada no mapa; rotas de coleta pelas ruas e pontos em ruas reais (V5); "Seguir as ruas" no editor de rotas; mapa mais rápido; lista corrigida em notebook; visual novo em teste (`estilos/tema.css`).
- Decisões: roteamento pelo backend (OSRM da FOSSGIS, o mesmo do "Como chegar"), sem chave; blocos do OpenStreetMap sem o filtro cinza (o CARTO Voyager, escolhido antes, passou a exigir chave de API); o tema novo num arquivo só, por cima do protótipo, para comparar e desfazer com uma linha.
- Problemas e soluções: as rotas da V3 eram linhas retas entre vértices inventados, e o Mercado Velho estava 500 m fora do lugar. O script local consultou o Nominatim e o OSRM e simplificou os trajetos (cerca de 4 m). No notebook, os filtros sem rolagem ocupavam a coluna inteira e a lista ficava sem altura.
- Claude Code: Plan Mode com Opus; 4 perguntas ao usuário (serviço de rotas, mapa base, origem da distância, alcance do visual).
- Pedidos no fim da fase: nome novo **Separa Aí** (logo com o diamante nas 4 cores dos tipos, texto da Jost em contornos); excluir ponto de vez (`DELETE /api/admin/pontos/{id}`, com confirmação; RN07 atualizada); fotos reais nos reportes de demonstração por `scripts/fotos-demo.mjs` (Wikimedia Commons, só CC0/domínio público/CC BY, licença conferida pela API, créditos em `seed/fotos/CREDITOS.md`).
- Correção depois da publicação: num clone sem `main` local, `scripts/publicar.sh` recriava a `main` do zero (`--orphan`), sem o histórico do GitHub, e o push era recusado. Agora busca a `origin/main` e parte dela, avança a local atrasada e para com explicação se as duas divergirem; testado em repositórios descartáveis (o script antigo falhava no mesmo cenário).

## 10. Limitações e próximos passos

Ficou de fora da versão 1 (`docs/REQUISITOS.md`): apoios da comunidade e moderação, expiração de reportes, modo
offline (PWA), notificações, caminhão em tempo real, leitura em voz alta e controles próprios de fonte e contraste.

| Limitação atual | Próximo passo |
|---|---|
| Sem recuperação de senha | Envio de link por e-mail com validade curta |
| Fotos em disco local (somem no plano gratuito do Render) | Armazenamento de objetos (S3 ou similar) |
| Limite de tentativas em memória (um só servidor) | Contador no banco ou no Redis se houver mais de uma instância |
| Banco gratuito do Render expira em 30 dias | Plano pago ou banco gerenciado de outro provedor |
| Teste SUS ainda não aplicado | Aplicar o roteiro de `docs/usabilidade/TESTE_SUS.md` no endereço público |
