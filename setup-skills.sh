#!/usr/bin/env bash
# Instala plugins, skills e MCPs com escopo de PROJETO (.claude/), para todo o grupo usar o mesmo conjunto.
# Cada integrante roda uma vez, na raiz do repositório. Windows: rode no Git Bash.
# Precisa de: Claude Code e Node 22 (o Node serve só a estas ferramentas; o projeto roda no Docker).
set -uo pipefail

ok()    { printf '  [ok] %s\n' "$1"; }
aviso() { printf '  [aviso] %s\n' "$1"; }

command -v claude >/dev/null 2>&1 || { echo "Instale o Claude Code antes."; exit 1; }
command -v node   >/dev/null 2>&1 || aviso "Node não encontrado: as skills da Vercel e o Playwright MCP não vão instalar."

echo "==> Servidor de linguagem TypeScript (o plugin LSP ajuda o Claude a navegar no código sem ler arquivos inteiros)"
npm install -g typescript typescript-language-server >/dev/null 2>&1 && ok "typescript-language-server" || aviso "não instalou o typescript-language-server"

echo "==> Marketplace oficial da Anthropic"
claude plugin marketplace add anthropics/claude-plugins-official >/dev/null 2>&1 || true

echo "==> Plugins oficiais"
for p in typescript-lsp context7 security-guidance code-simplifier; do
  claude plugin install "$p@claude-plugins-official" --scope project >/dev/null 2>&1 && ok "$p" || aviso "não instalou $p (instale pelo /plugin)"
done

echo "==> Trail of Bits: auditoria de configurações inseguras"
claude plugin marketplace add trailofbits/skills >/dev/null 2>&1 || true
claude plugin install insecure-defaults@trailofbits --scope project >/dev/null 2>&1 \
  && ok "insecure-defaults" \
  || aviso "abra /plugin, procure insecure-defaults no marketplace trailofbits e instale com escopo de projeto"

echo "==> Vercel: desempenho do React e diretrizes de interface (vão para .claude/skills/)"
for s in vercel-react-best-practices web-design-guidelines; do
  npx -y skills add vercel-labs/agent-skills --skill "$s" --agent claude-code >/dev/null 2>&1 && ok "$s" || aviso "não instalou $s"
done

echo "==> Playwright MCP: o Claude Code abre o navegador e confere as telas de 360 a 1440 px"
claude mcp add playwright --scope project -- npx -y @playwright/mcp@latest >/dev/null 2>&1 && ok "playwright" || aviso "não instalou o Playwright MCP"

echo
echo "Pronto. Abra 'claude' na raiz e confira com /plugin, /skills, /mcp e /context."
echo "Context7 funciona sem conta; com muitas consultas, crie uma chave gratuita em context7.com."
