---
name: usabilidade-sus
description: Garantir boa nota no teste SUS (System Usability Scale) e responsividade completa no Diamantina Limpa — checklist de usabilidade por tela, auditoria com Playwright em várias larguras, zoom e teclado, e condução do piloto com usuários. Use ao construir telas (fases 7–10), na revisão (Fase 11) e no teste com usuários depois do plano.
---

# Usabilidade e SUS

O SUS mede a impressão geral depois de usar o sistema (0–100; média 68; meta do projeto **80+**). As 10
perguntas premiam o que é **simples, consistente, previsível e que dá confiança**. Cada item abaixo protege uma
ou mais perguntas (Q1–Q10 em `docs/usabilidade/TESTE_SUS.md`).

## Checklist por tela (aplique ao construir)

| Regra | Pergunta do SUS que protege |
|---|---|
| A tarefa principal da tela é óbvia: um só botão primário, com verbo | Q3 fácil, Q8 atrapalhado |
| Mesmo componente, mesmo texto, mesmo lugar em todas as telas (use o design system; não invente variações) | Q6 inconsistência, Q5 integrado |
| Toda ação tem retorno em até 1 s: botão `carregando`, aviso de sucesso, foco no resultado | Q9 confiança |
| Erros dizem o que houve e o que fazer; nada se perde ao errar (formulário mantém o que foi digitado) | Q9, Q2 complexo |
| Ação destrutiva pede confirmação (`Dialogo`) e diz a consequência | Q9 |
| Nenhum termo técnico; textos do protótipo palavra por palavra | Q4 precisa de ajuda, Q10 aprender coisas |
| Caminhos curtos: busca e mapa a 1 toque do Início; reportar a 1 toque do ponto no mapa | Q3, Q7 aprender rápido |
| Estado vazio sempre com uma ação ("Reportar problema", "Ver todos os pontos") | Q4 |
| Voltar do navegador funciona e desfaz filtros; links compartilháveis | Q6, Q8 |
| Ligações entre telas: tipo → mapa filtrado; ponto → reportar com local; sucesso → meus reportes | Q5 integrado |
| Valores padrão bons: todos os tipos marcados; mapa já enquadrado; local do reporte já sugerido | Q2, Q3 |

## Responsividade (toda tela, antes de concluir)

- Larguras: **360, 390, 768, 1024, 1440** e 1920 px; celular em **paisagem** (844 × 390); **zoom de 200%** em 1280 px.
- Nada cortado, sem rolagem horizontal (`document.documentElement.scrollWidth <= innerWidth`), textos não se
  sobrepõem, botões com 44 px ou mais, alvos a 8 px uns dos outros.
- Celular: botão principal ao alcance do polegar (`acoes--bloco`), painel do mapa sem cobrir o pino escolhido,
  teclado virtual não esconde o campo em foco.
- Imagens e mapa se adaptam; tabelas do admin viram cartões quando a área fica estreita (container query já no CSS).

## Auditoria (Fase 11, com o Playwright MCP)

1. Para cada rota da tabela da skill `dl-identidade` e cada largura acima: abra, tire captura, meça
   `scrollWidth`, e liste o que quebrou.
2. Só teclado: `Tab` passa por tudo na ordem visual, foco sempre visível, `Esc` fecha menus e diálogos, mapa
   operável pela lista.
3. Leitor de tela (rápido): títulos `h1` únicos, campos com rótulo, botões só de ícone com `aria-label`,
   anúncios de troca de rota e de resultados.
4. Contraste: só tokens; confira qualquer combinação nova (4,5:1 texto, 3:1 bordas e ícones).
5. Desempenho: `npx -y lighthouse <url> --only-categories=performance,accessibility --form-factor=mobile
   --quiet --chrome-flags="--headless"` no Início e no Mapa (meta 80+ em desempenho, 95+ em acessibilidade).
6. Classifique: **alta** (impede a tarefa), **média** (atrasa ou confunde), **baixa** (incômodo). Corrija alta e
   média; registre tudo em `docs/PROCESSO.md` §8.

## Teste com pessoas (depois da Fase 13, fora do plano)

Roteiro, tarefas, questionário e cálculo: `docs/usabilidade/TESTE_SUS.md`; respostas em
`docs/usabilidade/resultados.csv`; nota com `node scripts/sus.mjs`. Depois do teste, leia a seção "Resultados",
corrija os problemas altos e médios e registre a nota em `docs/PROCESSO.md` §8.

Lembrete: "Perto de mim" e "Usar minha localização" só funcionam em `https://` ou `http://localhost`.
