# Mapa de dependências

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Parte do entregável 18 do mandato (dependências), com a matriz de produtores e consumidores pedida na seção 3 do mandato e o mecanismo de análise de impacto da seção 12.2. A lista de cada chave estrangeira entre módulos não é copiada aqui: ela é gerada do DDL na seção "Dependências entre módulos" do [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md) e em [diagramas/modulos.md](diagramas/modulos.md), e a ferramenta recusa dependência para cima e ciclo.

## 1. Para que serve

| Pergunta | Seção | Quem usa |
|---|---|---|
| Hoje, quem grava e quem lê cada planilha do legado? | 2.1 | migração e transição: cada leitor do legado é um consumidor que não pode ficar sem dado enquanto o módulo novo não entra ([ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 6) |
| Na plataforma, qual módulo é dono de cada entidade e quem depende dela? | 2.2 e 3 | quem desenha um módulo novo ou muda um existente |
| Se eu mudar esta estrutura, quem pode ser afetado? | 4 | todo PR que muda o banco ([GOVERNANCA.md](GOVERNANCA.md), seção 2, passo 5) |

## 2. Matriz de produtores e consumidores

### 2.1 No legado

Repositório `Sistemas_IPUSP_GoogleScript`, main `a08959c`, lido sem alteração; detalhes de cada fonte nas fichas do [INVENTARIO_LEGADO.md](INVENTARIO_LEGADO.md). "Grava" inclui acrescentar linha; "lê" inclui contar. A forma de leitura importa na transição: quem lê por posição quebra com uma coluna nova no meio.

| Recurso (chave do ID_INDEX) | Grava | Lê | Como lê | Na plataforma |
|---|---|---|---|---|
| PLANILHA_ALUNOS | Gerenciador de Pessoas (único escritor, salvo o ID da Pasta); Gerenciador de Diplomas (ID da Pasta); formulário de colação legado (autocadastro) | formulários de Exclusão, Trancamento parcial, Trancamento total, Abertura de habilitação e Colação 2.0; Gerenciador de Diplomas; auditoria da Estrutura Curricular (nome de quem agiu) | título; o autocadastro legado grava por posição (A–F) e a auditoria da Estrutura lê por posição | `pes_*`, com um escritor (`pes`); os pedidos guardam `pessoa_id` |
| PLANILHA_DOCENTES | manual; Gerenciador de Pessoas | Painel dos servidores (saudação); auditoria da Estrutura; Gerenciador de Pessoas | título; posição na auditoria da Estrutura | `pes_*`, vínculo DOCENTE |
| SERVIDORES | manual; Gerenciador de Pessoas | Painel dos servidores (saudação); auditoria da Estrutura; Gerenciador de Pessoas | título; posição na auditoria da Estrutura | `pes_*`, vínculo SERVIDOR; setor em `ins_unidades` e `ace_identidades` (DP-02) |
| PERMISSOES_DE_ACESSO e aba PAINEL_SERVIDORES | manual | cada sistema, a sua aba | título | `ace_atribuicoes`, concedidas e revogadas por operação auditada |
| PERIODOS | Painel dos servidores | Painel de Solicitações; os cinco formulários | posição (A–Q); a linha é achada pelo texto do indicador | `ins_servicos` e `ins_janelas`, uma linha por janela, sem sobrescrever o semestre anterior |
| REGRAS_CURRICULARES | Painel dos servidores (conjuntos); Gerenciador de Diplomas (só acrescenta em ANALISE_HISTORICO) | Painel de Solicitações (contagem de créditos); Gerenciador de Diplomas (análise de histórico) | cabeçalho exato | `rc_*` (dono `rc`) e `dip_analises_historico` (dono `dip`) |
| ESTRUTURA_CURRICULAR | Estrutura Curricular | Estrutura Curricular | título | `ec_*` |
| DISCIPLINAS | Estrutura Curricular | formulários de Exclusão e de Trancamento parcial | título, com cache de 1 h | `ec_disciplinas`; os pedidos guardam `disciplina_id`, não "CÓDIGO - Nome" |
| EXCLUSAO_DISCIPLINAS | formulário (acrescenta); gerenciador fora do repositório (Situação) | Painel dos servidores (contagem) | posição (A–T) | `sol_solicitacoes` e `exc_*` |
| TRANCAMENTO_PARCIAL_MATRICULA | formulário; gerenciador fora do repositório | Painel dos servidores (contagem) | título no formulário; posição no Painel | `sol_solicitacoes` e `trp_*` |
| TRANCAMENTO_TOTAL_MATRICULA | formulário; Gerenciador de Trancamento Total | Painel dos servidores (contagem) | título no formulário e no gerenciador; posição no Painel | `sol_solicitacoes` e `trt_pedidos` |
| ABERTURA_HABILITACOES | formulário 2.0; Gerenciador de Habilitações 2.1 (fora da trava um do outro, porque são projetos diferentes) | Painel dos servidores (contagem, com critério diferente do gerenciador) | posição (A–O) | `sol_solicitacoes` e `hab_*`, com o critério único de pendência (DP-14) |
| PEDIDOS_COLACAO | um escritor por aba: formulário 2.0 (PROTOCOLOS, VERSOES, DOCUMENTOS, EVENTOS); Gerenciador de Pessoas (DECISOES_CADASTRO); Gerenciador de Diplomas (ENCAMINHAMENTOS) | formulário (decisões e encaminhamentos); Gerenciador de Pessoas (fila de cadastro); Gerenciador de Diplomas (encaminhador) | título | `sol_*`, `col_*`, `sol_decisoes_identificacao`, `dip_encaminhamentos` |
| EMISSAO_DIPLOMAS | Gerenciador de Diplomas; formulário de colação legado (cria coluna que falta); encaminhador 4.1 (só colunas permitidas) | formulário 2.0 ("Status — Dados Pessoais", para a regra de correção); Painel dos servidores (contagem) | título exato | `dip_*` |
| PASTA_RAIZ_ALUNOS e pastas das pessoas (Drive) | Gerenciador de Diplomas; formulário de colação legado | Gerenciador de Diplomas | ID guardado na planilha de alunos | `doc_pastas` (finalidade PESSOA e RAIZ) |
| PASTA_PROVISORIOS_COLACAO (Drive) | formulário 2.0 (subpasta por protocolo) | encaminhador do Diplomas (move os arquivos) | ID na aba PROTOCOLOS | `doc_pastas` (PROVISORIA_PEDIDO), tarefa `DRIVE.ARQUIVO.MOVER` |
| GRADE_HORARIA_PREENCHIMENTO | Estrutura Curricular (envio: apaga e reescreve, com cópia antes); secretarias (preenchimento) | Grade Horária visual (página pública); proteção de hora em hora pela aba Acesso | título nas abas, cabeçalho na linha 3 | `gh_grades`, `gh_linhas`, `gh_escopos_edicao` |
| INDEX_GRADE_HORARIA_VERSOES_ANTERIORES | Estrutura Curricular | Grade Horária visual | título | `gh_grades` encerradas (DP-13) |
| AUDITORIA_PAINEL_SERVIDORES, AUDITORIA_ABERTURA_HABILITACOES | o próprio sistema | ninguém além da equipe, manualmente | título | arquivadas (DP-12); a auditoria nova é `aud_*` |
| SEGUNDA_VIA_BUSP, MATRICULA_INTERCAMBISTAS | formulários e gerenciadores fora do repositório | Painel dos servidores (contagem) | posição | sem módulo nesta rodada (L-01) |
| Lista de docentes da planilha das secretarias | fórmula `IMPORTRANGE` de outra planilha (origem fora do Git) | lista suspensa da aba DataBase | fórmula | `gh_linha_docentes` com `pessoa_id` |

Três padrões saem desta tabela e orientam a transição: o Painel dos servidores lê quase todas as planilhas de pedidos por posição, com critério próprio de pendência; a pessoa é copiada por texto em todos os pedidos; e o legado já conseguiu, na colação 2.0, um escritor por aba, que é o modelo que a plataforma generaliza (princípio P4).

### 2.2 Na plataforma

Cada tabela tem um módulo dono, que é o único que gera escrita nela (princípio P4). Outro módulo pode pedir uma escrita, mas pela operação ou pelo repositório do dono, no mesmo batch (ARQUITETURA, seção 4, R3), e só na direção das dependências; no sentido contrário, por marca no módulo de baixo ou por reação declarada (R5; lista em [contratos/README.md](contratos/README.md), seção 6.6). A anotação `@alteracao` de cada tabela diz quais operações escrevem; `@consumidores` diz quem lê. Os dois aparecem no [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md) e na saída de `ddl.mjs impacto` (seção 4).

| Entidade | Dono | Quem escreve | Quem lê |
|---|---|---|---|
| Unidades, cursos, habilitações, semestres (`ins_unidades`, `ins_cursos`, `ins_habilitacoes`, `ins_periodos_letivos`) | `ins` | `INS.*.SALVAR` (perfil ADMINISTRADOR de `ins`); migração | todos os módulos de domínio e `pes` por chave estrangeira; páginas por `INS.CADASTROS.CONSULTAR` |
| Serviços e janelas (`ins_servicos`, `ins_janelas`) | `ins` | `INS.SERVICO.SALVAR`, `INS.JANELA.SALVAR` | envio dos pedidos (o tipo acha o serviço pelo seu módulo, INS-R06); `sol_solicitacoes.janela_id` (prazo, SOL-R04); Portal do Aluno (`INS.SERVICOS.CONSULTAR`) |
| Pessoas, e-mails e vínculos (`pes_*`) | `pes` | `PES.*`; a decisão de identificação (`SOL.IDENTIFICACAO.DECIDIR`) cria pessoa ou troca e-mail chamando o serviço de `pes`; migração | todos os módulos por `pessoa_id`; `ace` (vinculação da conta pelo e-mail, ACE-R07); `int` (destinatários) |
| Contas, sessões e atribuições (`ace_identidades`, `ace_sessoes`, `ace_atribuicoes`) | `ace` | `ACE.SESSAO.*`, `ACE.IDENTIDADE.*`, `ACE.ATRIBUICAO.*` | Worker (autorização em toda operação); `aud` (ator e sessão); `sol` e `col` (conta que enviou); `gh` (escopo da secretaria) |
| Catálogo de operações e perfis (`ace_operacoes`, `ace_perfis`, `ace_perfil_operacoes`) | `ace` | migration de DADOS_REFERENCIA de cada módulo ([MIGRACOES.md](MIGRACOES.md), seção 8) | Worker; `aud_eventos` (código da operação); documentação |
| Auditoria (`aud_eventos`, `aud_alteracoes`, `aud_selos`, `aud_ancoras`, `aud_navegacao`) | `aud` | o Worker, no mesmo batch de toda operação de alteração (AUD-R01); `AUD.SELO.GERAR`, `AUD.ANCORA.CRIAR` | perfis de `aud`; linha do tempo de uma entidade; `sol_eventos`, `gh_envios`, `rc_revisoes` e `dip_encaminhamentos` apontam o evento pela execução |
| Tarefas, mensagens e divergências (`int_*`) | `int` | os módulos pedem tarefa e mensagem ao serviço de `int` no batch do fato; o adaptador reserva e conclui (`INT.TAREFA.*`) | adaptador Apps Script; `doc` (fim da transferência), `sol_notificacoes`, `dip_comunicacoes`; painel técnico |
| Documentos e pastas (`doc_*`) | `doc` | `DOC.ARQUIVO.RECEBER`; a reação de `doc` à conclusão das tarefas de Drive que ele pediu, no mesmo batch de `INT.TAREFA.CONCLUIR` (ARQUITETURA, seção 4, R5); os módulos registram documentos pelo serviço de `doc` | `col_documentos`, `dip_processo_documentos`, `dip_analises_historico`; adaptador (destino das tarefas) |
| Solicitações (`sol_*`) | `sol` (supertipo) e o módulo do tipo (subtipo e estado) | a operação `*.PEDIDO.ENVIAR` de cada tipo compõe supertipo e subtipo no mesmo batch; o estado só muda pela operação do módulo dono do tipo | Portal do Aluno (`SOL.PROPRIAS.CONSULTAR`); contadores (`SOL.PENDENCIAS.CONSULTAR`, visão `sol_vw_pendencias`); fila de identificação (`pes`); `dip` (pedidos de colação) |
| Subtipos de pedido (`exc_*`, `trp_*`, `trt_pedidos`, `hab_*`, `col_*`) | o módulo do tipo | as operações do módulo | o próprio módulo; `dip` lê `col_pedidos` e `col_versoes` no encaminhamento |
| Disciplinas, currículos e ofertas (`ec_*`) | `ec` | `EC.IMPORTACAO.APLICAR` (campos do Júpiter), `EC.LISTA_UNIDADE.INCLUIR`, `EC.DISCIPLINA.*` (ficha e troca de código), `EC.DISCIPLINAS.MARCAR` | `exc_itens`, `trp_itens`, `gh_linhas`, `rc_*` por chave; formulários (`EC.CATALOGO.CONSULTAR`); visão `ec_vw_disciplinas_efetivas` e serviço da oferta efetiva (EC-R06, EC-R07, EC-R14), lidos pelas telas da estrutura e pela prévia do envio da grade |
| Conjuntos de regras (`rc_*`) | `rc` | `RC.CONJUNTO.*` | contagem de créditos (`RC.CONTAGEM.CONSULTAR`, só ATIVO); análise de histórico (`dip_analises_historico.conjunto_id`) |
| Processo de diploma (`dip_*`) | `dip` | `DIP.*`; o encaminhamento da colação (`DIP.ENCAMINHAMENTO.EXECUTAR`) lê `col` e escreve em `dip` | Gerenciador de Diplomas; Portal do Aluno (andamento) |
| Grade (`gh_*`) | `gh` | `GH.ENVIO.*` (perfis ADMINISTRADOR de `gh` e de `ec`); `GH.LINHA.SALVAR` (secretarias, dentro do escopo); `GH.ESCOPO.SALVAR` | página pública (`GH.GRADE.CONSULTAR`); telas das secretarias e da equipe |
| Migração (`mig_*`) | `mig` | `MIG.*`, só no pacote P5 | conferência e aceite da migração; investigação de divergências |
| Registro de módulos e migrations, marca da execução (`sis_*`) | `sis` | migrations; o Worker (marca da unidade de trabalho) | Worker; ferramenta de conferência |

As permissões entre módulos (perfil de um módulo que inclui operação de outro) são três e estão em [AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 3: Pessoas decide a fila de identificação de `sol`, os perfis de Diplomas abrem os pedidos de colação, e o administrador da Estrutura Curricular envia a estrutura para a grade. Uma quarta exige o mesmo registro no contrato dos dois módulos ([contratos/README.md](contratos/README.md)).

## 3. Dependências entre módulos

Contagem de chaves estrangeiras entre módulos em 12/11/2026, gerada do DDL. "Dependem dele" é o que importa ao mudar um módulo: são os que quebram se uma chave ou coluna publicada mudar.

| Módulo | Camada | Dependem dele (número de chaves) | Depende de |
|---|---|---|---|
| `ins` | núcleo | `ec` (6), `dip` (3), `gh` (3), `pes` (2), `ace` (2), `sol` (2), `col` (2), `rc` (1), `exc` (1), `hab` (1) | `sis` |
| `pes` | núcleo | `dip` (8), `sol` (6), `ec` (5), `ace` (4), `gh` (4), `doc` (3), `mig` (3), `int` (2), `rc` (2), `aud` (1), `exc` (1) | `ins` |
| `ace` | núcleo | `aud` (4), `sol` (1), `col` (1), `gh` (1) | `ins`, `pes`, `sis` |
| `sis` | transversal | `int` (3), `ace` (2), `ins`, `aud`, `doc`, `sol`, `mig` (1 cada) | nenhum |
| `aud` | transversal | `sol`, `rc`, `dip`, `gh` (1 cada, pela execução) | `ace`, `pes`, `int`, `sis` |
| `int` | transversal | `aud`, `sol`, `dip` (1 cada) | `pes`, `sis` |
| `doc` | transversal | `col` (3), `dip` (2) | `pes`, `sis` |
| `sol` | transversal | `exc`, `trp`, `trt`, `hab`, `col` (1 cada, pelo subtipo) | `ins`, `pes`, `ace`, `aud`, `int`, `sis` |
| `mig` | transversal | nenhum | `pes`, `sis` |
| `ec` | domínio | `rc` (2), `exc`, `trp`, `gh` (1 cada) | `ins`, `pes` |
| `rc` | domínio | `dip` (1) | `ec`, `ins`, `pes`, `aud` |
| `col` | domínio | `dip` (2) | `sol`, `doc`, `ins`, `ace` |
| `exc`, `trp`, `trt`, `hab`, `dip`, `gh` | domínio | nenhum | ver [diagramas/modulos.md](diagramas/modulos.md) |

Leitura rápida:

- `pes` e `ins` são o que todo o resto usa. Mudança de contrato neles é a mais cara e segue sempre expansão e contração ([MIGRACOES.md](MIGRACOES.md), seção 5).
- `sol` é usado pelos cinco tipos de pedido só pela chave composta do subtipo. Acrescentar um tipo não muda `sol` (cenário C8a); mudar uma coluna do supertipo afeta os cinco.
- `ec` é o domínio de que mais domínios dependem (`rc`, `exc`, `trp` e `gh`, pela disciplina e pelo currículo); `col` e `rc` só são usados por `dip`. Por isso o cadastro de disciplinas tem contrato publicado e o identificador permanente (EC-R01).
- `exc`, `trp`, `trt`, `hab`, `dip` e `gh` são folhas: nada depende deles. Mudar um deles só afeta o próprio módulo, a página dele e, se for o caso, a cópia de transição para a planilha (seção 2.1).
- `mig` também é folha: nenhum módulo depende da linhagem da migração. Ela continua no banco como prova de origem de cada registro migrado ([ESTRATEGIA_MIGRACAO_LEGADO.md](ESTRATEGIA_MIGRACAO_LEGADO.md), seção 8).

## 4. Análise de impacto

### 4.1 A cadeia

O mandato (seção 12.2) pede que um agente consiga descobrir quem é afetado por uma mudança, pela cadeia `MÓDULO → REGRA → OPERAÇÃO → TABELA → RELACIONAMENTO → CONSUMIDOR`. Cada elo tem um lugar fixo:

| Elo | Onde está | Como achar |
|---|---|---|
| Módulo | `sis_modulos` (camada, domínio, versão do contrato, documentação) e o README do domínio | `ddl.mjs impacto <módulo>` |
| Regra | registro por domínio do [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 5, com as colunas "Operações" e "Tabelas"; anotações do DDL que citam o ID | `ddl.mjs impacto <XXX-Rnn>`; `grep -rn XXX-Rnn docs/banco` |
| Operação | `ace_operacoes` (natureza, exigência, criticidade, leitura restrita) e `ace_perfil_operacoes` (quem pode) | `ddl.mjs impacto <MODULO.OBJETO.ACAO>` |
| Tabela | DDL anotado: `@alteracao` (quem escreve) e `@consumidores` (quem lê) | `ddl.mjs impacto <tabela>` |
| Relacionamento | chaves estrangeiras que saem e que chegam; visões e gatilhos que citam a tabela; as seis referências polimórficas ([MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.9) | `ddl.mjs impacto <tabela>`; seção "Dependências entre módulos" do dicionário |
| Consumidor | `@consumidores`; o contrato do módulo ([contratos/README.md](contratos/README.md)); as páginas dos dois portais; o adaptador (campos do `payload` de cada tipo de tarefa); a cópia de transição para a planilha, enquanto existir | `ddl.mjs impacto`, mais a leitura do contrato e do README do domínio |

`ddl.mjs impacto` só lê o DDL, o registro de regras e a documentação. Ele não decide se a mudança é segura: ele lista o que precisa ser lido. O que ele não vê, e por isso precisa de leitura humana, é o código das páginas e do adaptador, que ainda não existe, e os consumidores externos (planilhas de transição, legado).

### 4.2 Procedimento

1. **Comece pelo alvo da mudança** (tabela, coluna, regra ou operação) e rode `node --no-warnings docs/banco/ferramentas/ddl.mjs impacto <alvo>`.
2. **Para cada chave que chega**, abra o módulo de origem: se a mudança tira, renomeia ou muda o significado de uma coluna referenciada, é contração e exige expansão antes ([MIGRACOES.md](MIGRACOES.md), seção 5); se a tabela é reconstruída, siga o procedimento da seção 6 de MIGRACOES.
3. **Para cada operação listada**, confira se a regra muda o que ela aceita ou recusa. Se muda, o contrato do módulo sobe de versão ([GOVERNANCA.md](GOVERNANCA.md), seção 4), e os perfis de outros módulos que incluem a operação também são afetados.
4. **Para cada consumidor declarado**, confira se ele lê a coluna ou o valor que muda. Consumidor fora do banco (página, adaptador, cópia de transição) precisa de leitura do código ou do contrato.
5. **Para as referências polimórficas**, lembre que o nome da tabela fica gravado na auditoria para sempre: tabela não se renomeia ([MIGRACOES.md](MIGRACOES.md), seção 5).
6. **Registre o resultado no PR**, na forma da seção 4.3, com a saída da ferramenta.

### 4.3 Exemplo: mudar o que conta como pendência

Pergunta hipotética, só para mostrar o procedimento (nenhuma decisão foi tomada): o pedido de colação com identificação pendente (estado `AGUARDANDO_IDENTIFICACAO`) deveria deixar de contar como pendência da equipe de Diplomas, porque já aparece na fila de identificação do Gerenciador de Pessoas. O que mudaria?

| Elo | Resultado |
|---|---|
| Módulo | `sol`, dono da tabela `sol_estados` e do critério de pendência; `col`, que fornece as linhas do tipo COL |
| Regra | SOL-R07 (pendência = `requer_acao_equipe = 1`, critério único para todos os tipos, DP-14) |
| Operação | `SOL.PENDENCIAS.CONSULTAR` passa a contar diferente; `SOL.IDENTIFICACAO.FILA_CONSULTAR` não muda, porque a fila é pelo estado da identificação, não pela pendência |
| Tabela | uma linha de `sol_estados` (COL, `AGUARDANDO_IDENTIFICACAO`) passa `requer_acao_equipe` de 1 para 0, por migration de DADOS_REFERENCIA |
| Relacionamento | nenhum: nenhuma chave muda, e a visão `sol_vw_pendencias` passa a refletir a mudança sozinha |
| Consumidor | contador do Painel da equipe; o Portal do Aluno não muda, porque o rótulo público continua "Cadastro em conferência"; no legado, enquanto houver transição, o Painel dos servidores continua contando pelo próprio critério (seção 2.1), e a diferença precisa ser avisada à equipe |

Conclusão do exemplo: mudança de dado de referência, com o contrato de `sol` em versão de correção (o significado de pendência continua o da coluna) e sem migration de esquema. É o caso que o desenho de estados como linhas quer tornar barato ([ARQUITETURA.md](ARQUITETURA.md), seção 5).

### 4.4 Mudanças que sempre exigem análise completa

- Qualquer mudança em `pes_*`, `ins_*` ou `ace_*` (núcleo).
- Coluna do supertipo `sol_solicitacoes`.
- Identificador ou código de disciplina (`ec_disciplinas`, EC-R01 a EC-R03).
- Tabela referenciada por outro módulo, se for reconstruída.
- Operação que outro módulo inclui num perfil (seção 2.2).
- Tipo de tarefa do adaptador (`int_tipos_tarefa`), porque o adaptador é outro programa, publicado separadamente ([INTEGRACOES_GOOGLE.md](INTEGRACOES_GOOGLE.md), seção 4).
