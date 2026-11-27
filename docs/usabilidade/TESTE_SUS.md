# Teste de usabilidade com o SUS

O **SUS** (System Usability Scale, John Brooke, 1986) são 10 afirmações respondidas de 1 a 5 logo depois de a
pessoa usar o sistema. A nota vai de 0 a 100. **Média de mercado: 68.** Meta do projeto: **80 ou mais** (nota A).

| Nota | Classificação |
|---|---|
| ≥ 80,3 | A — excelente |
| 74 a 80,2 | B — boa |
| 68 a 73,9 | C — na média |
| 51 a 67,9 | D — abaixo da média |
| < 51 | F — ruim |

## Como aplicar (piloto e teste final)

1. **Quem**: 3 a 5 pessoas que não participaram do projeto. Misture idades; se puder, inclua alguém acima
   de 60 anos e alguém que use pouco o celular. Para as tarefas do administrador, 1 ou 2 pessoas à parte.
2. **Onde**: celular de verdade, se possível (o teste final, no endereço do Render). No piloto, o computador
   com o Docker serve, em `http://localhost`, com a janela estreita (DevTools → modo dispositivo). A localização
   ("Perto de mim") só funciona em `https://` ou em `localhost`: pelo IP da rede no celular ela é bloqueada.
3. **Antes**: explique que você testa o sistema, não a pessoa. Peça para ela pensar em voz alta. Não ajude;
   se travar por 2 minutos, anote e passe para a próxima tarefa.
4. **Durante**: anote, para cada tarefa, se concluiu, o tempo e onde hesitou ou errou.
5. **Depois**: a pessoa responde o questionário sozinha. Passe as respostas para `resultados.csv`
   (sem nome: P1, P2...) e rode `node scripts/sus.mjs`.
6. **Problemas**: liste em "Resultados" com a gravidade (alta: impediu a tarefa; média: atrasou ou confundiu;
   baixa: incômodo). A Fase 12 corrige altas e médias.

## Tarefas

Leia uma de cada vez, sem dizer onde clicar.

| # | Tarefa | Sucesso |
|---|---|---|
| T1 | "Você tem pilhas velhas em casa. Descubra onde pode deixá-las." | Busca "pilha" e abre os pontos no mapa |
| T2 | "Em que dia e horário o caminhão do vidro passa no Centro?" | Encontra "sexta-feira, das 13h às 16h" |
| T3 | "Encontre o ponto de coleta de reciclável mais perto de você e veja como chegar." | Usa "Perto de mim" e abre "Como chegar" |
| T4 | "Crie uma conta e avise que há lixo acumulado numa esquina perto de você, com uma foto." | Recebe o protocolo |
| T5 | "Veja em que situação está o aviso que você mandou." | Abre "Meus reportes" e vê "Aberto" |
| T6 (admin) | "Cadastre um novo ponto de vidro e veja-o no mapa público." | Ponto aparece no mapa |
| T7 (admin) | "Marque como resolvido o reporte mais antigo que está aberto." | Status muda para "Resolvido" |

## Questionário (escala de 1 a 5)

Marque de **1 (discordo totalmente)** a **5 (concordo totalmente)**.

| # | Afirmação |
|---|---|
| 1 | Eu acho que gostaria de usar este sistema com frequência. |
| 2 | Eu achei o sistema desnecessariamente complexo. |
| 3 | Eu achei o sistema fácil de usar. |
| 4 | Eu acho que precisaria da ajuda de uma pessoa com conhecimentos técnicos para usar o sistema. |
| 5 | Eu achei que as várias funções do sistema estão bem integradas. |
| 6 | Eu achei que o sistema apresenta muita inconsistência. |
| 7 | Eu imagino que as pessoas aprenderão a usar este sistema rapidamente. |
| 8 | Eu achei o sistema atrapalhado de usar. |
| 9 | Eu me senti confiante ao usar o sistema. |
| 10 | Eu precisei aprender várias coisas novas antes de conseguir usar o sistema. |

**Cálculo** (o script faz): itens ímpares valem (resposta − 1); pares valem (5 − resposta); some e
multiplique por 2,5. A nota do sistema é a média das pessoas.

Dica: um formulário (Google Forms ou Microsoft Forms) com as 10 afirmações em escala de 1 a 5 facilita; exporte
as respostas e cole as colunas em `resultados.csv`.

## Resultados

<!-- Preencha depois do piloto (e de novo depois do teste final):
Data · local · participantes (perfil, sem nome) · nota média · nota por pessoa.
Tabela de problemas: gravidade · tarefa · o que aconteceu · correção proposta.
-->
