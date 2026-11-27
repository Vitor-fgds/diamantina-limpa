---
name: documentacao
description: Como manter os documentos de entrega do Diamantina Limpa — docs/PROCESSO.md (processo, padrões de projeto, refatorações, segurança, testes, SUS) e docs/MANUAL_DO_USUARIO.md (com capturas de tela) — e os READMEs. Use ao fechar TODA fase e sempre que mexer em documentação.
---

# Documentação que vira PDF

Os dois documentos finais são convertidos em PDF pela equipe. Regra de ouro: **breve e esclarecedor**.
`docs/PROCESSO.md` ≤ 12 páginas; `docs/MANUAL_DO_USUARIO.md` ≤ 10 páginas. Os dois já têm as seções:
substitua os comentários `<!-- ... -->` por conteúdo; não crie seções novas sem necessidade.

## Formato (para o PDF sair limpo)

- Markdown simples: títulos `##`/`###`, listas, tabelas, imagens PNG. **Sem Mermaid, sem HTML, sem emoji.**
- Frases curtas, voz ativa, português do Brasil. Tabela no lugar de parágrafo sempre que couber.
- Código só quando indispensável e com no máximo 8 linhas.
- Imagens com caminho relativo a `docs/` (`![Mapa no celular](manual/img/04-mapa.png)`), PNG de até 200 KB.

## Ao fechar cada fase (5 minutos, obrigatório)

1. **Diário das fases** (`PROCESSO.md` §9), no máximo 8 linhas:
   ```markdown
   ### Fase 08 — Mapa (27/11)
   - Entregue: mapa com pinos e rotas por tipo, filtros na URL, painel, Perto de mim.
   - Decisões: pinos como botões sobre o Leaflet (acessíveis por teclado), não marcadores de imagem.
   - Problemas e soluções: o painel inferior escondia pinos; enquadramento passou a considerar a altura dele.
   - Claude Code: Plan Mode com Opus; 1 correção humana (ordem das rotas selecionadas).
   ```
2. Se apareceu, uma linha na tabela certa:
   - **Padrões de projeto** (§4): só os que existem no código, com o arquivo. Exemplos prováveis: Camadas
     (Controller → Service → Repository), DTO, Repository, Injeção de Dependência, Front Controller
     (DispatcherServlet), Cadeia de Responsabilidade (filtros do Spring Security), Adapter (mapeadores
     entidade → DTO; `ProvedorLink` ligando o design system ao React Router), Provider/Context (sessão, avisos),
     Observer (cache do TanStack Query), Strategy (validação por tipo de imagem), Template Method
     (`ResponseEntityExceptionHandler`), Singleton (beans).
   - **Refatorações** (§5): fase · o que mudou · motivo · resultado (ex.: "100 → 40 linhas", "1 consulta em vez de 11").
   - **Segurança** (§6): risco OWASP · medida · arquivo.
   - **Testes** (§7): atualize as quantidades.
3. Tela nova para o usuário → seção dela no `MANUAL_DO_USUARIO.md` (abaixo).
4. Marque o checkbox da fase em `docs/PLANO.md`.

## Manual do usuário

- Para cada tarefa: objetivo em 1 frase, passos numerados (verbo no início, nome exato do botão em **negrito**),
  uma imagem, e "Se der errado" quando houver um erro comum.
- Fale com "você". Nada de termos técnicos (API, token, JSON, cookie).
- Textos dos botões exatamente como na tela.

### Capturas (Fase 12, com o Playwright MCP)

Largura 390 px (celular), dados de demonstração, PNG em `docs/manual/img/`:
`01-inicio.png`, `02-tipo-coleta.png`, `03-onde-descartar.png`, `04-mapa.png`, `05-mapa-ponto.png`,
`06-perto-de-mim.png`, `07-criar-conta.png`, `08-reportar.png`, `09-meus-reportes.png`, `10-admin-painel.png`,
`11-admin-ponto.png`, `12-admin-rota.png`, `13-admin-reporte.png` (as do admin em 1280 px).

## READMEs

| Arquivo | Para quem | Conteúdo |
|---|---|---|
| `README.md` (dev) | O grupo | Já existe: guia do kit. Atualize só o que mudar |
| `backend/README.md` | Quem mexe no backend | Rodar, testar, pacotes (curto) |
| `docs/produto/README.md` → README da main | Quem só quer rodar | Início rápido com Git e Docker (Windows e Linux/macOS), contas de demonstração, solução de problemas |
| `deploy/render/README.md` | Quem vai publicar | Tutorial passo a passo (skill `render-deploy`) |

Todo comando de README é testado antes de entrar.
