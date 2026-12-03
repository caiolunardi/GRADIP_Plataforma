# Plano de implementação em pacotes

> **Estado: PROPOSTO (rodada 1, 12/11/2026); decisões do pacote P0 registradas em 16/11/2026 (seção 3.1).** Entregável 19 do mandato e seção G do relatório final. Nenhum pacote de implementação foi iniciado: não existe banco D1, migration, API, adaptador nem login. A auditoria independente e a aprovação expressa do responsável, que são o pacote P0 (mandato, seção 17), aconteceram: a decisão D-039 do repositório escolheu esta proposta como base e fixou as decisões do P0, e o P0 termina com a conferência independente da entrega do mandato 04. A produção continua sendo a última etapa (princípio P16).

## 1. Como ler

- **Pacote** é uma unidade de trabalho com entradas, entregáveis e critérios de aceite verificáveis. Um pacote só começa depois do aceite do anterior, registrado como ok do responsável no PR ou no relatório do pacote. Nos outros documentos, "pacote P*n*" é deste plano e "princípio P*n*" é do [PRINCIPIOS.md](PRINCIPIOS.md).
- **Aprovar não é autorizar.** Aprovar o plano no pacote P0 não autoriza criar banco, aplicar migration, ler planilha real, criar cliente OAuth nem publicar. Cada um desses passos tem autorização própria, pedida no pacote em que acontece e listada em "Autorizações próprias". É a mesma separação do legado entre ok de merge e ok de publicação.
- **Sem datas.** O ritmo depende de decisões e autorizações que não são do projeto. A única estimativa existente é a do segundo parecer (11/11/2026): as fases A e B em 4 a 8 semanas, sem medição. Este plano não a refaz.
- **Decisões, lacunas e riscos** são citados pelo número do [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), cuja coluna "Bloqueia" diz em que pacote cada um precisa estar resolvido.

## 2. Visão geral

```mermaid
flowchart LR
  P0[P0<br/>auditoria e aprovação] --> P1[P1<br/>prova técnica do D1]
  P1 --> P2[P2<br/>migrations do núcleo<br/>e homologação]
  P2 --> P3[P3<br/>acesso e adaptador]
  P3 --> P4[P4<br/>um módulo por vez<br/>com dados fictícios]
  P4 --> P5[P5<br/>migração do módulo:<br/>diagnóstico e ensaio]
  P5 --> P6[P6<br/>produção:<br/>virada do módulo]
  P6 -. próximo módulo .-> P4
  G0{{G0}} -.-> P1
  G1{{G1}} -.-> P5
  G2{{G2}} -.-> P6
```

P0 a P3 acontecem uma vez. P4, P5 e P6 se repetem para cada módulo; a primeira passagem pelo P6 inclui a preparação da produção (seção 9.1). G0, G1 e G2 são os portões do segundo parecer, explicados na seção 11.

| Pacote | Objetivo | Entra quando | Sai com | Seção 14 do mandato | Segundo parecer |
|---|---|---|---|---|---|
| P0 | Auditoria independente e aprovação desta proposta | PR desta rodada aberto | parecer da auditoria; ADRs e princípios com estado decidido; DP-01 decidida | Etapa 1, itens 5 e 6 | antes da fase A |
| P1 | Responder o que o SQLite local não prova | P0 aceito | portões G-D1-01 a G-D1-03 com resultado; medições; DDL ajustado | Etapa 1, item 9 (parte) | fase A (local) e começo da fase B (D1 descartável) |
| P2 | Migrations do núcleo, unidade de trabalho e banco de homologação | P1 aceito; DP-07, DP-22, DP-23, DP-26 | migrations 0001 a 0008 aplicadas na homologação; operações do núcleo testadas | Etapa 1, itens 7, 8, 9 e 10; Etapa 2, item 3 (parte) | fase B |
| P3 | Login Google, autorização no servidor e adaptador mínimo | P2 aceito; DP-02, DP-09, DP-10, DP-21 | itens da seção 8 do [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md) ensaiados; tarefas idempotentes no Google de teste | Etapa 2, itens 1, 2 e 6 | fase B |
| P4 | Um módulo funcional por vez, com páginas, só com dados fictícios | P3 aceito; DP-14; decisões e lacunas do módulo | módulo homologado pela equipe; contrato publicado | Etapa 2, itens 3, 4, 5, 6, 7 e 8 | prepara as fases C e D |
| P5 | Migração de um módulo: diagnóstico, ensaio e aceite | módulo aceito no P4; G1; DP-18 | relatório do ensaio aceito; plano de virada | Etapa 3, itens 1 a 7 | fases C e D |
| P6 | Produção: preparação única e virada de um módulo por vez | P5 aceito para o módulo; na primeira vez, DP-11, DP-16, DP-17 e DP-25 | módulo em produção; escrita do legado do módulo encerrada | Etapa 3, itens 8 e 9; Etapa 4 | fases C e D |

O que esta rodada já entregou corresponde aos itens 1 a 4 da Etapa 1 do mandato (auditoria do legado, levantamento das regras, arquitetura extensível, modelagem conceitual e lógica), na forma de documentação.

## 3. Pacote P0: auditoria independente e aprovação

**Objetivo.** Uma leitura crítica da proposta por quem não a escreveu, e as decisões do responsável que liberam o pacote P1.

**Entradas.** O PR desta rodada, com a ferramenta sem erro (`ddl.mjs conferir` e `ddl.mjs dicionario --conferir`).

**Trabalho do revisor independente** (outra sessão ou outro agente, como no legado):

1. Rodar a ferramenta na branch do PR e conferir que a saída é a do PR.
2. Conferir cada critério de reprovação da seção 15 do mandato contra a evidência indicada no [PARECER_RODADA_1.md](PARECER_RODADA_1.md), seção H.
3. Sortear dez regras do [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) e conferir fonte, classe e confiança no repositório legado, na versão citada na seção 2 do registro.
4. Ler as fichas DP-01 a DP-29 e dizer, para cada uma, se a recomendação se sustenta e se falta alternativa.
5. Repetir o teste de extensibilidade no papel com outro serviço (por exemplo, os ofícios, que são processo interno sem solicitante) e apontar o que o núcleo não comporta.
6. Procurar no PR ID real do Google, e-mail, Nº USP, nome de pessoa real ou segredo. Achado aqui é bloqueante.

**Entregáveis.** Parecer registrado no PR, com achados classificados (bloqueante, a corrigir, observação); correções feitas no mesmo PR ou numa rodada 2; decisão do responsável sobre os ADR-B001 a B010 ([adr/README.md](adr/README.md)), os princípios, a DP-01 e a ordem dos módulos do pacote P4 (seção 7.1).

**Critérios de aceite.**

1. Parecer registrado por quem não escreveu a proposta.
2. Todo achado bloqueante corrigido, e a ferramenta sem erro depois da correção.
3. Ok expresso do responsável no PR. Parecer de IA não é aprovação humana (RI-12).
4. DP-01 fechada: o essencial já foi decidido pela D-015 do repositório (13/11/2026); falta aceitar ou ajustar os detalhes da [GOVERNANCA.md](GOVERNANCA.md), seção 2.
5. Estado de cada ADR atualizado (APROVADO, REJEITADO ou mantido PROPOSTO com motivo).

**Não faz.** Nada fora da documentação.

**Se reprovar.** Rodada 2 de documentação, no mesmo fluxo. A proposta não vira implementação "com ressalvas".

### 3.1 Estado do P0 (16/11/2026)

O confronto das três propostas de banco recomendou esta proposta como base ([parecer do confronto](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#7-decisões-para-fechar-o-p0), PR #18 @ `eef7ec7`, seção 7), e a [revisão independente](https://github.com/caiolunardi/GRADIP_Plataforma/blob/4097d233d1852800fbdc9ee9a31911afa2085392/docs/auditorias/banco-claude-p0-20261115/REVISAO_INDEPENDENTE_CONFRONTO.md) dele (PR #15 @ `4097d23`) foi favorável. O responsável aceitou a recomendação ("aceito a recomendação do claude, bora continuar"), e a [decisão D-039](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/Contexto/DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026) do repositório registra a escolha: esta proposta, em `fb9d607`, com as correções CL-1 a CL-4 e as incorporações I-1 a I-4 nos pacotes da tabela abaixo. Os IDs CL-*n* e I-*n* são do parecer do confronto (seções 4 e 5).

| Critério de aceite | Estado |
|---|---|
| 1. Parecer de quem não escreveu a proposta | cumprido: o parecer da P0, as reauditorias (PR #15) e a revisão independente do confronto |
| 2. Achado bloqueante corrigido, ferramenta sem erro | cumprido: B-01 e B-02 encerrados em `fb9d607` pela reauditoria do mandato 02; a CL-4 (achado N-01 e condição C3 do parecer da P0) aplicada pelo mandato 04, com a ferramenta sem erro no SHA da entrega |
| 3. Ok expresso do responsável | cumprido: D-039, de 16/11/2026 |
| 4. DP-01 fechada | cumprido: a D-039 adota o fluxo da seção 2 da [GOVERNANCA.md](GOVERNANCA.md) e a conferência automatizada das migrations no PR a partir do P2 |
| 5. Estado de cada ADR atualizado | cumprido: oito aprovados, o B003 com a condição CL-3 e o B006 com a I-4, e o B004 e o B007 mantidos PROPOSTOS até as provas do P1 ([adr/README.md](adr/README.md)) |

Falta a conferência independente do diff e da ferramenta no SHA final da entrega do mandato 04 (D-039, "Estado da P0"). Depois dela vem a parte local do P1. A parte remota tem autorização própria.

**Decisões do P0 (D-039).**

| Item | Decisão | Onde está registrada |
|---|---|---|
| Base | esta proposta em `fb9d607`, com CL-1 a CL-4 e I-1 a I-4 | esta seção |
| Princípios | adotados: orientam a implementação | [PRINCIPIOS.md](PRINCIPIOS.md) |
| DN-1 | atribuição e sessão válidas no instante de decisão do banco, dentro da unidade de trabalho | ACE-R09 ([REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 4) e [ADR-B004](adr/ADR-B004-unidade-de-trabalho-em-um-batch.md), seção 8 |
| DP-01 | fluxo da seção 2 da GOVERNANCA.md; conferência automatizada das migrations no PR a partir do P2 | [GOVERNANCA.md](GOVERNANCA.md) e ficha da DP-01 ([RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md)) |
| ADRs | B001, B002, B005, B008, B009 e B010 aprovados; B003 aprovado com a CL-3 e B006 com a I-4, como condições de implementação; B004 e B007 PROPOSTOS até as provas do P1 | [adr/README.md](adr/README.md) e a seção 8 de cada ADR |
| DN-2 e DN-3 | ensaiar no P1 o registro da recusa e do conflito de versão dentro do batch; se for preciso registrar em segundo batch, documentar a janela de perda da trilha e a evidência da prova | seção 4; [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3 |
| DN-4 | a I-5 continua opcional; avaliar o custo da reconstrução antes de adotar proteções geradas e limitar uma adoção às proteções estruturais | [ADR-B007](adr/ADR-B007-ddl-anotado-como-fonte.md), seção 8 |
| DN-5 | DP-10 e DP-21 decididas antes do P3, com a instituição | seção 6; fichas em [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md) |
| Ordem do P4 | Trancamento Total como primeiro piloto de escrita; a consulta pública da Grade antes ou junto | seção 7.1 |

**Correções e incorporações.** A implementação e as provas técnicas ficam nos pacotes indicados:

| ID | O que muda | Pacote |
|---|---|---|
| CL-1 | a mesma `execucao_id` com outro conteúdo hoje devolve o resultado da primeira execução, e a mesma `chave_envio` com outro conteúdo dá uma falha genérica de unicidade (nenhum dos dois grava em dobro); com a I-1, os dois casos passam a ter recusa tipada | P2 |
| CL-2 | 198 instruções do DDL terminam com comentário depois do `;`, e o `prepare()` do D1 recusa essas instruções. O P1 provou que a rota real das migrations aceita o arquivo como está (forma A), e a D-041 decidiu: as migrations mantêm o corpo na forma A, e toda instrução preparada isolada pelo binding (testes, ferramentas, Worker) vai sem comentários, cortada do primeiro caractere útil até antes do `;`; a ferramenta confere que as duas rotas montam o mesmo esquema e os mesmos dados ([MIGRACOES.md](MIGRACOES.md), seção 3.1, item 7) | prova no P1; decisão D-041; feita no P2 (mandato 08) |
| CL-3 | o CHECK das colunas UUID confere os grupos 8-4-4-4-12 (achado N-02 do parecer da P0), ou o limite fica documentado com um teste de entrada malformada | P2 |
| CL-4 | `EXC-R07` com confiança Indiciária e `AUD-R04` com confiança Parcial e escopo delimitado | P0, aplicada pelo mandato 04 |
| I-1 | impressão digital do conteúdo (HMAC-SHA-256 do conteúdo canônico) guardada com a execução e com a `chave_envio`; repetição só com a mesma impressão | P2 |
| I-2 | validações do envio do Trancamento Total e conferência do pedido pendente dentro do batch, na pré-condição da guarda | P4, com os testes da seção 7 |
| I-3 | checksum de cada migration no registro, conferido pela ferramenta | P2 |
| I-4 | reserva de tarefa com identificador por tentativa e prazo pelo relógio do banco; desfecho incerto marca a tarefa para reconciliação, sem reenvio automático | P3 |
| I-5 (opcional) | proteções estruturais geradas do DDL anotado | só depois de avaliar o custo da reconstrução (DN-4) |

## 4. Pacote P1: prova técnica do D1

**Objetivo.** Responder, antes de escrever qualquer migration real, o que o SQLite local não prova ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 12).

**Entradas.** P0 aceito. Para a parte remota: autorização expressa do responsável para criar um D1 descartável na conta institucional da Cloudflare, só com dados fictícios, e o G0 do segundo parecer, se ainda não estiver cumprido. A parte local não usa conta.

**Autorizações próprias.** Criar e depois apagar o D1 descartável.

**Marcos da D-039.** Primeiro, sem conta, a prova local do D1 pela rota real das migrations, com a CL-2, e o ensaio do registro da recusa e do conflito (DN-2 e DN-3), nas duas últimas linhas da tabela. Depois, a parte remota (D1 descartável, medições de custo e recuperação), que segue esta seção e só começa com a autorização específica do responsável. Pela [decisão D-040](https://github.com/caiolunardi/GRADIP_Plataforma/blob/19595db4d8785d8856b30ba67d26c70826021453/Contexto/DECISOES.md#d-040--execução-das-migrations-d1-16112026) do repositório, o autor prepara os arquivos, o revisor independente testa a aplicação num D1 local com dados fictícios e entrega o comando exato, e o responsável executa o Wrangler no banco remoto aprovado ([GOVERNANCA.md](GOVERNANCA.md), seção 2).

| Item | Pergunta | Como | Aceite | Se falhar |
|---|---|---|---|---|
| G-D1-01 | Um batch com uma instrução que falha desfaz as anteriores? A guarda com a autorização e a classificação leem o estado do próprio batch? O relógio do banco serve ao instante da decisão? | o cenário C2 e a unidade de trabalho dos cenários C1, C12 e C13 (marca com o instante da decisão, guarda com a autorização, classificação e recusa), no D1 local do Wrangler e no D1 descartável; no relógio, o C13g e uma medição: formato e resolução de `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`, valor igual dentro de uma instrução, avanço entre batches e diferença para a hora do Worker | nenhum efeito da primeira instrução nos dois; nos cenários C1, C12 e C13, as linhas admitidas pela guarda, a linha da classificação, o instante registrado na recusa e a resposta são os mesmos do SQLite local; o instante tem milissegundos e o formato do DDL | a unidade de trabalho é refeita e registrada em ADR antes do pacote P2 |
| G-D1-02 | Migration que falha no meio deixa o banco como estava? `PRAGMA defer_foreign_keys` vale até o fim da migration? | uma migration que falha na última instrução; o procedimento de reconstrução do cenário C8d aplicado como migration | banco igual ao de antes da falha; reconstrução preserva as referências | uma instrução de DDL por migration e reconstrução de tabela referenciada proibida ([MIGRACOES.md](MIGRACOES.md), seção 6, cuidado 5) |
| G-D1-03 | O D1 aceita índice parcial, coluna gerada, visão, gatilho, `ON CONFLICT`, `typeof`, `GLOB` e `json_valid`? | o DDL da proposta inteiro aplicado como uma migration, nos dois bancos, e os cenários C1 a C13 repetidos contra eles | todos os objetos criados; cenários com o mesmo resultado do SQLite local | alternativas da [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.12, escolhidas uma a uma e registradas |
| Ordem de aplicação | O Wrangler aplica uma migration ainda não aplicada cujo número é menor que o da última aplicada? | duas migrations aplicadas fora da ordem numérica no banco descartável | aplicada e registrada em `d1_migrations` | as migrations de domínio passam a ser numeradas quando entram, a partir de 0041 (seção 10) |
| Medições | latência de um batch típico; linhas lidas das 13 consultas frequentes e das guardas de escrita da ferramenta (`meta.rows_read`); tamanho em 10 anos com o DDL real, pelo método do segundo parecer; tempo da exportação; restauração pelo Time Travel; CPU e duração da importação do Júpiter no tamanho máximo (3.000 disciplinas e 30 currículos), do envio da grade, de um lote da migração e do selo (RI-17) | script com dados fictícios, no banco descartável | volume de 10 anos abaixo de metade do limite do plano (MODELO_LOGICO, seção 7); pico estimado de linhas lidas abaixo de metade do limite diário; cada operação pesada dentro do limite de CPU do plano, com folga, ou dividida em etapas (DP-16) | a decisão volta ao responsável antes do pacote P2 |
| Limites | os limites da [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 10, ainda são os mesmos? | leitura das páginas oficiais | tabela atualizada, com data | o desenho afetado é revisto |
| Rota das migrations (CL-2) | O DDL anotado entra no D1 pela rota real das migrations, e não só pelo `prepare()`? | `wrangler d1 migrations apply --local`, a partir de uma pasta temporária de ensaio (a pasta `migrations/` do repositório só nasce no P2), com o DDL sem comentário depois do `;`; os cenários C1 a C13 contra o banco resultante | todas as instruções aceitas e registradas em `d1_migrations`; os mesmos objetos que a ferramenta conta no SQLite local; cenários com o mesmo resultado | a forma de gerar as migrations muda no P2, e o ADR-B007 volta ao responsável |
| Recusa e conflito no batch (DN-2, DN-3) | A recusa (NEGADO) e o CONFLITO de versão podem ser registrados no mesmo batch da tentativa? | uma instrução de registro condicionada à marca não admitida, nos cenários de recusa (C12 e C13) e de conflito de versão, no D1 local e no descartável | o evento da recusa ou do conflito gravado no mesmo batch, com o instante da decisão, e nenhum efeito de negócio | o segundo batch continua, e o relatório do P1 documenta a janela de perda da trilha e a evidência da prova (D-039) |

**Entregáveis.** Relatório do pacote em `docs/banco/ensaios/P1.md`, com data, versão do Wrangler, resultado de cada item e evidência sem dado pessoal; DDL anotado e documentos corrigidos onde um portão falhou; registro de que o banco descartável foi apagado.

**Critérios de aceite.** Todo item da tabela com resultado; nenhum portão sem decisão sobre a alternativa; ferramenta sem erro depois dos ajustes; nenhum recurso remoto sobrando.

**Não faz.** Pasta `migrations/`, banco de homologação, API, adaptador.

**Aceite (D-041, 17/11/2026).** O P1 foi aceito para iniciar o P2 local, depois de 55 de 55 verificações remotas e da confirmação de que o D1 descartável foi excluído ([P1_REMOTO.md](ensaios/P1_REMOTO.md)). A DP-16 foi ajustada pela mesma decisão: Workers Free na homologação, com dados fictícios, e Workers Paid como referência de capacidade para a produção, com a contratação decidida na preparação da produção, com as medições da homologação e o aval institucional. A RI-17 passou a ser medida na homologação, rotina pesada por rotina, à medida que cada uma é implementada e antes de habilitá-la para uso real. A DP-25 (exportação que só recarrega num D1 vazio depois de reordenada) não foi tratada pela D-041 e continua aberta.

## 5. Pacote P2: migrations do núcleo, unidade de trabalho e homologação

**Objetivo.** O núcleo e a camada transversal existindo de verdade num D1 de homologação, com a unidade de trabalho testada.

**Entradas.** P1 aceito; DP-07, DP-22, DP-23 e DP-26 decididas. Todas atendidas pela D-041 (17/11/2026): código de habilitação com quatro dígitos do Júpiter, como texto; um vínculo ativo por pessoa e por tipo; um titular por endereço, com o anterior conservado como secundário; incorporação com reações declaradas pelos módulos no mesmo batch, histórico no incorporado e recusa inteira no conflito de unicidade.

**Estado (D-042, 17/11/2026).** A parte local foi aceita após a reauditoria no PR rascunho. O responsável autorizou a criação do D1 vazio `gradip-homologacao` na conta institucional. A aplicação das migrations e a carga fictícia seguem a autorização operacional da D-040 após confirmar o alvo. [D-042](../../Contexto/DECISOES.md#d-042--aceite-local-do-p2-validação-local-e-criação-do-d1-de-homologação-17112026) · [Ensaio P2](ensaios/P2.md)

**Autorizações próprias.** Criar o D1 de homologação (persistente, só dados fictícios) e aplicar migrations nele.

**Entregáveis.**

1. `migrations/0001_sis_registro.sql` a `migrations/0008_sol_nucleo_solicitacoes.sql`, escritas a partir do DDL anotado, cada uma terminando com a sua linha em `sis_migracoes_registro`. O DDL anotado continua sendo a fonte e muda no mesmo commit ([GOVERNANCA.md](GOVERNANCA.md), seção 2).
2. Na ferramenta, as duas conferências que hoje estão como propostas na [GOVERNANCA.md](GOVERNANCA.md), seção 5: o esquema montado pelas migrations é igual ao montado pelo DDL anotado; o esquema da homologação (`sqlite_master`, lido por uma consulta só de leitura) é igual ao das migrations. A conferência das migrations é executada localmente e o resultado é registrado com o SHA avaliado no PR ou no parecer (DP-01, D-042).
3. No Worker: um repositório de acesso a dados por módulo (`sis`, `ins`, `pes`, `ace`, `int`, `aud`, `doc`, `sol`); a unidade de trabalho (marca com o instante da decisão lido do relógio do banco, guarda com a autorização lida no estado da transação e nesse instante, classificação, batch único e retirada da marca, [INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3; ACE-R09); concorrência por `versao`; idempotência por `execucao_id` e `chave_envio`; o catálogo `ace_operacoes` conferido em toda chamada.
4. Testes: um por regra cuja coluna "Testes" diz P2, com o ID da regra no nome; os cenários C1 a C13 reescritos como testes contra o D1 local, com o relógio controlado só no banco de teste. Os testes do núcleo usam um tipo de pedido fictício registrado só no banco local de teste, como a simulação `apr`, e nunca por migration.
5. Script de dados fictícios para a homologação, escrito à mão, sem nenhuma linha derivada de dado real.
6. Linhas lidas e escritas por operação, medidas na homologação, para a DP-16.
7. Os marcos da D-039 (seção 3.1): CL-1 e I-1 para os reenvios, com a impressão digital do conteúdo guardada com a execução e com a `chave_envio` e recusa tipada quando o conteúdo diverge; CL-3 para os UUIDs; I-3 para os checksums das migrations em `sis_migracoes_registro`; e, no gerador das migrations, a decisão tomada na CL-2, conferida pela ferramenta.

**Critérios de aceite.** Testes passando no local e na homologação; as duas conferências novas da ferramenta sem diferença; `d1_migrations` e `sis_migracoes_registro` com os mesmos nomes; nenhuma escrita fora de uma unidade de trabalho; nenhuma escrita admitida sem a autorização conferida dentro do próprio batch (ACE-R09); operação de módulo não habilitado no ambiente recusada ([ADR-B009](adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md)); conteúdo diferente com a mesma `execucao_id` ou a mesma `chave_envio` recusado com resposta tipada (CL-1, I-1); UUID malformado recusado (CL-3); migration alterada depois de aplicada detectada pelo checksum (I-3).

**Não faz.** Login. A identidade dos testes é injetada só no ambiente local de teste, e um teste confere que a configuração publicada na homologação não tem esse caminho.

## 6. Pacote P3: acesso e adaptador

**Objetivo.** Quem chama a API é conferido no servidor, e o Google executa tarefas da fila sem duplicar efeito.

**Entradas.** P2 aceito; DP-02, DP-09, DP-10 e DP-21 decididas. A DP-10 e a DP-21 são decididas com a instituição antes deste pacote (D-039, DN-5).

**Autorizações próprias.** Criar o cliente OAuth do tipo interno no Workspace institucional (por quem administra o Workspace); criar o projeto do adaptador numa conta Google de teste, com pastas de teste, como no segundo parecer; segredos do Worker, se a alternativa por HMAC for usada (RI-15).

**Entregáveis.**

1. Os itens da seção 8 do [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md): token do Google conferido no Worker, sessão por cookie com só o resumo guardado, proteção contra requisição forjada, prazos de sessão, revogação.
2. Autorização por operação, por perfil e por recurso (ACE-R05), com um teste de recusa para cada operação do núcleo.
3. Adaptador mínimo com os tipos de tarefa de `int_tipos_tarefa`, cada um com a sua forma de idempotência ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 4), e a reserva da I-4, condição do [ADR-B006](adr/ADR-B006-google-por-adaptador-e-fila.md): identificador por tentativa, prazo pelo relógio do banco e desfecho incerto que marca a tarefa para reconciliação, sem reenvio automático; o ensaio da opção (c) da DP-08 com arquivos fictícios; e-mail só para endereços de teste; cotas medidas na conta de execução ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 9).
4. Selo encadeado e âncora (DP-09), registro de navegação (DP-10) e valores na auditoria de alterações (DP-21), conforme decididos.
5. Reconciliação diária ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 8).

**Critérios de aceite.** Token de outro cliente, de outro domínio ou vencido é recusado; atribuição revogada ou vencida, perfil sem a operação, conta bloqueada e sessão encerrada ou expirada não gravam nada, mesmo com a sessão aberta e a versão esperada quando for o caso, e a recusa grava só o evento `ACE.ACESSO.NEGAR`, com o instante da decisão; o mesmo quando a atribuição vence ou a sessão expira entre a checagem prévia e a escrita (C12 e C13 repetidos contra a homologação; ACE-R09); conta de setor não altera nada, se a DP-02 for aprovada; cada tipo de tarefa repetido produz um efeito só; mensagem em ENVIO_INCERTO nunca é reenviada sozinha; o Worker não guarda credencial do Google e o adaptador não guarda credencial da Cloudflare (ou a alternativa por HMAC tem o risco registrado em ADR); a reconciliação acha um arquivo movido à mão no Drive de teste; duas reservas da mesma tarefa, uma reserva com identificador errado e um resultado incerto têm o desfecho da I-4.

**Não faz.** Módulo funcional, página ligada a dado, conta institucional real como conta de execução.

### 6.1 Estado do P3 (17/11/2026)

As entradas saíram na D-045 (DP-02, DP-09, DP-10 e DP-21). A parte local foi entregue pelo mandato 09 em PR rascunho para a branch do P2, com as migrations 0041 a 0044, o Worker (`api.mjs`, `sessao.mjs`, `google.mjs`, `rotinas.mjs`), o adaptador de teste (`adaptador/apps-script/`) e 42 testes novos no D1 local, com o Google simulado ([ensaios/P3.md](ensaios/P3.md)). Os critérios que dependem da conta Google de teste, do Workspace e do D1 de homologação (C12 e C13 com identidade real, arquivo movido à mão no Drive de teste, cotas, envio direto real) estão no [roteiro de homologação](ensaios/P3_HOMOLOGACAO.md), com os passos do responsável (D-040). O HMAC não foi adotado: o token de identidade atende ao contrato na suíte local, e a escolha final depende do ensaio E-6 do roteiro. A auditoria independente do mandato 09 (rodada 057) pediu quatro correções e três ressalvas; o mandato 10 as entregou no mesmo PR, com a migration 0045 (transferência do bilhete), o preflight da 0042 para banco do P2 povoado e a preparação executável da homologação (rodada 058).

## 7. Pacote P4: um módulo funcional por vez

**Objetivo.** O módulo inteiro funcionando na homologação, com dados fictícios: tabelas, operações, regras, páginas do portal e tarefas no Google.

**Entradas (por módulo).** P3 aceito; na primeira vez, DP-14; as decisões e lacunas do módulo (seção 7.1); o levantamento do processo com o responsável, quando a lacuna pedir (por exemplo, L-01).

**Trabalho.** O [GUIA_NOVO_MODULO.md](GUIA_NOVO_MODULO.md), passos 1 a 12, inclusive para os módulos já modelados nesta rodada: os passos 1 a 3 são refeitos com o levantamento, e o que mudar entra no DDL anotado antes da migration. A migration de criação do módulo entra com tudo desligado (módulo PLANEJADO; tipo, serviço e operações inativos); uma migration de dados de referência liga o catálogo do módulo (EM_HOMOLOGACAO), e a configuração do Worker de homologação o habilita só lá ([ARQUITETURA.md](ARQUITETURA.md), seção 7; [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 4, item 10). As telas são as do protótipo já publicado (`docs/INVENTARIO_FRONTENDS.md`), ligadas à API.

**Critérios de aceite (por módulo).**

1. Toda regra do módulo cuja coluna "Testes" diz P2 ou P4 tem teste passando, com o ID no nome.
2. Toda operação do módulo tem teste de recusa sem perfil; operação com `le_dado_restrito = 1` tem teste de que o evento de auditoria foi gravado.
3. Ferramenta sem erro, inclusive migrations contra DDL e homologação contra migrations.
4. Contrato do módulo publicado em `contratos/` com versão ([contratos/README.md](contratos/README.md)); README do domínio atualizado.
5. Roteiro de homologação executado pela equipe com dados fictícios e aceito pelo responsável. Quando o comportamento muda em relação ao legado (DP-14, DP-15, DP-24), ok do setor envolvido registrado.
6. Linhas lidas e escritas pelas operações do módulo medidas e dentro do critério da DP-16.

**Piloto de escrita (D-039).** O primeiro módulo de escrita é o Trancamento Total (migration 0022), que só depende do núcleo. Ele entra com a I-2 (validações do envio e conferência do pedido pendente dentro do batch, na pré-condição da guarda) e com os testes das seis regras que o confronto encontrou só previstas, na distribuição do confronto ([FIDELIDADE_LEGADO.md, seção 6](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/FIDELIDADE_LEGADO.md#6-o-que-a-base-recomendada-precisa-provar), PR #18 @ `eef7ec7`, citada no achado CL-5 do parecer):

| Regra | Teste de aceite | Pacote |
|---|---|---|
| TRT-R01 | sem confirmação, recusa tipada; com confirmação, aceito; a condição é conferida dentro do batch do envio, como a trava do legado | P2 |
| TRT-R04 | 1999 e o ano seguinte ao atual recusados, com o ano atual lido do relógio do banco; a migração registra divergência para a linha fora da faixa | P2 |
| TRT-R08 | envio sem e-mail de contato recusado; linha migrada sem e-mail aceita só com `origem = 'MIGRACAO'` | P2 |
| TRT-R02 | reabrir limpa a data de conclusão e grava o evento | P4 |
| TRT-R09 | recibo na mesma unidade de trabalho do envio; falha da tarefa não desfaz o pedido | P4 |
| TRT-R07 | segundo aviso só com confirmação; reserva interrompida exige confirmação | P4 |

As decisões acadêmicas e de serviço do Trancamento Total que o confronto deixou em aberto (estados, reabertura, aviso, faixa do ano, e-mail de contato, janela e chave da duplicidade) precisam estar decididas antes do pacote indicado em cada uma ([FIDELIDADE_LEGADO.md, seção 4](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/FIDELIDADE_LEGADO.md#4-decisões-acadêmicas-e-de-serviço-em-aberto), PR #18 @ `eef7ec7`).

### 7.1 Módulos, decisões e lacunas

As duas primeiras posições foram decididas pelo responsável no pacote P0 (D-039, 16/11/2026): o Trancamento Total é o primeiro piloto de escrita, e a consulta pública da Grade, que só lê, vem antes ou junto. O segundo parecer punha a Exclusão como primeiro tipo de pedido; o confronto recomendou o Trancamento Total porque ele só depende do núcleo, tem dois estados e tem as regras do legado levantadas com citação. Da ordem 3 em diante, a sequência é a sugerida na rodada 1 e continua sendo escolha do responsável. A coluna "Precisa antes" diz o que já precisa ter passado pelo pacote P4.

| Ordem | Módulo | Migrations | Precisa antes | Decisões | Lacunas |
|---|---|---|---|---|---|
| 1 (antes ou junto da 2; D-039) | Grade horária: consulta pública | 0010 (`ec`), 0030 (`gh`) | núcleo | — (GH-R08: o responsável considera públicos os nomes dos docentes da grade, D-019 do repositório; o legado pede confirmar com o responsável funcional) | — |
| 2 (primeiro piloto de escrita; D-039) | Trancamento total | 0022 | núcleo | DP-05, DP-06, DP-28 e as decisões do TT da seção 7 | L-19 |
| 3 | Exclusão de disciplinas | 0020 | `ec` | DP-05, DP-06, DP-28; confirmar `EXC-R07` com o Serviço de Graduação | L-01, L-19 |
| 4 | Abertura de habilitações | 0023 | núcleo | DP-05, DP-06, DP-15, DP-28 | L-19 |
| 5 | Trancamento parcial | 0021 | `ec` | DP-05, DP-06, DP-28 | L-01 (o DDL é incompleto de propósito) |
| 6 | Pedido de colação e processo de diploma | 0061 (`col`), 0058 (`rc`, B6), 0062 (`dip`), 0063 (`doc`) | `ec` | DP-04, DP-08, DP-19, DP-20, DP-27 | L-11, L-19, L-23 |
| 7 | Estrutura curricular completa e regras curriculares | — (já criadas) | `ec`, `rc` | — | L-14, L-18, L-24 |
| 8 | Grade horária: preenchimento pelas secretarias e envio | — (já criada) | `ec`, `gh` | DP-24, DP-29 | L-21 |
| 9 | Telas da equipe para Pessoas, Institucional e pendências | — (núcleo) | núcleo | DP-03, DP-14 | L-06, L-22 |

## 8. Pacote P5: migração de um módulo

**Objetivo.** O programa de migração do módulo ensaiado com as planilhas reais, fora da homologação, e aceito antes da virada.

**Entradas.** Módulo aceito no P4; na primeira vez, o G1 e a DP-12; DP-18 decidida e o ambiente de ensaio criado (se for um D1, na mesma jurisdição da produção, o que puxa a DP-17); DP-13 para a grade; as lacunas do módulo que bloqueiam o pacote P5 (L-02 a L-04, L-08 a L-10, L-12, L-13, L-15 a L-17 e L-20, conforme o módulo).

**Autorizações próprias.** Exportar e ler as planilhas reais do módulo, pela conta institucional, em ambiente institucional; criar e depois apagar o banco de ensaio.

**Entregáveis.** Na primeira vez, a migration 0040 (`mig`). Para o módulo: as fontes em `mig_fontes`; os arquivos sintéticos e os testes da [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 11; o lote de diagnóstico das fontes reais; as equivalências; o programa de migração; o ensaio rodado duas vezes; o relatório da seção 10 da estratégia; o formato da cópia de transição para cada leitor do legado ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 11); o plano de virada e de reversão, registrado no README do domínio.

**Critérios de aceite.** Os sete itens da [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 10, e o ok do responsável no relatório do ensaio. Nada é gravado no banco de produção, que pode ainda nem existir.

## 9. Pacote P6: produção

### 9.1 Preparação, uma vez, antes da primeira virada

Itens 1, 2, 3 e 6 da Etapa 4 do mandato:

1. **Revisão de segurança independente:** autorização no servidor de toda operação, sessões, proteção contra requisição forjada, segredos, tratamento das classes N2 a N4, logs sem dado pessoal.
2. **Decisões institucionais:** DP-11 (ao menos os prazos do dado N3), DP-16, DP-17 e DP-25.
3. **Ambiente:** D1 de produção criado na jurisdição decidida e adaptador de produção na conta institucional, cada um com autorização própria.
4. **Cópia e recuperação:** cópia diária fora da Cloudflare funcionando (DP-25) e uma restauração ensaiada num banco de homologação ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 11).
5. **Monitoramento:** linhas lidas e escritas por dia contra o limite do plano (RI-04), idade da tarefa mais antiga da fila, mensagens em ENVIO_INCERTO, divergências abertas, marcas da unidade de trabalho sobrando, selo e âncora conferidos.
6. **Homologação integrada:** os módulos aceitos no P4 rodando juntos na homologação, com o fluxo de ponta a ponta do [MODELO_CONCEITUAL.md](MODELO_CONCEITUAL.md), seção 4.

### 9.2 Virada de um módulo

Itens 8 e 9 da Etapa 3 e itens 4, 5, 7 e 8 da Etapa 4, repetidos para cada módulo, na ordem da [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 9 (o primeiro módulo leva o núcleo e os cadastros de que depende):

1. Data decidida pelo responsável e autorizações próprias: fechar ou trocar o formulário do legado, mudar o link do serviço na PERIODOS, fazer a exportação final.
2. Escrita do legado fechada, exportação final, lote EXECUCAO no banco de produção, reconciliação e aceite.
3. Habilitação do módulo na configuração do Worker de produção, com autorização de publicação, e migration de dados de referência que registra o estado EM_PRODUCAO; abertura da primeira janela pela tela (`INS.JANELA.SALVAR`).
4. Cópia de transição ligada para os leitores do legado que restarem, com data de fim.
5. Desligamento controlado do legado do módulo, com autorização: planilha arquivada só para leitura, leitores retirados um a um.
6. Documentação final: README do domínio (estado EM_PRODUCAO, data da virada, cópias de transição), contrato, `Contexto/`.

**Critérios de aceite da virada.** Os itens 1, 2, 3, 5 e 6 da [ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 10, sobre o lote EXECUCAO; o G2 (paridade com os contadores do legado, com as diferenças de critério explicadas, e reversão ensaiada); monitoramento sem divergência bloqueante pelo período que o responsável definir.

## 10. Sequência das migrations

Cada arquivo da proposta vira uma migration ([MIGRACOES.md](MIGRACOES.md), seção 2). Toda dependência aponta para um número menor, então qualquer subconjunto aplicado em ordem numérica é válido.

| Migration | Arquivo da proposta | Módulo | Pacote | Depende de |
|---|---|---|---|---|
| 0001_sis_registro | [01_sis.sql](ddl/proposta/01_sis.sql) | `sis` | P2 | — |
| 0002_ins_estrutura_institucional | [02_ins.sql](ddl/proposta/02_ins.sql) | `ins` | P2 | 0001 |
| 0003_pes_cadastro_unico | [03_pes.sql](ddl/proposta/03_pes.sql) | `pes` | P2 | 0002 |
| 0004_ace_identidade_e_permissoes | [04_ace.sql](ddl/proposta/04_ace.sql) | `ace` | P2 | 0001, 0002, 0003 |
| 0005_int_fila_de_tarefas | [05_int.sql](ddl/proposta/05_int.sql) | `int` | P2 | 0001, 0003 |
| 0006_aud_auditoria | [06_aud.sql](ddl/proposta/06_aud.sql) | `aud` | P2 | 0001, 0003, 0004, 0005 |
| 0007_doc_documentos | [07_doc.sql](ddl/proposta/07_doc.sql) | `doc` | P2 | 0001, 0003 |
| 0008_sol_nucleo_solicitacoes | [08_sol.sql](ddl/proposta/08_sol.sql) | `sol` | P2 | 0001 a 0006 |
| 0010_ec_estrutura_curricular | [10_ec.sql](ddl/proposta/10_ec.sql) | `ec` | P4, com o primeiro módulo que usa disciplinas | 0002, 0003 |
| 0011_rc_regras_curriculares | [11_rc.sql](ddl/proposta/11_rc.sql) | `rc` | P4 | 0002, 0003, 0006, 0010 |
| 0020_exc_exclusao_disciplinas | [20_exc.sql](ddl/proposta/20_exc.sql) | `exc` | P4 | 0002, 0003, 0008, 0010 |
| 0021_trp_trancamento_parcial | [21_trp.sql](ddl/proposta/21_trp.sql) | `trp` | P4, depois da L-01 | 0008, 0010 |
| 0022_trt_trancamento_total | [22_trt.sql](ddl/proposta/22_trt.sql) | `trt` | P4 | 0008 |
| 0023_hab_abertura_habilitacoes | [23_hab.sql](ddl/proposta/23_hab.sql) | `hab` | P4 | 0002, 0008 |
| 0061_col_pedidos_colacao | [61_col.sql](ddl/proposta/61_col.sql) | `col` | P4/B7 | núcleo e estado até 0060 |
| 0062_dip_processos_diplomas | [62_dip.sql](ddl/proposta/62_dip.sql) | `dip` | P4/B7 | 0058, 0061 |
| 0063_doc_provisorios_e_leituras | [63_doc.sql](ddl/proposta/63_doc.sql) | `doc` | P4/B7 | 0061, 0062; pacote publicado em conjunto |
| 0030_gh_grade_horaria | [30_gh.sql](ddl/proposta/30_gh.sql) | `gh` | P4 | 0002, 0003, 0004, 0006, 0010 |
| 0040_mig_migracao_legado | [40_mig.sql](ddl/proposta/40_mig.sql) | `mig` | P5, na primeira vez | 0001, 0003 |
| 0041_ace_sessoes_e_entradas | [41_ace.sql](ddl/proposta/41_ace.sql) | `ace` | P3 | 0004 |
| 0042_int_reserva_por_tentativa | [42_int.sql](ddl/proposta/42_int.sql) | `int` | P3 | 0005 |
| 0043_aud_expurgo_da_navegacao | [43_aud.sql](ddl/proposta/43_aud.sql) | `aud` | P3 | 0004, 0006 |
| 0044_doc_bilhetes_de_envio | [44_doc.sql](ddl/proposta/44_doc.sql) | `doc` | P3 | 0004, 0007 |
| 0045_doc_transferencia_do_bilhete | [45_doc.sql](ddl/proposta/45_doc.sql) | `doc` | P3 (mandato 10) | 0044 |
| 0045 em diante | — | qualquer | quando a mudança entrar | as anteriores |

As migrations de domínio entram com o seu módulo, no pacote P4, e não todas no P2. O motivo é o levantamento: vários módulos têm lacunas que podem mudar as tabelas (L-01, L-11, L-14, L-18, L-21), e uma migration aplicada na homologação nunca é editada ([MIGRACOES.md](MIGRACOES.md), seção 2). O pacote P1 mostrou que o Wrangler aplica e registra uma migration de número menor posta depois (H-P1-06): as de domínio (0010 a 0040) podem entrar depois das 0041 a 0045 do P3, e a conferência registra a ordem real.

Mudanças já previstas para depois da criação: o nome social (DP-03, quando houver regra de uso) e as migrations de dados de referência que ligam cada módulo na homologação e na produção.

## 11. Correspondência com o segundo parecer

O segundo parecer (11/11/2026) propôs as fases A a D e os portões G0 a G2. Este plano é o detalhamento delas para o banco:

| Segundo parecer | Neste plano |
|---|---|
| Fase A: local, sem conta, com módulos fictícios | pacote P1, parte local |
| G0: ciência da chefia e regras da conta | antes do primeiro recurso remoto (D1 descartável do pacote P1) |
| Fase B: conta institucional, adaptador numa conta Google de teste, cópia e medições | pacote P1, parte remota, e pacotes P2 e P3 |
| G1: decisão institucional, prova aprovada e ADR-002 de plataforma | antes do primeiro pacote P5, porque é quando dado real é lido pela primeira vez. O pacote P4 usa só dado fictício e pode correr enquanto o G1 é buscado; o responsável decide se espera |
| Fase C: primeiro a grade horária pública, depois a Exclusão, com cópia na planilha A–T | primeiros ciclos P4, P5 e P6 (seção 7.1). Pela D-039, o primeiro piloto de escrita é o Trancamento Total, e a Exclusão passa à ordem 3 |
| G2: paridade e reversão | critério de aceite de cada virada (seção 9.2) |
| Fase D: um módulo por vez | ciclos seguintes |

## 12. O que faz um pacote voltar

- Portão do pacote P1 que falha sem alternativa aceitável: o desenho volta ao pacote P0 como rodada 2.
- Volume ou consumo medido acima do critério da DP-16: a decisão volta ao responsável antes do pacote P2.
- Regra que o levantamento do pacote P4 contradiz: a regra muda no registro, com histórico, antes do código, e a análise de impacto do [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 4, é refeita.
- Divergência de migração que exige decisão administrativa: o pacote P5 do módulo espera a decisão; não há "migrar e corrigir depois".
- Incidente em produção: correção por operação auditada ou pelo procedimento de manutenção registrada ([GOVERNANCA.md](GOVERNANCA.md), seção 6); restauração do banco só para desastre, porque volta todos os módulos (RI-09).
