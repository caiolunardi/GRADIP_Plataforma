# Guia para novos módulos e mudanças no banco

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Documento normativo pedido pela seção 12 do mandato (entregável 17). Ele vale para pessoas e para agentes de programação, e foi escrito para quem chega sem nenhum contexto de conversa anterior. Até o pacote P2 do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md) não há banco nem código: os passos que falam de migration, teste e homologação descrevem o que será feito a partir dele.

## 1. Antes de começar

Leia, nesta ordem: [PRINCIPIOS.md](PRINCIPIOS.md) (as regras que não se negociam), [ARQUITETURA.md](ARQUITETURA.md), seções 3 a 5 (camadas, dependências e o modelo de processos), e [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 4 (um módulo hipotético completo, que serve de exemplo para todos os passos abaixo).

Comandos, rodados na raiz do repositório (detalhes em [ferramentas/README.md](ferramentas/README.md)):

| Comando | Para quê |
|---|---|
| `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | convenções, dependências, documentação, cenários e planos de consulta; tem de terminar sem problema |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` | gera o dicionário e os diagramas a partir do DDL; nunca edite os dois à mão |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | confere que o dicionário e os diagramas no Git estão em dia |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs impacto <alvo>` | lista o que uma mudança em tabela, módulo, regra ou operação afeta |

Três regras valem para tudo o que segue:

- **Não invente.** Regra sem fonte vira lacuna (L-*nn*) ou decisão pendente (DP-*nn*) em [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), nunca suposição (princípio P11). Prazo de guarda sem fonte é "A VALIDAR INSTITUCIONALMENTE" (princípio P13).
- **Nada real no Git.** Nem ID do Google, nem e-mail, nome ou Nº USP de pessoa real, nem segredo. Exemplos e testes usam dados fictícios escritos à mão.
- **Uma branch e um PR por mudança**, com a análise de impacto e a saída da ferramenta ([GOVERNANCA.md](GOVERNANCA.md), seção 2). Merge e aplicação em banco só com o ok do responsável, cada um com a sua autorização.

## 2. Os doze passos de um módulo novo

Cada passo diz o que fazer, o que ele produz e quando parar.

### Passo 1. Identificar o processo administrativo

Descreva o processo com o responsável: quem pede, quem decide, qual é o resultado, quais prazos existem, que documentos circulam, quem precisa ser avisado. Se há sistema ou planilha no legado, leia a ficha correspondente do [INVENTARIO_LEGADO.md](INVENTARIO_LEGADO.md) ou acrescente uma.

Decida a forma do processo pelo critério da [ARQUITETURA.md](ARQUITETURA.md), seção 5: se uma pessoa pede algo e recebe resposta (há solicitante, envio e identificação), é um tipo de pedido sobre o supertipo `sol_solicitacoes`; se é trabalho interno da equipe, sem solicitante (como o processo de diploma, a grade e os ofícios), o módulo tem tabelas próprias.

**Produz:** o rascunho do README do domínio (seção 4 deste guia). **Pare se** ninguém com responsabilidade pelo processo o descreveu: registre a lacuna e não modele.

### Passo 2. Levantar as regras de negócio

Cada regra ganha uma linha no [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 5, com ID `XXX-Rnn` (prefixo do módulo), fonte, classe, confiança, estado, operações, tabelas e testes. Regra cuja falha causa dano difícil de desfazer ganha ficha completa (seção 4 do registro). Escolha administrativa que ninguém decidiu vira DP numa ficha nova do [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), com recomendação e consequências.

**Produz:** as regras e as decisões pendentes, antes de qualquer DDL. **Confere:** `ddl.mjs conferir` recusa ID citado e não definido.

### Passo 3. Localizar as entidades compartilhadas

Pessoa, unidade, curso, habilitação, semestre, disciplina e documento já existem e nunca são duplicados (princípio P2). Liste as chaves que o módulo vai referenciar ([contratos/README.md](contratos/README.md), seção 6.1) e as tabelas de referência que vai estender por linha ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 3). Rode `ddl.mjs impacto <tabela>` para cada tabela compartilhada que o módulo vai usar.

**Pare se** o módulo precisa de uma coluna nova numa tabela de dados do núcleo (`pes_pessoas`, `sol_solicitacoes`, `doc_documentos`, `aud_eventos`). Isso não é do módulo: é expansão do núcleo, que só acontece quando todos os tipos ou módulos precisam do campo (regra R4 da [ARQUITETURA.md](ARQUITETURA.md)), com decisão e ADR próprios.

### Passo 4. Definir as entidades e os relacionamentos

Escreva o DDL anotado do módulo num arquivo próprio (antes do pacote P2, em `docs/banco/ddl/proposta/`; depois, o DDL anotado e a migration, no mesmo commit). As convenções estão no [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2: prefixo do módulo, chave primária UUID em texto, chave estrangeira NO ACTION com índice que comece por ela, subtipo preso ao supertipo por chave composta com o tipo fixo por CHECK, instantes ISO em UTC, JSON só nos usos delimitados e todas as anotações obrigatórias (`@dominio`, `@modulo`, `@finalidade`, `@classe`, `@retencao`, `@origem`, `@consumidores`, `@alteracao`, `@exclusao` e `-- Nx | descrição` em cada coluna). A dependência só desce ou fica na mesma camada; dependência para outro domínio é declarada e sem ciclo (regras R1 e R2).

Acrescente as relações novas à tabela de cardinalidades do [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 5, com a justificativa e a regra.

**Confere:** `ddl.mjs conferir` (convenções e dependências).

### Passo 5. Avaliar o impacto nos módulos existentes

Siga o procedimento do [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 4: percorra a cadeia `MÓDULO → REGRA → OPERAÇÃO → TABELA → RELACIONAMENTO → CONSUMIDOR` com `ddl.mjs impacto` para cada tabela, regra e operação tocada, e copie para o PR a tabela da cadeia preenchida. Para um módulo novo, o resultado esperado é o do cenário C8a: nenhum objeto existente alterado, e fora do módulo só linhas em tabelas de referência.

**Pare se** aparecer alteração em objeto de outro módulo. Ela sai deste PR e vira mudança própria do módulo dono, com a sua análise. Dependência nova entre domínios ou permissão nova entre módulos é registrada no contrato dos dois lados ([contratos/README.md](contratos/README.md), seção 4, item 7).

**Confira também a direção do que o código lê e compõe** (regra R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4). O módulo novo lê e escreve, pelo repositório do dono, só módulos de que depende. Se ele precisa que um módulo de baixo saiba de algo que acontece nele, grava uma marca no módulo de baixo; se precisa reagir a um fato de um módulo de baixo, declara a reação, com o modo e o reprocessamento ([contratos/README.md](contratos/README.md), seção 6.6). Se o módulo de baixo teria de chamar o novo pelo nome, o desenho está invertido: pare e revise.

### Passo 6. Definir contratos de dados e operações

- **Operações** em `ace_operacoes`: código `MODULO.OBJETO.ACAO` nunca reaproveitado, natureza, exigência, criticidade, `le_dado_restrito` e `desde`.
- **Perfis** em `ace_perfis` (no mínimo LEITOR e ADMINISTRADOR) e as permissões em `ace_perfil_operacoes`. Permissão por registro (como o parecerista da simulação ou o escopo das secretarias na grade) é conferida pelo serviço, além do perfil.
- **Tipo de pedido**, se for o caso: linha em `sol_tipos` (prefixo de protocolo, DP-05; identificação pendente, DP-06) e os estados em `sol_estados`, com rótulo público e `requer_acao_equipe` (DP-14). As transições ficam no código do módulo (princípio P5).
- **Tarefas para o Google**, se o módulo precisar de um efeito que os tipos existentes não fazem: tipo novo em `int_tipos_tarefa`, com a forma de idempotência, junto com a versão do adaptador que o executa.
- **Reações**, se for o caso. Todo módulo que guarda referência de estado atual a uma pessoa (o titular, o docente designado, o dono de uma pasta) reage a `pes.PESSOA_INCORPORADA` no mesmo batch e reaponta essas referências (DP-26); quem pede tarefas ao Google reage a `int.TAREFA_CONCLUIDA` para gravar o efeito.
- **Contrato** em `contratos/<módulo>.md`, no formato do [contratos/README.md](contratos/README.md), seção 2, versão 0.1.0.

### Passo 7. Planejar migrations e compatibilidade

Uma migration de criação (CRIACAO) com tabelas, índices e linhas de referência, numerada pela [MIGRACOES.md](MIGRACOES.md), seção 2 (depois das migrations iniciais, o próximo número livre a partir de 0041), terminando com a linha de `sis_migracoes_registro` (`reversivel = 1` enquanto não houver dado). Ela entra com tudo desligado: módulo PLANEJADO; tipo, serviço e operações inativos. Outra migration, de dados de referência, liga o catálogo do módulo (EM_HOMOLOGACAO). Onde ele funciona é decidido pela configuração do Worker de cada ambiente, que o habilita primeiro na homologação, porque as mesmas migrations chegam a todos os ambientes ([ARQUITETURA.md](ARQUITETURA.md), seção 7). Nenhuma migration de outro módulo faz parte do PR.

### Passo 8. Definir invariantes e testes

O que nunca pode ser violado fica no DDL (CHECK, chave, índice único); o que é limite administrativo e pode mudar fica no código do módulo, com o ID da regra (princípio P6). Testes obrigatórios:

| Teste | Quando |
|---|---|
| um por regra, com o ID no nome | sempre |
| recusa sem perfil, por operação | toda operação que exige PERFIL |
| autorização perdida entre a checagem prévia e a escrita (atribuição revogada, conta bloqueada, sessão encerrada) é recusada dentro do batch, sem efeito (ACE-R09, como no cenário C12); o mesmo quando a atribuição vence ou a sessão expira entre as duas, comparadas com o instante da decisão, do relógio do banco, inclusive no instante exato (como no cenário C13) | toda ALTERACAO |
| evento de auditoria gravado | toda operação com `le_dado_restrito = 1` e toda ALTERACAO |
| versão superada vira CONFLITO | todo registro que duas pessoas podem editar (princípio P8) |
| repetição não reaplica | toda operação de envio (`chave_envio`) e toda ALTERACAO (`execucao_id`) |
| tarefa repetida não duplica o efeito | todo tipo de tarefa novo |
| migration aplicada num banco local vazio e num banco local na versão anterior com dados fictícios | toda migration |
| cenário novo da ferramenta | quando o módulo traz um padrão estrutural que ainda não tem cenário |

### Passo 9. Atualizar documentação e diagramas

Rode `ddl.mjs dicionario` (dicionário e diagramas são gerados). Escreva ou atualize o README do domínio (seção 4), o contrato, as linhas do módulo na matriz de produtores e consumidores do [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 2.2, e o que mais a tabela da [GOVERNANCA.md](GOVERNANCA.md), seção 3, pedir para "módulo novo". Se houve escolha de arquitetura, um ADR ([adr/README.md](adr/README.md)).

**Confere:** `ddl.mjs conferir` e `ddl.mjs dicionario --conferir` sem problema.

### Passo 10. Executar a homologação

Critérios do pacote P4 do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 7: testes passando, dados fictícios escritos à mão, roteiro executado pela equipe e aceito pelo responsável, ok do setor quando o comportamento muda em relação ao legado, consumo de linhas medido.

### Passo 11. Preparar a publicação controlada

Se o módulo substitui algo do legado, antes vem a migração dos dados (pacote P5 e [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md)). A publicação é a virada do pacote P6 ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 9.2): autorização própria, bookmark do Time Travel antes da migration ([MIGRACOES.md](MIGRACOES.md), seção 7), habilitação do módulo na configuração do Worker de produção e migration de dados de referência que registra o estado EM_PRODUCAO, primeira janela aberta pela tela. Desligar o módulo é o caminho inverso, sem apagar nada.

### Passo 12. Registrar versão, impactos e contexto

Versão do contrato e histórico; `sis_modulos.estado` e `versao_contrato` pela migration; estado no README do domínio; e o contexto de continuidade do repositório: `Contexto/ATUAL.md`, `Contexto/DECISOES.md` se houve decisão, e um registro da rodada em `Contexto/rodadas/`. O PR guarda a análise de impacto do passo 5.

## 3. Tarefas frequentes

Respostas curtas para as tarefas listadas na seção 12 do mandato. Cada uma termina com a ferramenta sem problema e com um PR.

| Tarefa | Como fazer | Atenção |
|---|---|---|
| **Criar um módulo** | os doze passos da seção 2 | o exemplo completo é o `apr` da [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 4 |
| **Adicionar uma tabela** | no arquivo do módulo dono: DDL anotado, índice para cada chave estrangeira, linha na tabela de cardinalidades; migration CRIACAO; `impacto <módulo>`; contrato com versão menor se outro módulo for ler; dicionário | tabela que outro módulo referencia passa a ser chave do contrato para sempre |
| **Alterar um relacionamento** | `impacto <tabela>` nas duas pontas; chave estrangeira não muda por `ALTER` no SQLite: ou coluna nova (EXPANSAO), transição e retirada da antiga, ou RECONSTRUCAO pelo procedimento da [MIGRACOES.md](MIGRACOES.md), seção 6; cardinalidade atualizada | relação nova entre domínios exige registro nos dois contratos e ADR ([GOVERNANCA.md](GOVERNANCA.md), seção 3) |
| **Evoluir uma regra** | `impacto <ID da regra>`; a linha e a ficha mudam com histórico datado; regra estrutural muda por migration, regra administrativa muda no código, e o teste com o ID muda junto | regra CI do legado só muda por decisão humana registrada (princípio P11); se faltar a decisão, é DP |
| **Criar uma migration** | [MIGRACOES.md](MIGRACOES.md): nome e número (seção 2), um módulo só, natureza (seção 4), linha em `sis_migracoes_registro` (seção 3), ensaio local (seção 9) | migration aplicada em banco compartilhado nunca é editada; CONTRACAO, RECONSTRUCAO e TRANSFORMACAO_DADOS exigem bookmark e exportação antes (seção 7) |
| **Alterar um contrato de API** | [contratos/README.md](contratos/README.md), seções 3 a 5: classificar a mudança, avisar os consumidores (páginas, adaptador, outros módulos), campo obrigatório novo em duas etapas | páginas e adaptador são publicados separadamente do Worker |
| **Investigar um erro de integridade** | partir do `execucao_id` em `aud_eventos` e das alterações em `aud_alteracoes`; procurar marca sobrando em `sis_execucoes_em_curso` e divergência aberta em `int_divergencias`; rodar `PRAGMA foreign_key_check` e `PRAGMA integrity_check` por consulta só de leitura; comparar o esquema do banco com o das migrations ([GOVERNANCA.md](GOVERNANCA.md), seção 5) | corrigir por operação auditada ou pela manutenção registrada ([GOVERNANCA.md](GOVERNANCA.md), seção 6), nunca por SQL avulso; Time Travel só para desastre, porque volta todos os módulos (RI-09); nenhum dado pessoal no relato do incidente |
| **Refatorar uma entidade compartilhada** | `impacto <tabela>` lista todos os consumidores; expandir, migrar cada consumidor, contrair; contrato com versão maior só no fim; ADR obrigatório | o nome da tabela fica gravado nas referências polimórficas e não é reaproveitado ([MIGRACOES.md](MIGRACOES.md), seção 5) |
| **Migrar dados** | [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md): fonte cadastrada, diagnóstico, arquivos sintéticos, ensaio duas vezes, relatório, aceite, execução | ler planilha real exige autorização própria; nada da migração vai ao Git |
| **Atualizar a documentação** | texto se edita à mão; dicionário e diagramas só pela ferramenta; IDs e links são conferidos por `ddl.mjs conferir` | documento descreve o que existe e o que é proposto, com o estado no topo; não repita o que outro documento já diz: aponte para ele |

## 4. Modelo do README do domínio

Cada pasta de [dominios/](dominios/pessoas/README.md) tem um README que documenta a lógica do processo, que uma tabela SQL sozinha não documenta (seção 6.3 do mandato). Ele aponta para as regras, o DDL e o contrato, sem copiá-los. Seções, nesta ordem, omitindo as que não se aplicam:

1. **Estado**: implementado, proposto ou em homologação, e a data; o que vem do legado e o que é novo.
2. **Módulos e tabelas**: os módulos do domínio, o arquivo do DDL e a futura migration.
3. **Fluxo**: o processo de ponta a ponta, de quem pede a quem decide.
4. **Estados e transições**: diagrama e tabela; quem faz cada transição e por qual operação.
5. **Operações**: leitura e escrita, com os perfis.
6. **Transações, idempotência e concorrência**: o que cada operação grava no mesmo batch, a chave de repetição e onde há versão.
7. **Integrações e falhas**: tarefas para o Google, o que acontece quando falham e como se reprocessa.
8. **Auditoria**: o que é registrado e o que nunca é copiado.
9. **Dependências**: de quais módulos depende, quem depende dele, permissões entre módulos.
10. **Compatibilidade com o legado**: o que muda para o aluno e para a equipe, e o que fica igual.
11. **Decisões pendentes e lacunas**: os números, sem repetir as fichas.
12. **Evoluções previstas**: o que já se sabe que virá, sem antecipar o desenho.
