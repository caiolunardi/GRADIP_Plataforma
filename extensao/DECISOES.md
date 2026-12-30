# Decisões do GRADIP Bridge

## Decididas pelo responsável em 22/12/2026

| # | Decisão |
|---|---|
| EXT-01 | A extensão começa pelo histórico escolar. Cadastro e dados pessoais ficam para depois |
| EXT-02 | Três entradas que coexistem: histórico aberto, busca pelo número USP com uma ou mais habilitações e pedido feito a partir da ficha no portal |
| EXT-03 | Sem sessão no Júpiter, a pessoa é levada a `webLogin.jsp` e entra manualmente, até existir a credencial da Senha Única |
| EXT-04 | A documentação da extensão tem seção própria neste repositório |
| EXT-05 | Primeiro fechar a arquitetura, depois fazer um piloto |
| EXT-06 | No Júpiter, a extensão pode acionar o que só lê (pesquisar, escolher, gerar). Nunca aciona o que cria, altera ou exclui dados |
| EXT-07 | Por ora, só leitura. A EXT-06 pode mudar por decisão institucional, com mais segurança, logs e auditoria para rastreamento |
| EXT-08 | A extensão abre numa página inicial com a escolha da função. A primeira é "Conferir requisitos de formação", que vai além dos créditos |
| EXT-09 | O nome é GRADIP Bridge, ou algo do tipo. "GRADIP no Júpiter" foi descartado |
| EXT-10 | Abaixo do nome aparece o setor e a unidade da pessoa, conforme o cadastro dela no portal. Nunca texto fixo |
| EXT-11 | O login no portal, com o e-mail USP, vem primeiro e é obrigatório. Com o portal já logado, a extensão entra sozinha na mesma conta |
| EXT-12 | O login no Júpiter só é pedido quando a função escolhida precisar dele |
| EXT-13 | A extensão é a ponte até existirem credenciais para o Replicado e a Senha Única |
| EXT-14 | O piloto cobre Psicólogo, Bacharelado e Licenciatura. O curso e a habilitação lidos no PDF escolhem a regra cadastrada no portal |
| EXT-15 | Serve a qualquer aluno, em qualquer semestre. O principal é dizer quanto falta para se formar naquela habilitação |
| EXT-16 | A tela separa o que já foi obtido do que está em curso e avisa quando o aluno, no último ou no penúltimo semestre, é possível concluinte |
| EXT-17 | Cada número abre as disciplinas que o formam |
| EXT-18 | O leitor de PDF é corrigido antes do piloto |
| EXT-19 | A equipe do Serviço de Graduação faz o piloto, comparando com alunos já conferidos à mão. A Chrome Web Store fica para depois |
| EXT-20 | Quando algum requisito não estiver cumprido, aparece o aviso de que o sistema pode errar e de que a conferência manual é recomendada |

## Decididas pelo responsável em 23/12/2026

| # | Decisão |
|---|---|
| EXT-21 | A extensão funciona também na janela privada (22/12/2026) |
| EXT-22 | Na extensão, digita-se o número USP e aperta-se TAB; ela busca as habilitações abertas, a pessoa marca uma ou mais, e ela puxa e analisa os históricos |
| EXT-23 | No lugar do painel lateral, uma janela flutuante, meio transparente, que não cobre a tela toda e é fácil de fechar |
| EXT-24 | O logo é o psi que vira ponte |
| EXT-25 | Um cérebro holográfico mostra quanto do curso foi cumprido e o que falta. Ele se move devagar, e cada região brilha ao passar o mouse |
| EXT-26 | O cérebro também aparece na ficha do aluno, no portal, menor e discreto, para não roubar a cena. No tema claro, tem cores próprias para fundo branco |
| EXT-27 | Para depois: o cérebro na calculadora de créditos do aluno e, com o aluno logado no Júpiter, a contagem das habilitações que ele escolher |
| EXT-28 | A janela da extensão acompanha o tema do portal, e não o do computador |
| EXT-29 | No tema claro, o cérebro é uma aquarela com traço de sumi-e, sem preto e em fundo branco. Forma um pouco abstrata, tinta mais forte conforme o avanço e respingo ao passar o mouse, no lugar do brilho. O tema escuro não muda |
| EXT-30 | O sistema detecta sozinho se a máquina dá conta da animação. Em computador lento, a aquarela grande fica parada. Quem decide é o tempo medido, não o nome da placa: a mediana de nove quadros, depois do aquecimento. Um engasgo não para o desenho em computador bom. Para depois: a pessoa escolher, nas configurações do portal, a versão completa mesmo em computador lento |

A primeira parte da E3, ver o progresso na ficha do aluno, está na 0.4.0. Gravar a análise no processo do aluno continua para uma rodada própria (P-04).

## Adotadas no piloto 0.1.0, a confirmar no uso

P-01, P-05, P-08, P-10 e P-11 da tabela abaixo.

## Propostas, aguardando o responsável

| # | Proposta |
|---|---|
| P-01 | Construir na ordem login, E1, E2, E3, com piloto do login e da E1 |
| P-03 | Gerar um histórico por habilitação, um aluno por vez, sem lote |
| P-04 | Na E3, guardar os dados lidos, o SHA-256 e o código de autenticidade no lugar do PDF |
| P-05 | Buscar as regras ativas no portal, em vez de levá-las na extensão |
| P-07 | A página inicial mostra só as funções liberadas para a pessoa no portal |
| P-08 | Usar a própria sessão do portal, com uma lista curta de operações aceitas para a extensão |
| P-10 | Possível concluinte: está no penúltimo semestre mínimo da habilitação ou depois dele, ou o que está em curso cobre tudo o que falta |
| P-11 | Mostrar o aviso da EXT-20 também quando tudo estiver cumprido |
| P-09 | Avisar quando o número USP logado no Júpiter for diferente do da conta do portal |

## Falta responder ou verificar

| # | Pergunta | Quem |
|---|---|---|
| Q-02 | O Serviço precisa manter o PDF do histórico arquivado no processo de colação? | Responsável |
| Q-03 | Por quanto tempo vale o código de controle de autenticidade? | A consultar na USP |
| Q-04 | Há regra da STI sobre extensões ou automação de consulta no Júpiter? | A consultar na STI |
| Q-05 | Depois do login, o Júpiter volta sozinho para o endereço pedido? | Teste no Júpiter |
| Q-08 | Como o PDF mostra as disciplinas em curso? O exemplo recebido não tem nenhuma | Histórico emitido durante o semestre |
| Q-09 | O PDF da Licenciatura tem o mesmo formato dos outros? | Histórico de Licenciatura |
| Q-10 | O que fazer com alunos do currículo 47011, sem regra carregada no portal? | Responsável |

## Respondidas

| Pergunta | Resposta |
|---|---|
| Campos da consulta para a E2 | Levantados com o responsável em 23/12/2026. Ver [como a E2 foi feita](ARQUITETURA.md#como-a-e2-foi-feita-020) |
| Como o PDF chega ao quadro? | Endereço próprio, por GET, na sessão do Júpiter (22/12/2026). Ver [captura do PDF](ARQUITETURA.md#captura-do-pdf) |
| O endereço funciona sozinho? | Sim, em aba nova, com a sessão aberta (22/12/2026) |
| O que acontece sem sessão? | Aviso de sessão expirada e `webLogin.jsp?url=…` (22/12/2026). Ver [sessão](ARQUITETURA.md#4-sessões-primeiro-o-portal-depois-o-júpiter) |
| Quem vai usar, e os computadores permitem instalar? | A equipe do Serviço de Graduação. Sim, permitem (22/12/2026) |
| Ler de novo gera outro código de autenticidade? | Sim: três aberturas, três códigos (22/12/2026) |
