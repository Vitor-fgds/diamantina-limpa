<p><img src="frontend/public/marca/logo-horizontal.svg" alt="Diamantina Limpa" width="240"></p>

# Diamantina Limpa · guia de desenvolvimento

Onde e quando descartar o lixo em Diamantina (MG). Este é o **kit de desenvolvimento** (branch `dev`): plano por
fases para o Claude Code, skills, banco testado, protótipo aprovado, frontend inicial e documentos de entrega.
Projeto Diamantina Inteligente · Engenharia de Software · UFVJM.

![Java 25](https://img.shields.io/badge/Java-25-11242f?style=flat-square)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4-11242f?style=flat-square)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-11242f?style=flat-square)
![React 19](https://img.shields.io/badge/React-19-11242f?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-primeiro-e3a21a?style=flat-square)
![Render](https://img.shields.io/badge/Render-deploy-e3a21a?style=flat-square)

## O que vamos construir

| Quem | O que faz |
|---|---|
| **Visitante** | Lê as páginas de cada tipo de coleta; vê no mapa os pontos e as rotas dos caminhões, com filtros por tipo; "Perto de mim"; "Onde descarto isso?" |
| **Cidadão** (com conta) | Reporta um problema com local, tipo, descrição e foto; acompanha os próprios reportes |
| **Administrador** | Painel; cadastra, edita e inativa pontos; desenha rotas no mapa; resolve reportes |

Visual idêntico ao protótipo (`docs/prototipo/index.html`), responsivo de 320 a 1920 px, WCAG 2.1 AA,
meta de **80+ no SUS**. Roda em qualquer computador com Docker e fica publicado no Render.

## Comece aqui

1. Abra `docs/PLANO.md` e faça a **Fase 0** (1 hora): ferramentas, repositório, `bash setup-skills.sh`, `.env`.
2. A cada fase: crie a branch, abra o Claude Code, cole o prompt, revise, teste, pull request para a `dev`.

| Para rodar o projeto | Para desenvolver com o Claude Code |
|---|---|
| Git e Docker Desktop | + Claude Code, GitHub CLI (`gh`) e Node 22 (só para as ferramentas do Claude) |

```bash
cp .env.example .env            # preencha o JWT_SECRET (o comando está no arquivo)
docker compose up -d            # banco + backend + frontend (depois da Fase 1)
# http://localhost:24173
```

> [!TIP]
> No Windows, rode os scripts `.sh` no **Git Bash**. Se o Vite não atualizar a página, use `VITE_POLLING=1` no `.env`.

## Contas e acessos necessários

| Serviço | Para quê | Observação |
|---|---|---|
| GitHub | Repositório, pull requests, Render lê o código daqui | `gh auth login` em cada computador |
| Claude (Claude Code) | Desenvolvimento | `/model sonnet` por padrão; `opusplan` nas fases com Plan Mode |
| Render | Publicação com HTTPS | Conta pelo GitHub; o plano gratuito basta para a demonstração (limites no tutorial) |
| Context7 | Documentação atualizada das bibliotecas | Funciona sem conta; chave gratuita aumenta o limite |

## O que já vem pronto

| Pronto | Onde |
|---|---|
| Frontend inicial (Vite + React 19 + TypeScript) que já compila, com lint e testes passando | `frontend/` |
| 39 componentes do design system em React, com as mesmas classes do protótipo | `frontend/src/design-system/` |
| CSS completo do protótipo (tokens, componentes, telas, responsivo) | `frontend/src/estilos/` |
| Logos, favicon, 40 ícones, fontes servidas pelo próprio site | `frontend/public/`, `@fontsource` |
| Textos das páginas de tipo, bairros, tipos de reporte; formatação, distância, busca e validações com testes | `frontend/src/conteudo/`, `frontend/src/utils/` |
| Tipos da API e contrato completo | `frontend/src/tipos/api.ts`, `docs/API.md` |
| Banco testado: schema, 4 tipos, 26 itens, 10 pontos, 4 rotas; dados de demonstração | `docs/banco/` |
| Docker de desenvolvimento (banco + backend + frontend) | `compose.dev.yaml`, `docker/` |
| Skills do projeto e permissões do Claude Code | `.claude/` |
| Roteiro do teste SUS e script da nota | `docs/usabilidade/`, `scripts/sus.mjs` |
| Esqueletos do processo de desenvolvimento e do manual (o Claude Code completa a cada fase) | `docs/PROCESSO.md`, `docs/MANUAL_DO_USUARIO.md` |

## As branches

| Branch | Para quem | O que tem |
|---|---|---|
| `main` | Quem só quer rodar (e o Render) | Código, `Dockerfile`, `docker-compose.yml`, README de uso |
| `dev` | O grupo | Tudo, inclusive este guia, o plano, as skills e os documentos |
| `fase/NN-nome` | Cada etapa | O trabalho da fase; fica guardada (e a tag `fase-NN` marca o merge) |

A `main` só muda por `bash scripts/publicar.sh main`, que copia da `dev` os caminhos de `scripts/publicar/main.txt`.

## As fases

| Fase | Branch | Entrega |
|---|---|---|
| 0 | – | Ambiente, repositório, skills |
| 1 | `fase/01-docker` | Banco, backend e frontend rodando no Docker; migrations aplicadas |
| 2 | `fase/02-dominio` | Entidades, DTOs, erros, admin inicial, dados de demonstração |
| 3 | `fase/03-seguranca` | Cadastro, login, JWT em cookie, CSRF, limites, cabeçalhos |
| 4 | `fase/04-api-coleta` | Tipos, pontos, rotas, itens, painel e CRUDs do admin |
| 5 | `fase/05-api-reportes` | Reportes com foto segura, acesso por dono, resolução |
| 6 | `fase/06-front-base` | Rotas, layouts, cliente da API, sessão, avisos |
| 7 | `fase/07-telas-publicas` | Início, tipos de coleta, Onde descarto isso? |
| 8 | `fase/08-mapa` | Mapa com pontos, rotas, filtros e Perto de mim |
| 9 | `fase/09-cidadao` | Entrar, criar conta, reportar, meus reportes |
| 10 | `fase/10-admin` | Painel, pontos, rotas e reportes do administrador |
| 11 | `fase/11-revisao` | Segurança, acessibilidade, responsividade + piloto do SUS |
| 12 | `fase/12-producao` | Ajustes do piloto, Docker de produção, manual e processo, `main` |
| 13 | `fase/13-render` | Tutorial do Render e publicação |

## Skills do Claude Code

| Skill | O que garante |
|---|---|
| `dl-identidade` | Telas iguais ao protótipo, mapa de linhas do protótipo, rotas, tom de voz |
| `react-padroes` | Rotas, dados, sessão, formulários, responsividade, acessibilidade, segurança no navegador |
| `mapa-leaflet` | Mapas com pinos acessíveis, rotas por tipo, Perto de mim, editores do admin |
| `spring-api-padroes` | Camadas, JPA, erros, JWT em cookie + CSRF, limites, upload seguro, testes |
| `docker-ambiente` | Compose de dev e de produção, Dockerfile, problemas comuns |
| `render-deploy` | Publicação e tutorial do Render |
| `fluxo-git` | Branches, commits, tags, publicação da main |
| `documentacao` | Processo de desenvolvimento e manual do usuário prontos para PDF |
| `usabilidade-sus` | Checklist de usabilidade, auditoria responsiva e piloto do SUS |

Instaladas pelo `setup-skills.sh`: `context7`, `typescript-lsp`, `security-guidance`, `code-simplifier`,
`insecure-defaults`, `vercel-react-best-practices`, `web-design-guidelines` e o Playwright MCP.

## Mapa das pastas

```
CLAUDE.md                 memória do projeto para o Claude Code (lida em toda sessão)
setup-skills.sh           instala plugins, skills e MCPs do projeto
compose.dev.yaml          Docker de desenvolvimento
.claude/                  permissões e skills do projeto
frontend/                 React (já começado)
backend/                  Spring Boot (criado na Fase 1)
docker/db/init/           cria o banco de testes
docs/
  PLANO.md                fases com os prompts
  REQUISITOS.md · API.md · BANCO_DE_DADOS.md
  PROCESSO.md · MANUAL_DO_USUARIO.md     documentos de entrega (viram PDF)
  banco/                  SQL testado + demonstração
  prototipo/index.html    protótipo aprovado (fonte da verdade visual)
  design-system/          regras e uma página por componente
  usabilidade/            roteiro do SUS e respostas
  originais/              Entrega 1 (PDF e slides)
deploy/render/README.md  tutorial do Render
render.yaml               Blueprint do Render (vai para a main)
scripts/                  publicar.sh, sus.mjs
```

---

Um sistema do projeto Diamantina Inteligente · Engenharia de Software · UFVJM.
