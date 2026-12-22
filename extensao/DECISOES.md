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

## Propostas, aguardando o responsável

| # | Proposta |
|---|---|
| P-01 | Construir na ordem E1, E2, E3, com piloto só da E1 |
| P-03 | Gerar um histórico por habilitação, um aluno por vez, sem lote |
| P-04 | Na E3, guardar os dados lidos, o SHA-256 e o código de autenticidade no lugar do PDF |
| P-05 | Levar as regras ativas dentro do pacote na E1 e na E2, com a data à vista |
| P-06 | Corrigir os defeitos do leitor em PR separado |
| P-07 | A página inicial mostra só as funções liberadas para a pessoa no portal |
| P-08 | Antecipar a conexão com o portal, só para identificar a pessoa e o setor, já no piloto |

## Falta responder ou verificar

| # | Pergunta | Quem |
|---|---|---|
| Q-02 | O Serviço precisa manter o PDF do histórico arquivado no processo de colação? | Responsável |
| Q-03 | Por quanto tempo vale o código de controle de autenticidade? | A consultar na USP |
| Q-04 | Há regra da STI sobre extensões ou automação de consulta no Júpiter? | A consultar na STI |
| Q-05 | Depois do login, o Júpiter volta sozinho para o endereço pedido? | Teste no Júpiter |
| Q-06 | Quem vai usar, em quais computadores, e se eles permitem instalar extensão | Responsável |
| Q-07 | Nomes técnicos dos campos da tela de consulta, para a E2 | Levantamento na etapa da E2 |

## Respondidas

| Pergunta | Resposta |
|---|---|
| Como o PDF chega ao quadro? | Endereço próprio, por GET, na sessão do Júpiter (22/12/2026). Ver [captura do PDF](ARQUITETURA.md#captura-do-pdf) |
| O endereço funciona sozinho? | Sim, em aba nova, com a sessão aberta (22/12/2026) |
| O que acontece sem sessão? | Aviso de sessão expirada e `webLogin.jsp?url=…` (22/12/2026). Ver [sessão](ARQUITETURA.md#4-sessão-do-júpiter) |
| Ler de novo gera outro código de autenticidade? | Sim: três aberturas, três códigos (22/12/2026) |
