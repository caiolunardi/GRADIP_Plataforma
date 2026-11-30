# Parecer da rodada 1 da arquitetura de dados

> **Estado: PROPOSTO (rodada 1, de 12 a 15/11/2026).** Relatório final pedido pela seção 17 do mandato de arquitetura de dados de 12/11/2026 (entregável 20). É o parecer de quem escreveu a proposta, não a auditoria independente: essa é o pacote P0 do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), e parecer de IA não é aprovação humana. Nada foi implementado: não existe banco D1, migration, Worker com acesso a dados, API, login nem dado real migrado. O DDL nunca foi aplicado em banco nenhum.

> **Atualização de 15/11/2026, depois da auditoria independente do P0.** Este parecer descreve a versão `0bfa1b9`, que foi auditada no PR #15. A auditoria não aprovou o P0 nesta rodada e apontou o achado bloqueante B-01: a concessão de acesso não entrava no predicado da escrita. O mandato 01 da P0 corrigiu o B-01 no mesmo PR: a autorização passou a valer dentro da transação que grava (ACE-R09; [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3; cenário C12). A reauditoria apontou um resíduo: a vigência da atribuição e a expiração da sessão eram comparadas com a hora capturada pelo Worker antes do batch. O mandato 02 da P0 passou a compará-las com o instante da decisão, lido do relógio do banco dentro da escrita (cenário C13). Os números, a saída da ferramenta e o veredito abaixo continuam sendo os da versão auditada; depois das duas correções, são 162 regras, 902 colunas (a marca ganhou `admitida`) e os cenários C1 a C13. Os registros estão em `Contexto/rodadas/2026-11-15-027-banco-p0-b01-corrigido.md` e `Contexto/rodadas/2026-11-15-028-banco-p0-vigencia-relogio.md`.

**Veredito: APTA COM RESSALVAS.** A arquitetura está pronta para a auditoria independente, mas **não está pronta para implementação**. Os motivos estão na seção H.

## Resumo

- **Modelo recomendado:** monólito modular com um Worker como único escritor e um banco D1 por ambiente, compartilhado por 18 módulos em três camadas (núcleo, transversal e domínio). A dependência só desce ou fica na mesma camada, e entre domínios é declarada e sem ciclo (regras R1 e R2). O Apps Script vira adaptador do Google, que busca tarefas numa fila do banco e não decide nada de negócio.
- **Tamanho da proposta:** 103 tabelas, 196 índices, 2 visões, 8 gatilhos e 205 chaves estrangeiras; 126 operações no catálogo de autorização e auditoria, 30 perfis e 161 regras de negócio com ID, fonte e confiança.
- **O que está provado, e onde:** num SQLite temporário em memória, com dados fictícios, a ferramenta de conferência compila o DDL, confere convenções, direção das dependências, citações e links da documentação, os cenários C1 a C11 e os planos das 13 consultas frequentes. O resultado de 15/11/2026 está na seção E.
- **O que não está provado:** tudo o que só o D1 responde (atomicidade do batch, migration que falha no meio, recursos de SQLite que a documentação do D1 não declara), o limite de 10 ms de CPU do Worker no plano Free e as linhas lidas por dia. São os portões e as medições do pacote P1.
- **Banco:** o responsável escolheu em 12/11/2026, às 21h48, manter o SQLite no D1 depois de comparar com um PostgreSQL gerenciado em São Paulo. O repositório registrou a escolha na decisão D-016 (D1 Free como referência de arquitetura, não como homologação). Free ou Paid é a DP-16, a decidir pelas medições.
- **Decisões:** 29 decisões pendentes, todas com recomendação e consequências (seção F). A DP-01 foi fechada no essencial pela decisão D-015 do repositório. Nenhuma das outras impede a auditoria; elas bloqueiam pacotes posteriores, e quatro são institucionais e indispensáveis antes da produção.

## A. Diagnóstico geral

**Fontes analisadas.** O repositório dos sistemas existentes (`Sistemas_IPUSP_GoogleScript`, main `a08959c` de 11/11/2026), lido sem nenhuma alteração: os onze sistemas de `sistemas/` (abertura de habilitações, busca de alunos, emissão de diplomas, estrutura curricular, exclusão de disciplinas, grade horária visual, painel dos servidores, painel de solicitações, pedido de colação, trancamento parcial e trancamento total), a pasta `shared/`, a documentação de `docs/` e os PRs fora do main. O repositório da plataforma (`GRADIP_Plataforma`), da base desta branch até a main de 13/11/2026, incluída na branch antes do fechamento. Nenhuma planilha real foi aberta, nenhum dado real foi lido e nenhum ID real foi copiado: as estruturas vêm do código e da documentação. As fontes das regras são F01 a F17 ([REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 2) e as fichas de cada fonte estão no [INVENTARIO_LEGADO.md](INVENTARIO_LEGADO.md).

**O que foi encontrado.** Os sistemas conversam pelas planilhas, várias vezes por posição de coluna e por texto, sem transação entre abas nem entre projetos, e a mesma pessoa aparece em três cadastros e em cópias dentro dos pedidos. A auditoria é recusada antes de gravar, mas a gravação final pode falhar depois; há gravação fracionada sem desfazer; e dois sistemas leem dados sem autorização no servidor (a lista completa está no [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), seção 5). Ao mesmo tempo, o legado desenvolveu defesas maduras: Registro ID e Versão, um escritor por recurso, prévia assinada, conferência depois de gravar e falha fechada. A proposta aproveita essas defesas como regras e padrões, sem copiar as limitações que as tornaram necessárias (MIG-R02).

**Regras levantadas.** 161 regras em 17 domínios. Pela classe: 103 descrevem comportamento implementado no legado sem fonte normativa conhecida, 37 são decisões registradas do responsável, 17 são invariantes propostos nesta rodada, 3 dependem de decisão humana e 1 tem fonte normativa. Pela confiança: 129 confirmadas no código ou em decisão registrada, 14 só documentadas, 17 propostas e 1 desconhecida. Uma regra que descreve o que o legado faz não vira regra institucional sem decisão humana registrada (princípio P11).

**Lacunas.** 24 (L-01 a L-24), cada uma com o efeito no modelo e o pacote que bloqueia. As que podem mudar tabelas de um módulo estão listadas na seção H, ressalva 3. Nenhuma muda o núcleo.

**Prévias visuais da plataforma.** Durante a rodada a main ganhou prévias com dados fictícios ou com uma foto não oficial da grade de 2027/1, sem backend: a consulta web da grade, o protótipo do fluxo departamental da grade e a Central de Auditoria. Nenhuma é funcional. A comparação com a proposta deu três ajustes, sem mudar tabela: a DP-13 (grades anteriores) passou a ter duas etapas, para a página da plataforma manter a consulta às grades anteriores e o PDF; a DP-29 registra a escolha entre mostrar o preenchimento na hora ou só a versão publicada; e o fluxo departamental ficou registrado como extensão possível de `gh` ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 8). O contrato futuro que a prévia da Central de Auditoria lista (auditoria no mesmo batch da alteração, recusa da escrita sem auditoria, classes de dado, retenção a validar) é o mesmo da proposta (AUD-R01, AUD-R04, AUD-R07).

**O que não foi lido.** A segunda arquitetura independente, em outra branch do repositório, não foi lida, para que as duas propostas continuem independentes até a auditoria comparativa (`Contexto/MANDATOS_BANCO_CLAUDE_GROK.md`).

## B. Proposta arquitetural

**Modelo.** Um Worker é o único escritor do D1, e toda alteração passa por uma operação registrada em `ace_operacoes`, com autorização no servidor, auditoria no mesmo batch e idempotência. Há um banco por ambiente, compartilhado pelos módulos: o D1 não tem transação entre bancos, e as relações entre pessoa, pedido, disciplina e processo de diploma precisam de chave estrangeira. A separação dos módulos é lógica: prefixo, dono declarado, contrato e conferência automática ([ARQUITETURA.md](ARQUITETURA.md), seção 2). As decisões estão em dez ADRs, todos PROPOSTOS:

| ADR | Decisão |
|---|---|
| [B001](adr/ADR-B001-monolito-modular-escritor-unico.md) | monólito modular, Worker como único escritor, um banco por ambiente |
| [B002](adr/ADR-B002-modelo-hibrido-de-solicitacoes.md) | supertipo comum (`sol`) para pedidos de pessoas, tabelas próprias para processos internos, sem motor de workflow |
| [B003](adr/ADR-B003-chaves-e-referencias.md) | UUID em texto como chave; IDs estáveis na migração; referência polimórfica só em seis colunas de infraestrutura |
| [B004](adr/ADR-B004-unidade-de-trabalho-em-um-batch.md) | toda alteração num único batch, com marca de execução e pré-condição em SQL |
| [B005](adr/ADR-B005-auditoria-so-acrescimo-e-selo.md) | auditoria no mesmo batch, só de acréscimo, separada da linha do tempo, com selo e âncora (DP-09) |
| [B006](adr/ADR-B006-google-por-adaptador-e-fila.md) | o Google só pelo adaptador Apps Script, que busca tarefas numa fila |
| [B007](adr/ADR-B007-ddl-anotado-como-fonte.md) | o DDL anotado é a fonte; dicionário e diagramas são gerados e conferidos |
| [B008](adr/ADR-B008-governanca-por-pr-para-o-banco.md) | mudança do banco por PR com revisão independente; o essencial já é a D-015 do repositório |
| [B009](adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md) | catálogo igual nas migrations de todos os ambientes; cada módulo ligado pela configuração do Worker do ambiente |
| [B010](adr/ADR-B010-direcao-das-dependencias-em-execucao.md) | leitura e composição na direção das dependências; marca no módulo de baixo e reação declarada para o sentido contrário |

**Por que este modelo.** Ele dá integridade transacional entre domínios (o mesmo batch compõe instruções de vários módulos) sem distribuir o sistema, e mantém a extensão barata: um módulo novo acrescenta tabelas e linhas de referência, sem mudar o que existe (seção D). As alternativas rejeitadas, com o motivo: um banco por domínio (as chaves entre módulos virariam texto, que é o problema do legado); tabela genérica de atributos ou JSON de negócio (o mandato pede evitar, e a consulta, a validação e a chave estrangeira se perdem: [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 2); e motor de workflow configurável por tabela (princípio P5).

**D1 ou PostgreSQL.** Em 12/11/2026 o responsável perguntou se o banco deveria ser PostgreSQL no Supabase ou SQLite no D1. A comparação usa os limites das páginas oficiais conferidas em 12/11/2026, antes da escolha: para o D1 e o Worker, as listadas no [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 10; para o Supabase, [Pricing](https://supabase.com/pricing), [Regions](https://supabase.com/docs/guides/platform/regions), [Backups](https://supabase.com/docs/guides/platform/backups), [Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) e [Edge Functions limits](https://supabase.com/docs/guides/functions/limits).

| Critério | D1 com Worker, Free | D1 com Worker, Paid | Supabase, Free | Supabase, Pro |
|---|---|---|---|---|
| Transação interativa | não: só o batch atômico, a confirmar no portão G-D1-01 | igual | sim | sim |
| Local dos dados | jurisdição `eu`, `fedramp` ou `us`, escolhida na criação; sem América do Sul (DP-17) | igual | região São Paulo, escolhida na criação | igual |
| Espaço | 500 MB | 10 GB | 500 MB | 8 GB |
| Cota diária de linhas | 5 milhões lidas e 100 mil escritas | cobradas por uso | não conferida nesta rodada | não conferida nesta rodada |
| Recuperação | Time Travel de 7 dias | Time Travel de 30 dias | sem cópia automática | cópia diária guardada por 7 dias; recuperação a qualquer instante é adicional pago |
| Uso parado | não pausa | não pausa | o projeto pausa depois de uma semana sem uso | não pausa |
| CPU por requisição | 10 ms no Worker (RI-17) | 30 s por padrão, até 5 min | 2 s nas Edge Functions | 2 s nas Edge Functions |
| Custo de entrada | zero | a partir de US$ 5 por mês | zero | a partir de US$ 25 por mês |

No cartão de decisão de 12/11, a recomendação do autor foi o PostgreSQL no Supabase Pro, pelos dados no Brasil e pela transação interativa. Restrita aos planos gratuitos, a recomendação passou a ser o D1, porque o Supabase Free não guarda cópia automática e pausa depois de uma semana sem uso, o que pesa mais num sistema de registro do que a cota de linhas lidas do D1. O responsável escolheu o D1 às 21h48 e a rodada terminou nele. O modelo de domínio (tabelas, chaves, CHECK, regras, contratos) é relacional e passaria para o PostgreSQL. O que mudaria é a camada abaixo: a unidade de trabalho poderia usar transação interativa (o [ADR-B004](adr/ADR-B004-unidade-de-trabalho-em-um-batch.md) ficaria mais simples), o número de protocolo não precisaria contornar a falta de `RETURNING` (cenário C3), os portões G-D1-01 a G-D1-03 dariam lugar a outros (a conexão do Worker ao PostgreSQL) e a ferramenta precisaria conferir o DDL também no PostgreSQL. Esses limites mudam com o tempo e são conferidos de novo no pacote P1.

## C. Núcleo compartilhado

**Desde o início (pacote P2, migrations 0001 a 0008).** O critério: entra no núcleo o que tem a mesma identidade para todos os módulos e cujo ciclo de vida não é governado por um processo de domínio ([ARQUITETURA.md](ARQUITETURA.md), seção 3.1).

| Camada | Módulo | O que guarda |
|---|---|---|
| Núcleo | `ins` | unidades, cursos, habilitações, semestres, serviços e janelas de abertura |
| Núcleo | `pes` | a pessoa uma vez só, os e-mails (um endereço, uma pessoa) e os vínculos de aluno, docente e servidor, com período |
| Núcleo | `ace` | identidades Google (pelo sujeito do token), sessões, catálogo de operações, perfis e atribuições |
| Transversal | `sis` | registro de módulos e de migrations |
| Transversal | `aud` | eventos e alterações, só de acréscimo, selo encadeado e navegação |
| Transversal | `int` | fila de tarefas do adaptador Google, tentativas, mensagens e divergências |
| Transversal | `doc` | documentos e as suas referências no Drive (o arquivo fica no Drive) |
| Transversal | `sol` | o supertipo dos pedidos de pessoas: protocolo, chave de envio, identificação, estado, linha do tempo, textos restritos, notas, notificações |
| Transversal | `mig` | lotes, linhagem e divergências da migração (entra no pacote P5) |

Pessoa, vínculo e conta são separados: um servidor pode ser aluno, e uma conta de setor não é pessoa (DP-02). Não existe tabela de usuários, porque usuário é a pessoa com uma conta e uma atribuição.

**Específico dos módulos (pacote P4, um por vez).** `exc`, `trp` e `trt` (matrículas e trancamentos), `hab` (abertura de habilitações), `col` (pedido de colação), `dip` (processo de diploma), `ec` e `rc` (estrutura e regras curriculares) e `gh` (grade horária). As disciplinas ficam no domínio `ec`, não no núcleo: são cadastro compartilhado, mas o ciclo de vida é governado pela importação do Júpiter e pelas decisões da Estrutura Curricular. Os outros módulos guardam `disciplina_id` pelo contrato de `ec` (princípio P2). Uma entidade de domínio sobe para o núcleo quando dois módulos passam a precisar dela com o mesmo significado (regra R4).

## D. Extensibilidade

**Como um serviço novo entra.** Pelos doze passos do [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md): tabelas com o prefixo do módulo, chaves para o núcleo e para o supertipo de pedidos, estados e perfis como linhas de referência, operações no catálogo, regras com ID, contrato e README de domínio, e uma migration de criação com tudo desligado, ligada depois por ambiente ([ADR-B009](adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md)). Formulários novos são tipos de pedido (`sol_tipos`) com campos próprios no subtipo; integrações novas são tipos de tarefa do adaptador (`int_tipos_tarefa`); relacionamentos novos são chaves estrangeiras declaradas no contrato e conferidas pela ferramenta (regras R1 e R2).

**Teste obrigatório do mandato.** O serviço hipotético de aproveitamento de estudos (`apr`) foi carregado sobre a proposta, com dados fictícios ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seções 4 e 5): seis tabelas e doze índices novos, todos `apr_`, e nenhum objeto existente alterado (cenário C8a); fora do módulo, só linhas de referência (C8b); as mesmas convenções da proposta (C8e). Ele tem tabelas, estados, relações com Pessoas e regras próprias. As migrations, os contratos e a documentação que seriam necessários estão nos itens 6 e 7 da seção 4 daquele documento. Duas evoluções do que já existe completam o teste: o nome social entra por expansão, mudando só `pes_pessoas` (C8c), e a contração de uma tabela referenciada preserva as referências pelo procedimento da [MIGRACOES.md](MIGRACOES.md), seção 6 (C8d), enquanto a receita comum falha (C9).

**O que o teste corrigiu.** A primeira versão da proposta não passava sem mudar o núcleo. Quatro domínios fechados por CHECK viraram tabelas de referência; a guarda da unidade de trabalho passou a usar a marca de execução; toda chave estrangeira passou a ter índice; o serviço deixou de ser gravado por migration; e a incorporação de pessoa deixou de obrigar o núcleo a conhecer cada módulo, o que levou à regra R5 e ao [ADR-B010](adr/ADR-B010-direcao-das-dependencias-em-execucao.md) ([EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 6).

**Candidatos reais para o próximo teste.** O registro de ofícios (processo interno, sem solicitante), os serviços que hoje só têm card no Painel do aluno (L-01), o fluxo colaborativo departamental da grade e a grade publicada (DP-29). Os dois últimos entrariam como tabelas novas de `gh`, sem mudar as atuais, e dependem de saber quem confere e quem ratifica a grade.

**Limite.** O teste é de esquema, no SQLite local. A afirmação de que as regras cabem no código do módulo é de desenho e será posta à prova no primeiro módulo real (pacote P4).

## E. Integridade e governança

**O que o banco garante sozinho.** Toda relação é chave estrangeira com ação NO ACTION e índice que começa por ela, salvo uma exceção declarada no DDL (205 chaves); as invariantes "no máximo um vigente" são 20 índices únicos parciais ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.6); formatos e domínios técnicos são CHECK; a auditoria é protegida por gatilhos contra alteração e exclusão (AUD-R02); a unicidade entre tabelas é feita por inserção guardada ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 4). Cada alteração é um batch só, com a marca de execução, a pré-condição de versão em SQL e o evento de auditoria (AUD-R01): ou tudo vale, ou nada vale (no D1, a confirmar no portão G-D1-01). Repetir a mesma execução devolve o que foi registrado, e o mesmo envio de pedido dá o mesmo pedido (SOL-R03).

**Como esquema, regras, documentação e testes ficam juntos.** O DDL anotado é a fonte, e o dicionário e os diagramas são gerados dele ([ADR-B007](adr/ADR-B007-ddl-anotado-como-fonte.md)). A ferramenta recusa tabela sem as nove anotações, coluna sem classe e descrição, chave sem índice, dependência na direção errada, regra, decisão, lacuna ou operação citada que não existe, link quebrado e dicionário desatualizado ([ferramentas/README.md](ferramentas/README.md), seção 3). A análise de impacto (`ddl.mjs impacto`) diz, para uma tabela, regra, operação ou módulo, quem quebra se ela mudar ([MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 4). A mudança entra por branch e PR, com auditoria e aceite humano antes de integrar (decisão D-015 do repositório), e o contrato de cada módulo tem versão ([contratos/README.md](contratos/README.md), seção 3).

**Resultado da conferência em 15/11/2026** (Node.js 22.23.4, SQLite 3.53.4 em memória, da raiz do repositório):

```text
$ node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
SQLite 3.53.4 em memória; 18 arquivos da proposta carregados.
foreign_key_check: sem violações; integrity_check: ok
Tabelas: 103; índices criados: 196; visões: 2; gatilhos: 8.
Convenções: todas atendidas
Dependências entre módulos: só para a mesma camada ou para baixo, sem ciclo
Documentação: regras, decisões, lacunas, links e documentação dos módulos conferem
Cenários com dados fictícios: 30 verificações ok (C1 a C11)
Planos de consulta (EXPLAIN QUERY PLAN): as 13 consultas usam índice
RESULTADO: tudo conferido.                                      (código de saída 0)

$ node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
Dicionário e 8 diagramas de acordo com o DDL.                   (código de saída 0)
```

As linhas dos cenários e dos planos estão resumidas; a saída completa lista cada verificação.

**O que ainda não fica junto sozinho.** O esquema real contra o DDL e a leitura de outro módulo feita pelo código só podem ser conferidos quando houver migrations e código (pacote P2; RI-11). A ferramenta acha número citado que não existe, não texto que contradiz outro texto: isso é da revisão.

## F. Decisões pendentes

As 29 decisões, numeradas como no registro ([RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), seção 2), agrupadas pelo pacote que cada uma bloqueia. A ficha de cada uma tem o contexto e as consequências completas. Onde o DDL já segue a recomendação, mudar de ideia custa o que a coluna "Se não for seguida" diz.

**Antes do pacote P1**

| Nº | Decisão | Recomendação | Se não for seguida | Quem decide |
|---|---|---|---|---|
| DP-01 | Como mudanças do banco entram no repositório | PR com revisão independente; o essencial já foi decidido pela D-015 (13/11/2026) | falta só aceitar ou ajustar os detalhes da [GOVERNANCA.md](GOVERNANCA.md), seção 2 | responsável |

**Antes do pacote P2 (núcleo)**

| Nº | Decisão | Recomendação | Se não for seguida | Quem decide |
|---|---|---|---|---|
| DP-07 | Forma canônica do código de habilitação | os 4 dígitos do Júpiter | a coluna aceita as duas formas e toda comparação precisa normalizar | responsável |
| DP-22 | Um vínculo ativo por pessoa e tipo | manter a unicidade | as consultas do vínculo vigente precisam de critério de desempate | responsável |
| DP-23 | E-mail repetido entre pessoas e troca de e-mail | um endereço, uma pessoa; repetição vira divergência da migração | os endereços repetidos não vinculam a conta Google sozinhos | responsável |
| DP-26 | Referências a uma pessoa incorporada | cada módulo reaponta as suas referências de estado atual no mesmo batch, por reação declarada | toda leitura segue o registro incorporado, e as unicidades por pessoa deixam de valer para a pessoa real | responsável |

**Antes do pacote P3 (acesso e adaptador)**

| Nº | Decisão | Recomendação | Se não for seguida | Quem decide |
|---|---|---|---|---|
| DP-02 | Contas de setor podem ter perfil? | só LEITOR; alteração só com conta pessoal | a auditoria registra o setor como autor, e saber quem foi depende de informação externa | responsável |
| DP-09 | Selo encadeado e âncora externa da auditoria | adotar os dois | a integridade da auditoria depende só do controle de acesso à conta da Cloudflare | responsável |
| DP-10 | Registro de navegação e de termos de busca | navegação curta, sem termos de busca | o termo de busca passa a ser guardado, com prazo de guarda a decidir na DP-11 | responsável e instituição |
| DP-21 | Valores pessoais na auditoria de alterações | nunca dado N3 nem identificação do aluno; o resto, N2 com prazo próprio | mais restrita: o histórico passa a depender da linha do tempo de cada módulo | responsável e instituição |

**Antes do pacote P4 (por módulo)**

| Nº | Decisão | Recomendação | Se não for seguida | Quem decide |
|---|---|---|---|---|
| DP-03 | Nome social | incluir por expansão quando a regra de uso existir | incluída já, sem regra: uma coluna que nenhum processo sabe usar | responsável e instituição |
| DP-04 | Forma neutra de concordância nos documentos | decidir com quem assina; o banco já aceita | fica como no legado | responsável e instituição |
| DP-05 | Prefixos de protocolo dos outros tipos | definir antes de cada tipo entrar | o aluno recebe um código longo | responsável |
| DP-06 | Pedido com identificação pendente nos outros tipos | aceitar, como na colação | o tipo exige cadastro confirmado antes do prazo e precisa de exceção para quem não está | responsável |
| DP-08 | Onde o arquivo espera antes de chegar ao Drive | envio direto ao adaptador; R2 se o ensaio reprovar | com o R2, a custódia temporária na Cloudflare entra na DP-17 | responsável e instituição |
| DP-14 | Critério único de pendência | um só, pelo estado (`requer_acao_equipe`) | cada tipo precisa de critério próprio em código, e a divergência do legado continua | responsável |
| DP-15 | Data de conclusão depois de reabrir | mostrar a conclusão vigente e guardar todas | cada tipo mantém a regra do legado | responsável e Serviço de Graduação |
| DP-19 | Encaminhar a colação logo depois do envio, da correção e da confirmação | sim, por reação depois do batch, com reprocessamento | a equipe precisa abrir a página para que os pedidos cheguem ao processo | responsável |
| DP-20 | Análise de histórico com conjunto ATIVO em mais de um currículo | CONFERIR, como no legado | automática nesses períodos, se o PDF trouxer o currículo | responsável |
| DP-24 | Reenviar a grade para um semestre em preenchimento | manter o preenchimento das disciplinas que continuam | o reenvio recomeça as linhas, como no legado | responsável e secretarias |
| DP-27 | Pedido de colação que não pode seguir | a equipe o encerra com motivo, por estado e operação próprios | o pedido fica pendente sem solução e entra na contagem | responsável e Serviço de Graduação |
| DP-28 | O recibo repete o texto livre do aluno? | não repetir, como a colação 2.0 | o corpo da mensagem passa a ser N3 e o esquema precisa dessa classe | responsável e Serviço de Graduação |
| DP-29 | A grade pública mostra o preenchimento na hora ou só a versão publicada? | na hora, como no legado, até decidir o fluxo departamental | publicações e linhas publicadas em tabelas novas; o Serviço ganha um passo a cada mudança | responsável e Serviço de Graduação |

**Antes do pacote P5 (migração)**

| Nº | Decisão | Recomendação | Se não for seguida | Quem decide |
|---|---|---|---|---|
| DP-12 | Planilhas de auditoria do legado | arquivar no Drive, sem importar | dois modelos de evento mapeados, e o selo importado não confere com o original | responsável |
| DP-13 | Grades de semestres anteriores | indexar primeiro; importar as colunas públicas antes de a página da plataforma substituir a do legado | só indexando, a consulta às grades anteriores fica na página do legado ou se perde | responsável |
| DP-18 | Banco separado para ensaiar a migração | sim, separado da homologação | o ensaio rodaria na produção, sem volta fácil | responsável e instituição |

**Antes do pacote P6 (produção): decisões institucionais indispensáveis**

| Nº | Decisão | Recomendação | Se não for seguida | Quem decide |
|---|---|---|---|---|
| DP-11 | Base legal e prazos de guarda | levantar com a instituição; nada é apagado até lá | dado pessoal guardado sem prazo; a produção não deveria começar sem ao menos os prazos do dado N3 | instituição |
| DP-16 | Plano Free ou Paid da Cloudflare | decidir pelas medições dos pacotes P1 e P2, com o Free como alvo | Free sem medir: risco de bloqueio diário pela cota e de operação pesada acima do limite de CPU; Paid: a partir de US$ 5 por mês, Time Travel de 30 dias e CPU suficiente para a importação e o envio num batch só | responsável e instituição |
| DP-17 | Jurisdição e local dos dados | validar com a instituição antes de criar o banco de produção | errar obriga a criar outro banco e migrar tudo de novo | instituição |
| DP-25 | Cópia de segurança fora da Cloudflare | diária, no Drive institucional, gerada pelo Worker e entregue ao adaptador | um token com leitura do banco inteiro fica guardado fora da Cloudflare | responsável e instituição |

## G. Implementação planejada

Os pacotes são do banco e não se confundem com as rodadas P0 a P5 da frente de interface registradas no Contexto do repositório. Cada pacote tem autorização própria do responsável, e acesso técnico não autoriza operação remota (D-015). Detalhe, entradas e critérios de aceite no [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md).

| Pacote | O que faz | Depende de | Aceite |
|---|---|---|---|
| P0 | auditoria independente desta proposta e decisões do responsável | este PR, com a ferramenta sem erro | parecer de quem não escreveu a proposta; achados bloqueantes corrigidos; ok expresso do responsável; estado de cada ADR decidido |
| P1 | o que o SQLite local não prova, no D1 local e num D1 descartável só com dados fictícios | P0 aceito; autorização para criar o D1 descartável | portões G-D1-01 a G-D1-03 com resultado; medições de linhas lidas, volume em 10 anos, CPU e duração das operações pesadas (RI-17); DDL ajustado |
| P2 | migrations do núcleo (0001 a 0008), unidade de trabalho, banco de homologação | P1 aceito; DP-07, DP-22, DP-23, DP-26 | migrations aplicadas na homologação; operações do núcleo testadas |
| P3 | login Google, autorização no servidor, adaptador mínimo | P2 aceito; DP-02, DP-09, DP-10, DP-21 | itens da seção 8 da [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md) ensaiados; tarefas idempotentes num Google de teste |
| P4 | um módulo funcional por vez, só com dados fictícios, com a sua migration | P3 aceito; DP-14; decisões e lacunas do módulo | módulo homologado pela equipe; contrato publicado |
| P5 | migração do módulo: diagnóstico, ensaio e aceite (na primeira vez, a migration 0040 de `mig`) | módulo aceito no P4; G1; DP-18 | relatório do ensaio aceito; plano de virada |
| P6 | produção: preparação única e virada de um módulo por vez | P5 aceito; na primeira vez, DP-11, DP-16, DP-17 e DP-25 | módulo em produção; escrita do legado do módulo encerrada |

**Sequência das migrations.** Cada arquivo de [ddl/proposta/](ddl/proposta/) vira uma migration, e toda dependência aponta para um número menor: 0001 a 0008 (sistema, núcleo e transversal) no P2; 0010 a 0030 (domínios) com o seu módulo, no P4, porque várias lacunas ainda podem mudar tabelas de domínio; 0040 (`mig`) no primeiro P5; 0041 em diante, as mudanças posteriores ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 10). A ordem sugerida dos módulos começa pela consulta pública da grade, que só lê dado público, e segue pelo primeiro tipo de pedido; a escolha é do responsável no P0 (seção 7.1 do plano).

## H. Veredito

**APTA COM RESSALVAS.**

**Critérios de reprovação do mandato (seção 15).** Nenhum se aplica, pela evidência abaixo:

| Critério de reprovação | Situação | Evidência |
|---|---|---|
| Modelo limitado aos sistemas conhecidos | não se aplica | núcleo e camada transversal não referenciam nenhum domínio (regra R1, conferida pela ferramenta); serviço hipotético `apr` (C8a, C8b, C8e) |
| Novo serviço exige redesenhar grande parte do banco | não se aplica | C8a: seis tabelas e doze índices novos, nenhum objeto existente alterado |
| Cadastros compartilhados duplicados entre módulos | não se aplica | pessoa, e-mail, vínculo, unidade, curso, habilitação e semestre existem uma vez; os módulos guardam a chave (princípio P2; [ARQUITETURA.md](ARQUITETURA.md), seção 3.1) |
| Relacionamentos relevantes só como texto livre | não se aplica | 205 chaves estrangeiras (princípio P3); só seis colunas polimórficas de infraestrutura, com salvaguardas, e nenhuma outra aceita pela ferramenta ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.9); textos do legado guardados só como foto do envio ou como divergência da migração |
| Regras sem origem ou identificação | não se aplica | 161 regras com ID, fonte, classe e confiança; a ferramenta recusa regra citada e não definida |
| Tabelas sem documentação | não se aplica | as 103 tabelas têm as nove anotações e toda coluna tem classe e descrição (conferido); dicionário gerado |
| Relações sem cardinalidade ou justificativa | não se aplica | cardinalidade de toda chave no dicionário e nos diagramas gerados; as que decidem o desenho, com justificativa, no [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 5 |
| Documentação que contradiz o esquema | não se aplica no que a ferramenta confere | citações, links e dicionário conferidos pela ferramenta, e as contagens recalculadas do esquema em 15/11/2026; contradição de sentido entre textos a ferramenta não acha ([ferramentas/README.md](ferramentas/README.md), seção 5) e fica para a revisão do P0 |
| Sem estratégia de migrations | não se aplica | [MIGRACOES.md](MIGRACOES.md): numeração, registro, expandir e contrair, reconstrução de tabela referenciada (C8d, C9), reversão |
| Sem política de compatibilidade | não se aplica | [contratos/README.md](contratos/README.md), seções 3 e 4; "Compatibilidade com o legado" em cada README de domínio; [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md) |
| Sem análise de impacto entre domínios | não se aplica | [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md) e `ddl.mjs impacto` |
| Arquitetura dependente de conhecimento informal | não se aplica | [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md), escrito para quem chega sem contexto; o índice [README.md](README.md); o contexto de continuidade do repositório |
| Sem representação de registros históricos | não se aplica | nada de negócio é apagado (princípio P9); versões, linha do tempo e auditoria só de acréscimo; grades encerradas; conjuntos de regras por versão |
| Concorrência e idempotência ausentes | não se aplica | `versao` no registro que duas pessoas podem editar, com CONFLITO em vez de sobrescrita (princípio P8); marca de execução e chave de envio (C1, C3; [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seções 6 e 9) |
| Regras institucionais inventadas | não se aplica | princípios P11 e P13; o que não tem fonte é DP ou lacuna; base legal e prazos marcados "A VALIDAR INSTITUCIONALMENTE" (DP-11) |
| Dependência excessiva de entidades genéricas, JSON ou EAV | não se aplica | oito colunas JSON, nenhuma consultada por campo nem com par atributo-valor de negócio ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.10); nenhuma tabela EAV |
| Sem procedimento para novos módulos | não se aplica | [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md), testado pelo serviço hipotético |

**Ressalvas** (por que não é APTA PARA AUDITORIA sem ressalvas, nem pronta para implementação):

1. **O D1 não foi testado.** Atomicidade do batch, migration que falha no meio, `defer_foreign_keys`, índice parcial, coluna gerada, visão, gatilho e `ON CONFLICT` estão provados no SQLite local, não no D1 (portões G-D1-01 a G-D1-03; riscos RI-01 a RI-03). Se o G-D1-01 reprovar, a unidade de trabalho precisa ser refeita antes do P2.
2. **O plano Free não foi medido.** O limite de 10 ms de CPU por requisição (RI-17) pode não comportar a importação do Júpiter no tamanho máximo, o envio da grade, um lote da migração e o selo; a cota de linhas lidas (RI-04) e o volume em 10 anos com o DDL real também são medições do P1. A saída prevista, se não couber, é dividir em etapas puxadas pela página ou mudar de plano (DP-16).
3. **Lacunas que podem mudar tabelas de um módulo.** L-01 (gerenciadores da exclusão e do trancamento parcial fora do repositório: estados mínimos), L-14 e L-18 (unidade das cargas e formato das datas do Júpiter), L-21 (uso real da planilha das secretarias) e L-24 (uso de "Cadastrar nova grade"). Nenhuma toca o núcleo; cada uma bloqueia o P4 do seu módulo, e por isso as migrations de domínio só entram com o módulo.
4. **Decisões institucionais indispensáveis antes da produção:** DP-11 (base legal e prazos), DP-16 (plano), DP-17 (jurisdição) e DP-25 (cópia fora da Cloudflare); antes do P3, DP-10 e DP-21, que também dependem da instituição. Nenhuma impede a auditoria nem os pacotes com dados fictícios.
5. **Este parecer é do autor.** A auditoria independente e o ok expresso do responsável são o P0; até lá todos os ADRs e princípios continuam PROPOSTOS.

**Por que não INCOMPLETA.** Os 20 entregáveis existem ([README.md](README.md), seção 3), a ferramenta passa sem nenhum problema, o teste de extensibilidade foi feito com o esquema inteiro, e cada lacuna e decisão tem dono e pacote. Nada do que falta impede uma auditoria completa.

**Conclusão.** A implementação do banco só pode começar depois da auditoria independente e da aprovação expressa do responsável (mandato, seção 17), e o primeiro passo depois disso é o pacote P1, que ainda não toca dado real nem produção.

## Correções feitas durante a rodada

Registro para a auditoria do que mudou depois da primeira versão, com o motivo:

- **Direção das dependências em execução** (regra R5, [ADR-B010](adr/ADR-B010-direcao-das-dependencias-em-execucao.md)): a conferência iniciada virou marca em `col_pedidos`, gravada por `dip`; o encaminhamento da colação, reação declarada de `dip`; a rejeição da identificação, um papel em `sol_estados`; a incorporação de pessoa, reação de cada módulo (DP-26). Cenários C11a a C11c.
- **Currículos, contra o código do legado:** o serviço da oferta efetiva (EC-R06, EC-R07, EC-R14), a sucessão de currículos como chave estrangeira, a ficha gravada numa operação só, a lista de disciplinas por unidade, a importação como um batch só com assinatura única, e as regras RC-R08 a RC-R10 (um conjunto ATIVO por habilitação e currículo, edição e cópia, um requisito ativo por critério). A DP-20 foi reescrita, porque a unicidade passou a estar no DDL; a lacuna L-24 e o risco RI-17 foram registrados.
- **Auditoria da grade** que a Comissão de Graduação consulta no legado: regra GH-R14 e operação `GH.AUDITORIA.CONSULTAR`, lendo a auditoria comum filtrada pelas operações de `gh`.
- **Migração das listas de acesso:** o editor de regras curriculares vem do acesso do Painel dos servidores, e a auditoria da grade, do acesso da Estrutura Curricular ([AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 7).
- **Dependência não declarada removida:** a análise de histórico do Diplomas lê só as regras curriculares, não a estrutura curricular, e os consumidores declarados em `ec` foram corrigidos.
- **Prévias da main (15/11/2026):** DP-13 em duas etapas, DP-29 nova, fluxo departamental como extensão possível e DP-01 fechada no essencial pela D-015.
- **Contagens** de tabelas, índices, chaves, operações e perfis recalculadas do esquema e corrigidas nos documentos em que estavam desatualizadas.

## Como conferir este parecer

Da raiz do repositório, na branch do PR: `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` e `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir`. O roteiro do revisor está no [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 3.
