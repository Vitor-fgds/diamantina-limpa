# Requisitos da versão 1

Recorte da Entrega 1 (`docs/originais/entrega-1.pdf`) para uma primeira versão que cabe em uma semana. Ficaram
para depois: apoios da comunidade, moderação com limite de apoios, expiração, modo offline (PWA), notificações,
caminhão em tempo real, leitura em voz alta e controle de fonte/contraste próprios (o zoom do navegador cobre).
A coluna **Fase** diz em que fase do `docs/PLANO.md` o item fica pronto (back / front).

## Requisitos funcionais

| ID | O sistema deve | Fase |
|---|---|---|
| RF01 | Ter login com dois perfis: cidadão (cadastro próprio) e administrador (criado pelo sistema). | 3 / 9 |
| RF02 | Mostrar a página inicial com a busca "Onde descarto isso?", os 4 tipos de coleta e o caminhão de hoje. | 4 / 7 |
| RF03 | Ter uma página estática por tipo de coleta: o que é, como funciona, dias e horários, pode e não pode, como preparar. | 4 / 7 |
| RF04 | Mostrar no mapa os pontos de coleta e as rotas dos caminhões, diferenciados por cor, ícone e traço de cada tipo. | 4 / 8 |
| RF05 | Filtrar pontos e rotas por tipo de coleta (um ou vários), com o estado do filtro no endereço da página. | – / 8 |
| RF06 | Mostrar o detalhe do ponto (endereço, tipos, dias e horários, acessibilidade, "Como chegar") e da rota (dias, horário, bairros). | 4 / 8 |
| RF07 | "Perto de mim": com permissão de localização, listar os 3 pontos ativos mais próximos que aceitam os tipos marcados, com a distância, calculada no aparelho. | – / 8 |
| RF08 | "Onde descarto isso?": buscar um item ignorando acentos e maiúsculas, também pelos sinônimos, e dizer o tipo, a dica e quantos pontos aceitam. | 4 / 7 |
| RF09 | Permitir ao cidadão reportar um problema: local no mapa (ou minha localização), tipo, descrição e foto opcional; devolver o protocolo. | 5 / 9 |
| RF10 | Permitir ao cidadão ver só os próprios reportes, com status e linha do tempo. | 5 / 9 |
| RF11 | Mostrar ao administrador um painel com contadores e os últimos reportes abertos. | 4 / 10 |
| RF12 | Permitir ao administrador cadastrar, editar, inativar e reativar pontos de coleta (marcador no mapa e horários por tipo). | 4 / 10 |
| RF13 | Permitir ao administrador cadastrar, editar e excluir rotas desenhando o trajeto no mapa. | 4 / 10 |
| RF14 | Permitir ao administrador filtrar os reportes, ver o detalhe (com autor) e marcar como resolvido com observação opcional. | 5 / 10 |

## Regras de negócio (com a mensagem que a pessoa vê)

| ID | Regra | Mensagem / status HTTP |
|---|---|---|
| RN01 | Ponto tem ≥ 1 tipo; cada tipo tem ≥ 1 horário; cada horário tem ≥ 1 dia e fim depois do início. | "escolha pelo menos um tipo de coleta." · "inclua pelo menos um horário de Vidro." · "o fim precisa ser depois do início." → 422 |
| RN02 | Ponto: nome e endereço com ≥ 3 letras, bairro escolhido, local marcado no mapa. | "escreva o nome do ponto." · "marque o local do ponto no mapa." → 422 |
| RN03 | Rota: nome ≥ 3, um tipo, ≥ 1 dia, fim depois do início, ≥ 1 bairro, trajeto com ≥ 2 pontos. | "desenhe o trajeto no mapa: toque em pelo menos 2 pontos." → 422 |
| RN04 | Reporte: descrição de 10 a 500 caracteres; local a até 15 km do centro de Diamantina. | "conte um pouco mais: pelo menos 10 letras." · "o local precisa ficar em Diamantina." → 422 |
| RN05 | Foto opcional: JPG, PNG ou WebP, até 5 MB, conferida pelo conteúdo (não pela extensão). O servidor reduz para no máximo 1600 px, regrava em JPEG e apaga os metadados (inclusive GPS). | "o arquivo não é JPG, PNG ou WebP. Escolha outra foto." → 415 · "a foto tem 7,4 MB. O tamanho máximo é 5 MB." → 413 |
| RN06 | Protocolo `DL-<ano>-<número de 4 dígitos>`, gerado pelo servidor, único. | – |
| RN07 | Tirar um ponto de uso é inativar; o histórico fica. Ponto inativo aparece cinza no mapa com "Em manutenção". Para ponto cadastrado por engano ou que deixou de existir, o administrador pode excluir de vez (com confirmação; os horários saem junto). | – |
| RN08 | Só o administrador resolve reportes. RESOLVIDO grava a data e quem resolveu; não volta para ABERTO. | 403 / 409 "este reporte já foi resolvido." |
| RN09 | O autor de um reporte nunca aparece para outros cidadãos; o cidadão só acessa os próprios reportes e fotos (outro id → 404). Reportes nunca aparecem no mapa público. | 404 |
| RN10 | Conta: nome ≥ 2, e-mail válido e único (sem diferenciar maiúsculas), senha ≥ 8 com letras e números. | "já existe uma conta com este e-mail." → 409 |
| RN11 | Login com erro genérico ("E-mail ou senha incorretos.") e limite de 5 tentativas por minuto por IP e e-mail. | 401 · 429 "muitas tentativas. Espere 1 minuto e tente de novo." |
| RN12 | Limite de 10 reportes por dia por cidadão e de 5 contas novas por hora por IP. | 429 "você já enviou 10 reportes hoje. Tente de novo amanhã." |
| RN13 | Sessão expira depois de 60 minutos sem uso (renovação deslizante). | 401 → tela de Entrar com "sua sessão expirou" |

## Requisitos não funcionais

| ID | Categoria | Requisito | Como verificar |
|---|---|---|---|
| RNF01 | Usabilidade | Nota no SUS ≥ 80 (A) no teste com usuários; tarefas principais em até 3 toques a partir do início. | `docs/usabilidade/TESTE_SUS.md` + `node scripts/sus.mjs` |
| RNF02 | Responsividade | Funciona de 320 a 1920 px, retrato e paisagem, sem rolagem horizontal; celular primeiro. | Playwright em 360, 768, 1024, 1440 |
| RNF03 | Acessibilidade | WCAG 2.1 AA: contraste, foco visível, teclado, rótulos, zoom 200%, alvos ≥ 44 px; todo mapa tem lista equivalente. | skill `usabilidade-sus` |
| RNF04 | Segurança | OWASP Top 10: JWT em cookie HttpOnly + CSRF, BCrypt, controle por perfil e por dono, limites de tentativa, upload seguro, cabeçalhos e CSP, segredos em variáveis. | Fase 11 (`/security-review`, `insecure-defaults`) |
| RNF05 | Desempenho | Início e mapa abrem em até 3 s em 4G (Lighthouse mobile ≥ 80 em desempenho). | Fase 11 |
| RNF06 | Privacidade (LGPD) | Coleta mínima: "Perto de mim" não envia a localização; local só é enviado no reporte; fotos sem metadados. | Fase 11 |
| RNF07 | Portabilidade | Roda em qualquer computador só com Git e Docker; publicado no Render com HTTPS. | Fases 1, 12 e 13 |
| RNF08 | Manutenção | Camadas no backend, DTOs, testes das regras de negócio, documentação de processo e manual atualizados a cada fase. | `docs/PROCESSO.md` |
