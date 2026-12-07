# Separa Aí — guia da coleta de lixo de Diamantina

**Relatório de desenvolvimento e manual do usuário**

Projeto Diamantina Limpa · Projeto Diamantina Inteligente
Disciplina de Engenharia de Software · Universidade Federal dos Vales do Jequitinhonha e Mucuri (UFVJM)

Autores: _[nomes do grupo]_
Diamantina (MG), dezembro de 2026

<div style="page-break-after: always;"></div>

## Sumário

1. Introdução
2. Visão geral da solução
3. Requisitos
4. Processo de desenvolvimento
5. Arquitetura
6. Banco de dados
7. Padrões de projeto
8. Segurança e privacidade
9. Qualidade: testes, refatorações e usabilidade
10. Manual do usuário
11. Implantação
12. Limitações e próximos passos
13. Conclusão

<div style="page-break-after: always;"></div>

## 1. Introdução

### 1.1 O problema

Em Diamantina, como em muitas cidades, quem quer separar o lixo esbarra em perguntas simples sem resposta fácil:
em que dia passa o caminhão da reciclagem no meu bairro? Onde entrego vidro? Pilha vai em qual lixo? E, quando
há um problema (lixo acumulado na esquina, contêiner cheio, descarte irregular), não existe um canal simples para
avisar a prefeitura e acompanhar se algo foi feito.

A informação existe, mas está espalhada, desatualizada ou só "na cabeça" de quem trabalha na coleta. O resultado é
material reciclável indo para o lixo comum, resíduos perigosos (pilhas, eletrônicos, lâmpadas) descartados de forma
errada e uma relação distante entre a população e o serviço público.

### 1.2 O objetivo

O **Separa Aí** é um aplicativo web, que funciona no celular e no computador sem instalar nada, para:

- **informar** a população sobre os tipos de coleta, os pontos de entrega e as rotas dos caminhões;
- **orientar** o descarte de cada objeto, com a busca "Onde descarto isso?";
- **aproximar** cidadão e prefeitura, com o reporte de problemas e o acompanhamento de cada um;
- **dar à prefeitura** uma ferramenta simples para manter pontos e rotas em dia e responder aos reportes.

### 1.3 Sobre este documento

Este relatório conta como o sistema foi construído, passando pelos principais temas da Engenharia de Software
(requisitos, processo, arquitetura, padrões de projeto, segurança e qualidade), e traz um manual do usuário com as
telas do sistema. Ele foi escrito para ser lido por quem não é da área técnica; os detalhes de implementação ficam
nos documentos do repositório (`docs/REQUISITOS.md`, `docs/API.md`, `docs/BANCO_DE_DADOS.md` e `docs/PROCESSO.md`).

## 2. Visão geral da solução

O sistema tem três tipos de usuário:

| Quem | O que pode fazer |
|---|---|
| **Visitante** (sem conta) | Ler as páginas de cada tipo de coleta; ver no mapa os pontos de entrega e as rotas dos caminhões, com filtros por tipo; achar os pontos mais perto de si; buscar "Onde descarto isso?" |
| **Cidadão** (com conta) | Tudo o que o visitante faz, mais reportar um problema (local, tipo, descrição e foto opcional) e acompanhar os próprios reportes |
| **Administrador** (equipe da prefeitura) | Ver um painel com números; cadastrar, editar, inativar e excluir pontos de coleta; desenhar rotas no mapa; resolver ou descartar reportes |

A cidade trabalha com **quatro tipos de coleta**, cada um com cor, ícone e estilo de traço próprios no mapa, para
que a diferença não dependa só da cor (pensando em quem tem daltonismo):

| Tipo | Exemplos |
|---|---|
| Comum | Restos de comida, papel higiênico, fraldas |
| Reciclável | Papel, papelão, plástico, metal |
| Vidro | Garrafas, potes, frascos |
| Eletrônico | Pilhas, baterias, celulares, cabos, lâmpadas |

O nome do projeto na disciplina é **Diamantina Limpa**; o nome do produto, escolhido na reta final, é **Separa Aí**.
O logotipo é um diamante (referência à cidade) nas quatro cores dos tipos de coleta.

<div style="page-break-after: always;"></div>

## 3. Requisitos

O levantamento inicial (Entrega 1 da disciplina) trazia mais funções do que cabia no prazo. Por isso a equipe fez
um **recorte para a versão 1**, priorizando o que entrega mais valor para a população. Ficaram para versões
futuras: apoios da comunidade aos reportes, moderação, modo offline, notificações, caminhão em tempo real e leitura
em voz alta.

### 3.1 Requisitos funcionais

Requisitos funcionais descrevem **o que** o sistema faz.

| ID | O sistema deve |
|---|---|
| RF01 | Ter login com dois perfis: cidadão (cadastro próprio) e administrador (criado pelo sistema). |
| RF02 | Mostrar a página inicial com a busca "Onde descarto isso?", os 4 tipos de coleta e o caminhão de hoje. |
| RF03 | Ter uma página por tipo de coleta: o que é, dias e horários, o que pode e não pode, como preparar. |
| RF04 | Mostrar no mapa os pontos de coleta e as rotas dos caminhões, diferenciados por cor, ícone e traço. |
| RF05 | Filtrar pontos e rotas por tipo de coleta, guardando o filtro no endereço da página. |
| RF06 | Mostrar o detalhe do ponto (endereço, tipos, horários, "Como chegar") e da rota (dias, horário, bairros). |
| RF07 | "Perto de mim": listar os 3 pontos mais próximos que aceitam os tipos marcados, com a distância. |
| RF08 | "Onde descarto isso?": buscar um item ignorando acentos e maiúsculas, também por sinônimos. |
| RF09 | Permitir ao cidadão reportar um problema (local, tipo, descrição e foto opcional) e devolver um protocolo. |
| RF10 | Permitir ao cidadão ver só os próprios reportes, com situação e linha do tempo. |
| RF11 | Mostrar ao administrador um painel com contadores e os últimos reportes abertos. |
| RF12 | Permitir ao administrador cadastrar, editar, inativar e reativar pontos de coleta. |
| RF13 | Permitir ao administrador cadastrar, editar e excluir rotas desenhando o trajeto no mapa. |
| RF14 | Permitir ao administrador filtrar os reportes, ver o detalhe e marcar como resolvido. |

### 3.2 Regras de negócio

Regras de negócio são as condições que o sistema precisa respeitar. Cada uma tem uma mensagem clara para a pessoa,
escrita em linguagem simples, no lugar de códigos de erro.

| ID | Regra | Exemplo de mensagem |
|---|---|---|
| RN01 | Um ponto aceita pelo menos um tipo de coleta, e cada tipo tem pelo menos um horário válido. | "o fim precisa ser depois do início." |
| RN03 | Uma rota tem um tipo, pelo menos um dia e um bairro, e um trajeto com pelo menos 2 pontos. | "desenhe o trajeto no mapa: toque em pelo menos 2 pontos." |
| RN04 | O reporte tem descrição de 10 a 500 caracteres e fica a até 15 km do centro de Diamantina. | "o local precisa ficar em Diamantina." |
| RN05 | A foto é opcional: JPG, PNG ou WebP de até 5 MB. O servidor a reduz e apaga os dados de localização. | "a foto tem 7,4 MB. O tamanho máximo é 5 MB." |
| RN06 | Todo reporte recebe um protocolo único no formato `DL-2026-0001`. | – |
| RN07 | Tirar um ponto de uso é **inativar** (ele fica cinza no mapa); excluir de vez só com confirmação. | – |
| RN08 | Só o administrador resolve reportes; um reporte resolvido não volta a ficar aberto. | "este reporte já foi resolvido." |
| RN09 | O autor de um reporte nunca aparece em público; cada cidadão só vê os próprios reportes. | – |
| RN10 | E-mail único e senha com pelo menos 8 caracteres, com letras e números. | "já existe uma conta com este e-mail." |
| RN11 | Login com mensagem genérica e no máximo 5 tentativas por minuto. | "muitas tentativas. Espere 1 minuto e tente de novo." |
| RN12 | No máximo 10 reportes por dia por cidadão. | "você já enviou 10 reportes hoje. Tente de novo amanhã." |
| RN13 | A sessão expira depois de 60 minutos sem uso. | "sua sessão expirou" |

### 3.3 Requisitos não funcionais

Requisitos não funcionais descrevem **como** o sistema deve se comportar: qualidade, desempenho, segurança.

| ID | Categoria | Requisito |
|---|---|---|
| RNF01 | Usabilidade | Nota no questionário SUS de pelo menos 80; tarefas principais em até 3 toques a partir do início. |
| RNF02 | Responsividade | Funcionar de 320 a 1920 px de largura, em retrato e paisagem, sem rolagem lateral. Pensado primeiro para o celular. |
| RNF03 | Acessibilidade | Seguir a WCAG 2.1 nível AA: contraste, teclado, leitor de tela, zoom de 200%, botões de pelo menos 44 px; todo mapa tem uma lista equivalente. |
| RNF04 | Segurança | Cobrir os riscos do OWASP Top 10 (detalhes na seção 8). |
| RNF05 | Desempenho | Início e mapa abrindo em até 3 segundos numa conexão 4G. |
| RNF06 | Privacidade (LGPD) | Coletar o mínimo: a localização do "Perto de mim" não sai do aparelho; fotos sem metadados. |
| RNF07 | Portabilidade | Rodar em qualquer computador só com Git e Docker; ficar publicado na internet com HTTPS. |
| RNF08 | Manutenção | Código organizado em camadas, testes das regras de negócio e documentação atualizada a cada fase. |

<div style="page-break-after: always;"></div>

## 4. Processo de desenvolvimento

### 4.1 Scrum adaptado, em fases curtas

A equipe usou uma versão enxuta do **Scrum**. O trabalho foi dividido em **fases** (o equivalente a sprints
curtas), cada uma com um objetivo, um critério de "pronto" e uma revisão no fim. Uma fase só começava quando a
anterior estava testada e registrada.

| Fase | Entrega |
|---|---|
| 0 | Ambiente, repositório e ferramentas |
| 1 | Banco, servidor e interface rodando no Docker |
| 2 | Domínio do servidor: entidades, dados e tratamento de erros |
| 3 | Segurança e contas: cadastro, login, sessão, limites |
| 4 | API da coleta: tipos, pontos, rotas, itens e painel |
| 5 | API de reportes: envio com foto segura, acompanhamento, resolução |
| 6 | Base da interface: rotas, layouts, sessão, avisos |
| 7 | Telas públicas: início, tipos de coleta, "Onde descarto isso?" |
| 8 | Mapa com pontos, rotas, filtros e "Perto de mim" |
| 9 | Conta e reportes do cidadão |
| 10 | Área do administrador |
| 11 | Revisão de segurança, acessibilidade e responsividade |
| 12 | Versão de produção, manual e documento de processo |
| 13 | Publicação na internet (Render) |
| 14 | Ajustes a partir do uso real (busca por endereço, descarte de reporte falso) |
| 15 | Mapa inteligente (distância, "Traçar rota", rotas pelas ruas) e novo nome |

As fases 14 e 15 não estavam no plano original: surgiram do uso do sistema já publicado, o que mostra uma
característica dos métodos ágeis, a de **acolher mudanças** depois de ver o produto funcionando.

Ao fechar cada fase, a equipe registrava no **diário das fases** (em `docs/PROCESSO.md`) o que foi entregue, as
decisões tomadas, os problemas encontrados e como foram resolvidos.

### 4.2 Protótipo primeiro

Antes de escrever código, a identidade visual e todas as telas foram desenhadas num **protótipo navegável**
(`docs/prototipo/index.html`). O protótipo foi aprovado e virou a "fonte da verdade" visual: o código seguiu as
telas, as cores, os textos e o tom de voz definidos ali. Isso evitou retrabalho e discussões sobre aparência no
meio do desenvolvimento.

Junto com o protótipo veio um **design system**: 39 componentes reutilizáveis (botões, campos, cartões, selos,
pinos do mapa), 40 ícones e um conjunto de cores e espaçamentos. Toda tela nova foi montada com essas peças.

### 4.3 Controle de versão (Git)

O código ficou no GitHub, organizado em três tipos de **branch** (ramo):

| Branch | Conteúdo |
|---|---|
| `main` | Só o que funciona; é dela que sai a versão publicada |
| `dev` | Tudo, inclusive plano, documentos e ferramentas da equipe |
| `fase/NN-nome` | O trabalho de uma fase; entra na `dev` por um pull request revisado |

Os commits seguem um padrão (`feat:`, `fix:`, `docs:`, `style:`...), o que deixa o histórico fácil de ler.

### 4.4 Desenvolvimento assistido por IA

O projeto foi desenvolvido com o **Claude Code**, um assistente de programação com inteligência artificial. A
equipe planejou cada fase, escreveu as instruções, revisou o código gerado, testou e decidiu. Algumas práticas que
deram certo:

- **Regras do projeto num arquivo só** (`CLAUDE.md`), lido em toda sessão: tecnologias, regras de negócio e
  convenções. Detalhes de cada área ficaram em "skills" separadas (backend, frontend, mapa, Docker, documentação),
  carregadas só quando necessárias.
- **Planejar antes de executar** nas fases de maior risco (segurança, mapa, reportes), com um modo em que o
  assistente propõe um plano e a equipe aprova antes de qualquer mudança.
- **Testes escritos junto com o código.** Eles pegaram falhas que a leitura não pegaria; por exemplo, uma
  configuração do framework que desligava a proteção CSRF sem avisar (Fase 4).
- **Conferir a tela no navegador** em várias larguras, de forma automática, o que achou problemas de layout que os
  testes não viam.

<div style="page-break-after: always;"></div>

## 5. Arquitetura

### 5.1 Visão em camadas

O sistema segue a arquitetura **cliente-servidor** e é dividido em camadas, cada uma com uma responsabilidade:

```
┌───────────────────────────────────────────────────────────┐
│  Navegador (celular ou computador)                        │
│  Interface em React: telas, mapa, busca "Onde descarto?"  │
└──────────────────────────┬────────────────────────────────┘
                           │  HTTPS · JSON
┌──────────────────────────▼────────────────────────────────┐
│  Servidor (API) em Spring Boot / Java                     │
│  Controllers → Services (regras de negócio) → Repositórios│
│  Segurança: login, sessão, permissões, limites            │
└──────────────────────────┬────────────────────────────────┘
                           │  SQL
┌──────────────────────────▼────────────────────────────────┐
│  Banco de dados PostgreSQL                                │
│  Pontos, rotas, itens, usuários, reportes                 │
└───────────────────────────────────────────────────────────┘
```

| Camada | Tecnologia | Papel |
|---|---|---|
| Interface | React 19, TypeScript, Vite, Leaflet (mapas) | Mostrar as telas e o mapa; fazer a busca no próprio aparelho |
| API | Spring Boot 4 (Java 25) | Aplicar as regras de negócio, controlar a sessão, receber fotos |
| Dados | PostgreSQL 17 | Guardar pontos, rotas, itens, usuários e reportes |
| Execução | Docker e Render | Rodar igual em qualquer computador e na internet |

Os mapas usam o **OpenStreetMap**, um mapa livre e colaborativo, sem custo nem chave de acesso.

### 5.2 O caminho de um reporte

Para ilustrar como as camadas conversam, veja o que acontece quando um cidadão envia um reporte com foto:

1. A **interface** junta os dados do formulário e a foto e envia para o servidor, com um código de proteção contra
   envios forjados (CSRF).
2. A **camada de segurança** confere esse código, lê a sessão do cidadão e verifica se ele tem permissão.
3. O **controller** confere o formato dos dados; o **service** aplica as regras (o local fica em Diamantina? O
   cidadão já enviou 10 reportes hoje?) e trata a foto (reduz o tamanho e apaga a localização).
4. O **repositório** grava o reporte no banco; a foto vai para uma pasta própria. Se a gravação no banco falhar, a
   foto é apagada.
5. A resposta volta com o protocolo, e a interface atualiza a lista "Meus reportes".

### 5.3 Um só serviço em produção

Na versão publicada, o próprio servidor Java também entrega as telas do React. Assim, tudo fica num único
endereço, o que simplifica a segurança (não é preciso liberar acesso entre domínios diferentes) e a publicação.

## 6. Banco de dados

O banco tem oito tabelas principais:

| Tabela | Guarda |
|---|---|
| `tipo_coleta` | Os 4 tipos de coleta |
| `ponto_coleta` | Pontos de entrega: nome, endereço, bairro, coordenadas, se está ativo |
| `horario_ponto` | Dias e horários de cada tipo em cada ponto |
| `rota` | Rotas dos caminhões: tipo, dias, horário, bairros |
| `rota_trajeto` | A sequência de coordenadas que forma o desenho da rota |
| `item_descarte` | Os objetos do "Onde descarto isso?", com sinônimos e dica |
| `usuario` | Cidadãos e administradores (senha só em formato cifrado) |
| `reporte` | Os problemas reportados, com protocolo, situação, autor e quem resolveu |

Algumas decisões de projeto:

- **Os tipos de um ponto são os tipos que têm horário.** Não existe uma tabela separada ligando ponto e tipo; assim,
  é impossível ter um tipo sem horário, e a regra RN01 é garantida pelo próprio modelo.
- **Listas guardadas em colunas do tipo vetor** (dias da semana, bairros, sinônimos), com verificação dos valores
  aceitos no próprio banco.
- **Mudanças no banco por migrations** (ferramenta Flyway): cada alteração é um arquivo numerado (`V1`, `V2`...),
  aplicado automaticamente e nunca editado depois. Isso garante que todos os computadores tenham o mesmo banco.

O banco já nasce com dados reais da cidade: 26 itens para a busca, pontos de coleta e rotas traçadas sobre as ruas
de Diamantina.

<div style="page-break-after: always;"></div>

## 7. Padrões de projeto

Padrões de projeto são soluções conhecidas para problemas que se repetem no desenvolvimento de software. Usá-los
deixa o código mais organizado, fácil de testar e de mudar. A tabela traz os principais padrões usados e o motivo
de cada um.

| Padrão | Onde foi usado | Por quê |
|---|---|---|
| **Arquitetura em camadas** (Controller → Service → Repository) | Todo o servidor | Cada parte tem um papel: o controller cuida da comunicação, o service das regras, o repositório do banco. Mudar uma camada não afeta as outras. |
| **DTO** (objeto de transferência de dados) | Respostas da API | Os dados do banco nunca saem direto para a internet; o servidor monta um objeto só com o que pode ser mostrado. É assim que o autor do reporte nunca aparece para outros cidadãos. |
| **Repository** | Acesso ao banco | Todas as consultas ficam num só lugar, e o resto do sistema não precisa saber SQL. |
| **Template Method** | Tratamento de erros | Reaproveita o fluxo de erros do framework e troca só as mensagens, que ficam em português. |
| **Cadeia de Responsabilidade** | Segurança | Cada requisição passa por uma sequência de filtros: proteção CSRF, leitura da sessão, renovação, permissões. Cada filtro faz uma coisa só. |
| **Strategy** | Leitura da sessão | Troca o lugar de onde o servidor lê o token de sessão (um cookie protegido) sem mexer no resto da segurança. |
| **Observer** | Gravação da foto; cache da interface | No servidor, a foto é apagada automaticamente se a gravação no banco falhar. Na interface, todas as telas que mostram os mesmos dados se atualizam juntas quando eles mudam. |
| **Injeção de Dependência** | Todo o servidor | As classes recebem o que precisam de fora, o que facilita os testes. |
| **Adapter** | Design system ↔ navegação; pinos do mapa | Faz peças que não se conhecem trabalharem juntas: os botões do design system viram links de navegação, e os pinos acessíveis viram marcadores do mapa. |
| **Proxy (guarda de rota)** | Áreas do cidadão e do administrador | Um único ponto decide quem pode entrar em cada área; as páginas não repetem a verificação. |
| **Gateway** | Busca de endereços e traçado de rotas | O navegador só conversa com o nosso servidor, que consulta os serviços do OpenStreetMap com limites e cache. O IP do usuário não vai para terceiros. |
| **Lazy Loading** (carga sob demanda) | Mapa e telas do cidadão | O mapa e os formulários só são baixados quando usados, o que deixa a página inicial mais leve. |
| **Estado na URL** | Filtros do mapa | Os filtros ficam no endereço da página: o link pode ser compartilhado e o botão "voltar" desfaz o último filtro. |

<div style="page-break-after: always;"></div>

## 8. Segurança e privacidade

A segurança foi tratada desde o início, tomando como guia o **OWASP Top 10**, a lista dos riscos mais comuns em
aplicações web. As principais medidas:

| Risco | Medida |
|---|---|
| Senhas vazadas | Senhas guardadas só com BCrypt, um algoritmo de cifragem lento de propósito, que dificulta descobrir a senha original. |
| Ataques ao login | Mensagem genérica ("E-mail ou senha incorretos."), que não revela se o e-mail existe; no máximo 5 tentativas por minuto. |
| Roubo de sessão | A sessão fica num cookie que o JavaScript da página não consegue ler (HttpOnly) e expira após 60 minutos sem uso. |
| Envio forjado (CSRF) | Toda ação que muda dados exige um código que só o próprio site conhece. |
| Acesso indevido | A área do administrador é só para administradores; um cidadão que tenta abrir o reporte de outra pessoa recebe "não encontrado", sem saber se ele existe. |
| Arquivo malicioso | A foto é conferida pelo conteúdo, não pelo nome; é regravada como JPEG, o que elimina qualquer conteúdo escondido, e recebe um nome aleatório. |
| Abuso | Limites de 10 reportes por dia e de 5 contas novas por hora pelo mesmo endereço. Reportes falsos podem ser descartados pelo administrador, com motivo. |
| Configuração insegura | Segredos (senhas, chaves) só em variáveis de ambiente, nunca no código; cabeçalhos de segurança no navegador; mensagens de erro sem detalhes internos. |

**Privacidade (LGPD).** O sistema coleta o mínimo possível. O "Perto de mim" calcula as distâncias no próprio
aparelho: a localização só sai do celular quando a pessoa pede para traçar uma rota, e não é guardada. As fotos
perdem os metadados, inclusive a posição de GPS gravada pela câmera. O autor de um reporte só é visto pela equipe
da prefeitura.

Duas **auditorias de segurança** (fases 11 e 13) acharam e corrigiram problemas reais. O mais interessante: atrás
do servidor da hospedagem, o sistema confiava num cabeçalho que o próprio atacante podia escrever, e isso permitia
burlar o limite de tentativas de login. A correção ganhou um teste automático para que o problema não volte.

## 9. Qualidade: testes, refatorações e usabilidade

### 9.1 Testes automatizados

Cada regra de negócio tem testes que rodam automaticamente. São cerca de **180 testes**, divididos entre servidor e
interface:

| O que é testado | Exemplos |
|---|---|
| API de contas e segurança | Cadastro, login, limite de tentativas, sessão vencida, proteção CSRF |
| API da coleta | Regras de pontos e rotas, cadastro, edição, inativação, permissões |
| API de reportes | Fotos JPG, PNG e WebP sem metadados; arquivo falso recusado; foto grande recusada; 11º reporte do dia recusado; reporte de outra pessoa escondido |
| Banco de dados | Estrutura, dados iniciais, ordem do trajeto das rotas |
| Interface | Busca "Onde descarto isso?", filtros do mapa, "Perto de mim" sem permissão, formulários de conta e reporte, área do administrador |

Ferramentas: JUnit 5 e MockMvc no servidor; Vitest e Testing Library na interface. Além dos testes, uma
**auditoria automática de responsividade** abriu 22 telas em 10 tamanhos de tela (de 320 a 1920 px, em paisagem e
com zoom de 200%) e conferiu que nenhuma tem rolagem lateral ou texto cortado.

### 9.2 Refatorações

Refatorar é melhorar o código sem mudar o que ele faz. Alguns exemplos do projeto:

| O que mudou | Por quê | Resultado |
|---|---|---|
| Telas do cidadão passaram a ser carregadas só quando abertas | A página inicial estava pesada | Pacote principal de 566 KB para 416 KB |
| Pinos do mapa deixaram de ser redesenhados a cada movimento | O mapa travava ao ser arrastado | Mapa fluido, sem redesenho durante o arrasto |
| Buscas repetidas nos filtros do mapa viraram funções únicas | A mesma regra estava escrita em vários lugares | Uma fonte só para cada regra |
| Tratamento de erro da foto e cálculos de data simplificados | Código difícil de ler e "números mágicos" | Mesmo comportamento, código mais claro |

Todas as refatorações foram conferidas pelos testes: se eles continuam passando, o comportamento não mudou.

### 9.3 Usabilidade e acessibilidade

A meta é uma nota de pelo menos **80 no SUS** (System Usability Scale), um questionário de 10 perguntas muito usado
para medir a facilidade de uso. O roteiro do teste com usuários está pronto em `docs/usabilidade/TESTE_SUS.md`.

Para chegar lá, o sistema foi pensado para ser simples:

- textos curtos, em linguagem do dia a dia, falando com "você";
- as tarefas principais em até 3 toques a partir do início;
- mensagens de erro que dizem o que fazer ("conte um pouco mais: pelo menos 10 letras.");
- celular primeiro: botões grandes (pelo menos 44 px) e telas que se adaptam a qualquer tamanho;
- acessível por teclado e leitor de tela, com zoom de até 200% sem perder nada;
- todo mapa tem uma lista equivalente, para quem não consegue ver ou usar o mapa.

<div style="page-break-after: always;"></div>

## 10. Manual do usuário

### 10.1 Como acessar

Abra o endereço público do site no navegador do celular ou do computador. Não é preciso instalar nada. Na versão
de demonstração gratuita, o primeiro acesso depois de um tempo parado leva cerca de 1 minuto.

### 10.2 Para todo mundo (sem conta)

#### Página inicial

A página inicial reúne o que mais se procura: a busca "Onde descarto isso?", o caminhão que passa hoje e os cartões
dos quatro tipos de coleta.

![Página inicial](manual/img/01-inicio.png)

#### Descobrir onde descartar um item

1. No início, escreva o nome do objeto no campo **Onde descarto isso?** (pode ser sem acento, como "lampada").
2. Escolha uma das sugestões ou toque em **Buscar**.
3. Leia o tipo de coleta e a dica. Toque no botão do mapa (por exemplo, **Ver os 4 pontos que aceitam**) para ver
   onde entregar.

![Onde descarto isso?](manual/img/03-onde-descartar.png)

Apareceu "Nada encontrado"? Tente uma palavra mais simples ou toque num dos **Mais buscados**.

#### Conhecer um tipo de coleta

1. No início, toque no cartão do tipo (Comum, Reciclável, Vidro ou Eletrônico).
2. Confira **Para onde vai**, **Por que separar**, **Dias e horários**, **Pode descartar**, **Não pode descartar**,
   **Como preparar** e **Cuidados e por quê**.
3. Toque em **Ver pontos no mapa** ou **Ver rota do caminhão**.

![Página de um tipo de coleta](manual/img/02-tipo-coleta.png)

#### Ver pontos e rotas no mapa

1. No menu, toque em **Mapa**.
2. Escolha **Pontos** (onde entregar) ou **Rotas** (caminho do caminhão).
3. Toque nos tipos para mostrar ou esconder cada um.
4. Toque em um pino ou em um nome da lista para ver endereço, dias e horários.
5. Em **Como chegar**, toque em **A pé** ou **De carro**: o caminho pelas ruas aparece no mapa, com tempo e distância.
6. Se o ponto tiver algum problema, toque em **Reportar problema aqui**.

Com a localização liberada, cada ponto mostra a distância até você e a lista começa pelos mais perto. A **Legenda**
explica a cor, o ícone e o traço de cada tipo.

![Mapa no celular](manual/img/04-mapa.png)

![Detalhe de um ponto](manual/img/05-mapa-ponto.png)

#### Encontrar o ponto mais perto

1. No mapa, toque em **Perto de mim**.
2. Quando o navegador perguntar, toque em **Permitir**.
3. Veja os 3 pontos mais próximos, com a distância de cada um.

Sem GPS? Digite uma rua em **Buscar endereço** e escolha o lugar: as distâncias passam a contar a partir dele.

![Perto de mim](manual/img/06-perto-de-mim.png)

<div style="page-break-after: always;"></div>

### 10.3 Para quem tem conta

#### Criar conta e entrar

1. Toque em **Entrar** no alto da tela. Sem conta, toque em **Criar conta**.
2. Escreva nome, e-mail e senha. A lista **A senha precisa ter:** marca cada regra cumprida.
3. Repita a senha e toque em **Criar conta**. Você já entra na conta.

Depois de 60 minutos sem uso, a sessão expira por segurança: entre de novo e você volta para onde estava.

![Criar conta](manual/img/07-criar-conta.png)

#### Reportar um problema

1. No menu, toque em **Reportar** (ou em **Reportar problema aqui**, num ponto do mapa).
2. Arraste o marcador até o local, toque no mapa ou use **Usar minha localização**.
3. Escolha o tipo do problema e descreva o que aconteceu (de 10 a 500 caracteres).
4. Se quiser, toque em **Escolher foto** ou **Tirar foto**.
5. Toque em **Enviar reporte** e guarde o número do protocolo.

No celular, cada passo tem uma tela, com **Continuar** e **Voltar**, sem perder o que já foi escrito. O reporte não
aparece no mapa público: só você e a equipe da prefeitura o veem.

![Reportar problema](manual/img/08-reportar.png)

#### Acompanhar os seus reportes

1. Toque no seu nome no alto da tela e em **Meus reportes**.
2. Toque num reporte para ver descrição, andamento, foto e local.
3. Quando a prefeitura resolver, o selo muda para **Resolvido** e aparece a data.

![Meus reportes](manual/img/09-meus-reportes.png)

<div style="page-break-after: always;"></div>

### 10.4 Para o administrador

Ao entrar com a conta de administrador, o menu **Painel**, **Pontos de coleta**, **Rotas** e **Reportes** aparece
à esquerda (no celular, em **Menu**).

#### Painel

Mostra quantos pontos e rotas estão no mapa e os 5 reportes abertos mais recentes. Os números levam às listas.

![Painel do administrador](manual/img/10-admin-painel.png)

#### Pontos de coleta

1. Em **Pontos de coleta**, toque em **Novo ponto** ou em **Editar**.
2. Marque o local no mapa (tocando, buscando o endereço ou usando a sua localização).
3. Preencha nome, endereço e bairro e marque os tipos de coleta.
4. Para cada tipo, escolha os dias e o horário.
5. Toque em **Cadastrar ponto** (ou **Salvar alterações**).

Para tirar um ponto do mapa por um tempo, use **Inativar**: ele fica cinza e volta com **Reativar**. Para apagar de
vez um ponto cadastrado por engano, use **Excluir** e confirme. Se faltar algo no formulário, uma caixa no alto
lista o que corrigir.

![Formulário de ponto](manual/img/11-admin-ponto.png)

#### Rotas

1. Em **Rotas**, toque em **Nova rota** ou em **Editar**.
2. Toque no mapa na ordem em que o caminhão passa (pelo menos 2 pontos). Com **Seguir as ruas** marcado, o desenho
   acompanha as ruas.
3. Dê um nome, escolha o tipo de coleta, os dias, o horário e os bairros.
4. Toque em **Cadastrar rota** (ou **Salvar alterações**).

![Editor de rota](manual/img/12-admin-rota.png)

#### Reportes

1. Em **Reportes**, filtre por situação (**Abertos**, **Resolvidos**, **Descartados**) e por tipo.
2. Toque em **Abrir** para ver descrição, foto, local e quem enviou.
3. Toque em **Marcar como resolvido**, escreva uma observação se quiser e confirme.

Reporte falso ou golpe: use **Descartar (falso ou golpe)** e escreva o motivo. A foto é apagada e a pessoa vê o
motivo.

![Detalhe do reporte](manual/img/13-admin-reporte.png)

### 10.5 Dúvidas frequentes

**"Perto de mim" não encontra a minha localização.** Libere a localização para o site no cadeado ao lado do
endereço e toque em **Tentar de novo**, ou use **Buscar endereço**.

**A foto não foi aceita.** Use uma foto JPG, PNG ou WebP de até 5 MB. A foto é opcional.

**Esqueci a minha senha.** Ainda não há recuperação pelo site. Procure o administrador da prefeitura.

**Outras pessoas veem o meu reporte?** Não. Ele não aparece no mapa público, e a foto é enviada sem a sua
localização.

<div style="page-break-after: always;"></div>

## 11. Implantação

O sistema roda dentro de **contêineres Docker**: pacotes que trazem o programa e tudo de que ele precisa. Com isso,
ninguém precisa instalar Java, Node ou PostgreSQL; basta ter **Git e Docker**:

```bash
git clone <endereço-do-repositório> diamantina-limpa
cd diamantina-limpa
cp .env.example .env        # preencher senhas e chaves
docker compose up -d --build
```

Há dois ambientes:

| Ambiente | Contêineres | Uso |
|---|---|---|
| Desenvolvimento | Banco + servidor + interface (com atualização automática ao salvar) | Programar e testar |
| Produção | Banco + aplicação (servidor e interface num só) | Rodar a versão final |

A versão pública está hospedada no **Render**, uma plataforma de nuvem que lê o código direto do GitHub (branch
`main`), monta a aplicação e a publica com HTTPS. A configuração fica num arquivo (`render.yaml`), e um tutorial
passo a passo está em `deploy/render/README.md`.

## 12. Limitações e próximos passos

| Limitação atual | Próximo passo |
|---|---|
| Sem recuperação de senha | Envio de link por e-mail com validade curta |
| Fotos guardadas no disco do servidor (somem no plano gratuito do Render) | Armazenamento em nuvem próprio para arquivos |
| Banco gratuito do Render expira em 30 dias | Plano pago ou outro provedor |
| Teste SUS com usuários ainda não aplicado | Aplicar o roteiro com moradores no endereço público |
| Funções deixadas para a versão 2 | Apoios da comunidade, notificações, modo offline, caminhão em tempo real |

## 13. Conclusão

O Separa Aí entrega, numa primeira versão funcional e publicada, o que a população de Diamantina mais precisa
saber sobre a coleta de lixo, além de um canal direto com a prefeitura. O projeto aplicou na prática os temas da
Engenharia de Software: requisitos priorizados e rastreados até as fases, um processo ágil com entregas curtas e
documentadas, arquitetura em camadas, padrões de projeto, segurança desde o início e testes automatizados.

Algumas lições ficam para os próximos projetos:

- **Recortar o escopo cedo** permitiu entregar um sistema completo e estável em vez de muitas funções pela metade.
- **Prototipar antes de programar** economizou retrabalho e deu à equipe uma referência comum.
- **Testes e auditorias acham o que a leitura não acha**, inclusive falhas de segurança reais.
- **Ver o sistema em uso gera melhorias** que nenhum planejamento previu, como a busca por endereço e o descarte de
  reportes falsos.
- **A IA acelera, mas não decide sozinha**: o planejamento, a revisão e as escolhas continuaram com a equipe.
