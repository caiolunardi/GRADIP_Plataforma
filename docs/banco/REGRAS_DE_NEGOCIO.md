# Registro de regras de negócio

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Este registro reúne as regras que o banco e a futura API precisam respeitar, cada uma com ID estável, procedência e confiança. Nenhuma regra foi inventada (princípio P11): o que não tem fonte é lacuna ou decisão pendente, numerada em [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md). A ferramenta de conferência recusa um ID de regra citado no DDL ou na documentação que não esteja definido aqui.
>
> **Revisão de 16/11/2026 (mandato 04 da P0).** A decisão D-039 do repositório escolheu esta proposta como base da implementação, depois da revisão independente do confronto das três propostas; o estado de cada regra continua o da sua linha. A correção CL-4 do confronto mudou a confiança de `EXC-R07` para Indiciária (seção 5.8) e a de `AUD-R04` para Parcial, com o escopo delimitado (seção 5.4). A `ACE-R09` passou a decidida pela DN-1 da mesma decisão (seção 4).

## 1. Padrão de documentação

Toda regra tem uma linha no registro por domínio (seção 5). Regras críticas, cuja falha causa dano difícil de desfazer, têm também ficha completa (seção 4), com os campos exigidos pelo mandato (seção 6.2):

| Campo | O que registrar |
|---|---|
| ID | `XXX-Rnn`, com o prefixo do módulo; nunca reaproveitado |
| Nome | frase curta |
| Objetivo administrativo | por que a regra existe para o Serviço de Graduação |
| Domínio | módulo dono |
| Fonte | documento ou código do legado (seção 2), decisão registrada com data ou mandato |
| Condições de aplicação | quando vale |
| Entradas | dados que a regra lê |
| Validações | o que é conferido |
| Resultado esperado | o que acontece quando passa |
| Efeitos colaterais | o que mais muda (linha do tempo, tarefa, auditoria) |
| Estados e transições | estados envolvidos |
| Exceções | quando não vale |
| Mensagens de erro | códigos de recusa (os do legado, quando existem) |
| Entidades afetadas | tabelas |
| Operações | `MODULO.OBJETO.ACAO` |
| Testes | cenário da ferramenta (C1 a C13), restrição do DDL ou pacote em que o teste será escrito |
| Estado de aprovação | vigente no legado, decidida e não implementada, proposta ou pendente |
| Histórico | mudanças da regra, com data |

**Classes.** RA: regra administrativa com fonte normativa. DR: decisão registrada do responsável, com data. CI: comportamento implementado no legado sem fonte normativa conhecida. DH: depende de decisão humana (vira DP-nn). IP: invariante da plataforma proposto nesta rodada. As classes PT (problema técnico) e RP (risco potencial) do legado não são regras: vão para [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md).

**Confiança.** Confirmado: visto no código ou em decisão registrada. Documentado: escrito na documentação do legado, sem conferência no código nesta rodada. Relatado: dito pelo responsável, sem registro escrito. Proposto: criado nesta rodada e pendente de aprovação. Desconhecido: a regra existe, mas o conteúdo não é conhecido. Indiciária: o comportamento foi inferido da ausência de uma condição no código examinado, o que não prova que nenhuma outra camada o limite; o teste do pacote indicado e a confirmação com o setor fecham a regra. Parcial: a equivalência ao legado vale só no escopo escrito na linha; o que fica fora dele é diferença deliberada, ligada a uma decisão pendente e ao teste que confere a decisão tomada.

Uma regra CI é o que o legado faz, não necessariamente o que deve ser feito. Ela só muda por decisão humana registrada (princípio P11).

## 2. Fontes citadas

Repositório legado `Sistemas_IPUSP_GoogleScript`, main `a08959c` (11/11/2026), lido sem alteração.

| Código | Fonte |
|---|---|
| F01 | `docs/ARQUITETURA_GERAL.md` (ID_INDEX, PERIODOS, contadores do Painel) |
| F02 | `sistemas/painel-servidores/src/ConfigFormulariosCore.gs`, `ConfigFormularioColacaoGrau.gs`, `ConfigFormularioExclusaoDisciplinas.gs` (planilha PERIODOS) |
| F03 | `docs/sistemas/busca-alunos/` (README, DADOS_E_SEGURANCA, FILA_CADASTRO) e `sistemas/busca-alunos/src/PessoasAcesso.gs`, `PessoasFilaCadastro.gs` |
| F04 | `docs/auditoria/README.md`, `docs/auditoria/MODELO.md`, `shared/auditoria/Auditoria.gs` |
| F05 | `docs/seguranca/CLASSIFICACAO_DE_DADOS.md`, `docs/seguranca/LGPD_E_PRIVACIDADE.md` |
| F06 | `docs/sistemas/exclusao-disciplinas/README.md`, `sistemas/exclusao-disciplinas/formulario/src/Codigo.gs` |
| F07 | `docs/sistemas/trancamento-parcial/README.md`, `sistemas/trancamento-parcial/formulario/src/Codigo.gs` |
| F08 | `docs/sistemas/trancamento-total/README.md`, `DADOS_E_SEGURANCA_GERENCIADOR.md`, `sistemas/trancamento-total/` (formulário e gerenciador) |
| F09 | `docs/sistemas/abertura-habilitacoes/` (REGRAS_E_CONTRATOS, INVENTARIO_LEGADO, VERSOES_E_DECISOES, AUDITORIA, MODELO_DE_DADOS) e `sistemas/abertura-habilitacoes/` |
| F10 | `docs/sistemas/pedido-colacao-grau/` (FLUXOS_E_REGRAS, DECISOES, MODELO_DE_DADOS, RECEBIMENTO_2_0, CONTRATO_INTEGRACAO) e `sistemas/pedido-colacao-grau/src/` |
| F11 | `docs/sistemas/emissao-diplomas/` (README, ENCAMINHADOR_COLACAO, REVISAO_4.0.1) e `sistemas/emissao-diplomas/src/` (DiplomasEncaminhador.gs, HistoricoConfig.gs, HistoricoMotor.gs) |
| F12 | `docs/sistemas/estrutura-curricular/` (BASE_DISCIPLINAS, CONTRATOS_E_FLUXOS, MODELO_DE_DADOS, REGRAS, ARQUITETURA, README) e `sistemas/estrutura-curricular/src/` (EnvioGrade.gs, BaseDisciplinas.gs, Importacao.gs, Gravacao.gs, Preparacao.gs, Acesso.gs, AuditoriaGrade.gs, PainelAuditoria.html) |
| F13 | `sistemas/painel-servidores/src/ConfigRegrasCurriculares.gs`, `ConfigRegrasCurricularesValidacao.gs`, `ConfigRegrasCurricularesRepository.gs`, `docs/sistemas/painel-solicitacoes/CONTAGEM_DE_CREDITOS.md` |
| F14 | `docs/sistemas/planilha-grade-secretarias/README.md`, `sistemas/estrutura-curricular/planilha-grade/Validacoes.gs`, `Protecao.gs` |
| F15 | `docs/sistemas/grade-horaria-visual/README.md`, `DADOS_E_SEGURANCA.md` |
| F16 | `docs/arquitetura/GUIA_DE_MIGRACAO_TECNOLOGICA.md` |
| F17 | `docs/sistemas/painel-servidores/README.md`, `docs/sistemas/painel-solicitacoes/README.md` |
| PLAT | repositório GRADIP_Plataforma: `Contexto/DECISOES.md` (D-013), o mandato de arquitetura de dados de 12/11/2026, o mandato 01 da P0 do banco (15/11/2026), que corrige o achado B-01 da auditoria independente, e o mandato 02 da P0 (15/11/2026), que corrige o resíduo dele apontado pela reauditoria; a decisão D-039 (16/11/2026), que escolhe a base e decide a DN-1, e o mandato 04 da P0 (16/11/2026), que aplica a correção CL-4 |

**Testes.** C1 a C13: cenários da ferramenta (`ddl.mjs conferir`), já executados com dados fictícios. DDL: restrição do esquema, carregada e conferida pela ferramenta. P2 a P5: pacote do [PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md) em que o teste será escrito (P2, operações e unidade de trabalho; P3, acesso e adaptador; P4, módulo e páginas; P5, migração); ainda não existe.

## 3. Rastreabilidade

A cadeia exigida pelo mandato é `REGRA → OPERAÇÃO → ENTIDADES/TABELAS → MIGRATION → TESTES`. Ela é mantida assim:

| Elo | Onde fica | Conferência |
|---|---|---|
| Regra → operação | coluna "Operações" do registro; descrição da operação em `ace_operacoes` cita o ID | revisão |
| Regra → tabela | coluna "Tabelas"; a anotação da tabela ou da coluna cita o ID | `ddl.mjs conferir` recusa ID citado e não definido |
| Tabela → migration | cabeçalho `Futura migration` do arquivo do DDL; `sis_migracoes_registro.regras` na migration real | dicionário gerado |
| Regra → teste | coluna "Testes" | pacote P2: cada teste de operação cita o ID da regra no nome |

Exemplo completo: **SOL-R03** → `COL.PEDIDO.ENVIAR` (e os demais `*.PEDIDO.ENVIAR`) → `sol_solicitacoes.chave_envio` (`UNIQUE`) → `0008_sol_nucleo_solicitacoes.sql` → cenário C3b.

## 4. Fichas das regras críticas

### SOL-R03 — mesma chave de envio, mesmo pedido

| Campo | Conteúdo |
|---|---|
| Objetivo | o aluno nunca recebe dois protocolos por um envio só (clique duplo, rede que cai, página recarregada) |
| Domínio | `sol` |
| Fonte | F10 (Recebimento 2.0: "chave de envio" sorteada pela página; mesma conta retoma, outra conta é recusada); classe CI, confiança Confirmado |
| Condições | todo envio de pedido pelo portal |
| Entradas | `chave_envio` da página, conta da sessão, conteúdo do pedido |
| Validações | a chave tem 8 a 64 caracteres; se já existe pedido com a chave, ele é da mesma conta |
| Resultado | primeira chegada: pedido criado e protocolo emitido; repetição da mesma conta: devolve o mesmo pedido e protocolo, sem gravar nada; outra conta: recusa |
| Efeitos colaterais | na primeira chegada, evento de auditoria, linha do tempo RECEBIDA, tarefa de recibo |
| Estados | estado inicial do tipo (ou AGUARDANDO_IDENTIFICACAO na colação sem cadastro confirmado) |
| Exceções | pedido migrado recebe chave derivada da linha de origem (nunca colide com chave da página) |
| Mensagens | recusa para outra conta: RECUSADO `CHAVE_EM_USO`, com evento de auditoria e sem devolver pedido nem protocolo (P2, rodada 048; o legado recusa sem código próprio); a mesma conta com outro conteúdo: RECUSADO `CHAVE_ENVIO_DIVERGENTE` (I-1) |
| Entidades | `sol_solicitacoes`, `sol_sequencias_protocolo`, `aud_eventos`, `sol_eventos`, `int_tarefas` |
| Operações | `COL.PEDIDO.ENVIAR`, `EXC.PEDIDO.ENVIAR`, `TRP.PEDIDO.ENVIAR`, `TRT.PEDIDO.ENVIAR`, `HAB.PEDIDO.ENVIAR` |
| Testes | C3b (reenvio recusado sem consumir número); P2: repetição da mesma conta devolve o mesmo protocolo; outra conta é recusada (`SOL-R03 rodada 048`, em sequência e em corrida) |
| Estado | vigente no legado (colação 2.0, não implantada); proposta para todos os tipos |
| Histórico | 12/11/2026: registrada (rodada 1) |

### COL-R02 — correção só com prazo aberto e conferência não iniciada

| Campo | Conteúdo |
|---|---|
| Objetivo | o aluno corrige o próprio pedido enquanto a equipe ainda não começou a conferir; depois disso, a correção não pode mudar o que a equipe já conferiu |
| Domínio | `col`; a marca de conferência iniciada é gravada por `dip` (DIP-R02) |
| Fonte | F10 (decisão D3 do plano v2 da colação) e F11 (encaminhador 4.1.0); classe DR, confiança Confirmado |
| Condições | pedido ativo da conta na colação, com janela aberta |
| Entradas | pedido, com a marca `conferencia_iniciada_em`; janela do serviço |
| Validações | instante do servidor dentro da janela; `col_pedidos.conferencia_iniciada_em` vazia, porque a primeira linha da etapa DADOS_PESSOAIS do processo de diploma a preenche no mesmo batch (DIP-R02; [ARQUITETURA.md](ARQUITETURA.md), seção 4, R5); a correção muda pelo menos um campo (COL-R03) |
| Resultado | nova versão em `col_versoes`; o pedido continua com o mesmo protocolo |
| Efeitos colaterais | linha do tempo CORRIGIDA; documentos não trocados ficam como REUTILIZADO (DOC-R02); publica o fato `col.VERSAO_RECEBIDA`, e o novo encaminhamento (COL-R09) é a reação de `dip` (DP-19) ou a operação do administrador |
| Estados | não muda o estado; se a conferência começou entre a correção e o encaminhamento, a correção fica retida (COL-R14) |
| Exceções | nenhuma |
| Mensagens | `PRAZO_ENCERRADO`, `CONFERENCIA_INICIADA`, `SEM_ALTERACAO` (propostas; o legado mostra mensagens de texto) |
| Entidades | `col_pedidos` (marca), `col_versoes`, `col_versao_habilitacoes`, `col_documentos`, `sol_eventos` |
| Operações | `COL.PEDIDO.CORRIGIR`; a marca vem de `DIP.ETAPA.SALVAR` |
| Testes | C11c (a guarda lê só `col_pedidos`); P2 |
| Estado | vigente no legado (colação 2.0 e encaminhador 4.1.0, no main desde 11/11/2026, não implantados) |
| Histórico | 12/11/2026: registrada; na revisão da mesma rodada, a conferência passou a ser lida da marca em `col_pedidos`, gravada por `dip`, em vez de `col` ler a tabela de etapas de `dip` (o ciclo `col → dip → col` contrariava as regras R2 e R5) |

### COL-R11 — um processo de diploma por pessoa e colação

| Campo | Conteúdo |
|---|---|
| Objetivo | evitar dois registros da mesma pessoa na mesma colação, que no legado levou a pasta e dados errados (revisão 4.0.1) |
| Domínio | `dip` |
| Fonte | F11 (REVISAO_4.0.1: `adicionarAluno` recusa duplicata); classe DR, confiança Confirmado |
| Condições | criação de processo (manual ou por encaminhamento) |
| Entradas | pessoa, colação |
| Validações | não existe processo não cancelado da pessoa na colação |
| Resultado | processo criado; ou recusa |
| Efeitos colaterais | nenhum na recusa, além do evento de auditoria |
| Estados | processo cancelado não conta |
| Exceções | nenhuma |
| Mensagens | `DUPLICIDADE_DIPLOMAS` (código do legado) |
| Entidades | `dip_processos` (índice único parcial `dip_processos_pessoa_colacao`) |
| Operações | `DIP.PROCESSO.ADICIONAR`, `DIP.ENCAMINHAMENTO.EXECUTAR` |
| Testes | DDL; P2 |
| Estado | vigente no legado (4.0.1, no main, não implantada) |
| Histórico | 12/11/2026: registrada |

### EXC-R05 — pedido de exclusão pendente enquanto alguma disciplina falta

| Campo | Conteúdo |
|---|---|
| Objetivo | a equipe vê o pedido como pendente até tratar todas as disciplinas pedidas |
| Domínio | `exc` |
| Fonte | F06 (critério do formulário, igual ao do Painel dos servidores: pendente se alguma linha do pedido não tem "conclu" na coluna T); classe CI, confiança Confirmado |
| Condições | pedidos de exclusão |
| Entradas | situação de cada item |
| Validações | ao decidir um item, conferir se ainda há item pendente |
| Resultado | a última disciplina decidida (excluída ou indeferida, EXC-R12) passa o pedido a CONCLUIDO no mesmo batch |
| Efeitos colaterais | linha do tempo; evento de auditoria por item |
| Estados | PENDENTE → CONCLUIDO; volta a PENDENTE só pela correção de uma disciplina (EXC-R13) |
| Exceções | pedidos antigos sem Pedido ID: uma linha por pedido (regra de migração) |
| Mensagens | `ITEM_JA_DECIDIDO`, `VERSAO_SUPERADA` |
| Entidades | `exc_itens`, `sol_solicitacoes`, `sol_eventos` |
| Operações | `EXC.ITEM.DECIDIR`, `EXC.ITEM.REABRIR` |
| Testes | P2 |
| Estado | vigente no legado |
| Histórico | 12/11/2026: registrada |

### GH-R02 — conflito de horário com obrigatória

| Campo | Conteúdo |
|---|---|
| Objetivo | o aluno conseguir cursar as obrigatórias do seu semestre ideal: uma eletiva ou livre não pode cair no mesmo horário |
| Domínio | `gh` |
| Fonte | F14 (`Validacoes.gs` da planilha das secretarias, versão 1.1); classe CI, confiança Confirmado |
| Condições | gravação de dia ou horário numa linha Eletiva ou Livre da grade atual |
| Entradas | tipo, semestre ideal, dia, início e fim da linha e das obrigatórias do mesmo semestre ideal |
| Validações | sobreposição de intervalo no mesmo dia; encostar (fim de uma = início da outra) não é conflito |
| Resultado | no legado, nota na célula e apaga dia e início; na plataforma, a gravação é recusada com a disciplina obrigatória em conflito |
| Efeitos colaterais | evento de auditoria RECUSADO |
| Estados | não se aplica |
| Exceções | obrigatórias entre si e optativas entre si não são conferidas (GH-R03) |
| Mensagens | `CONFLITO_COM_OBRIGATORIA` (proposta) |
| Entidades | `gh_linhas` |
| Operações | `GH.LINHA.SALVAR` |
| Testes | P2 |
| Estado | vigente no legado (validação na planilha; a colagem no Google estava pendente em 20/10/2026) |
| Histórico | 12/11/2026: registrada |

### AUD-R01 — sem auditoria, sem alteração

| Campo | Conteúdo |
|---|---|
| Objetivo | toda alteração ter registro de quem, quando, o quê e com que resultado |
| Domínio | `aud` |
| Fonte | F04 (decisão 1 de 20/10/2026: alteração recusada se a auditoria não abre); classe DR, confiança Confirmado |
| Condições | toda operação de natureza ALTERACAO |
| Entradas | a operação inteira |
| Validações | o evento de auditoria é instrução do mesmo batch da alteração |
| Resultado | ou alteração e auditoria, ou nenhuma das duas |
| Efeitos colaterais | o selo é calculado depois, por rotina (AUD-R03) |
| Estados | não se aplica |
| Exceções | nenhuma; manutenção direta também gera evento (canal MANUTENCAO) |
| Mensagens | falha do batch: `FALHA` (o Worker responde erro e nada foi gravado) |
| Entidades | `aud_eventos`, `aud_alteracoes`, `sis_execucoes_em_curso` |
| Operações | todas as de alteração |
| Testes | C1a a C1d; portão G-D1-01 no D1 |
| Estado | vigente no legado de forma não atômica; proposta atômica |
| Histórico | 12/11/2026: registrada |

### ACE-R09 — autorização válida dentro da escrita

| Campo | Conteúdo |
|---|---|
| Objetivo | quem perdeu o acesso não altera mais nada, mesmo com a tela ainda aberta e mesmo que a conferência feita antes da revogação tenha passado |
| Domínio | `ace`, aplicada pela unidade de trabalho (`sis`) |
| Fonte | PLAT: achado B-01 da auditoria independente da P0, mandato 01 da P0 e mandato 02 da P0, depois da reauditoria (15/11/2026); decidida pelo responsável na D-039 (16/11/2026, DN-1: atribuição e sessão válidas no instante de decisão do banco, dentro da unidade de trabalho); classe DR, confiança Confirmado |
| Condições | toda operação de alteração das classes que escrevem (PERFIL, CONTA_INSTITUCIONAL, SISTEMA) |
| Entradas | sessão e conta conferidas pelo Worker; atribuição achada pela checagem prévia; o instante da decisão, lido do relógio do banco pela primeira instrução do batch (a hora do Worker só serve à checagem prévia); o recurso da operação |
| Validações | conta não bloqueada; atribuição da pessoa (ou unidade) dona da conta, não revogada e vigente no instante da decisão (início inclusivo, fim exclusivo); perfil ativo com a operação; operação ativa; escopo do módulo; sessão aberta e não expirada no instante da decisão (expiração exclusiva); na conta institucional, a titularidade; no adaptador, cliente e reserva ([AUTENTICACAO_E_PERMISSOES.md](AUTENTICACAO_E_PERMISSOES.md), seção 3.1) |
| Resultado | a guarda da unidade de trabalho só admite a marca com todas as condições verdadeiras no estado da transação que grava e no instante da decisão; sem a marca admitida, nada do batch é gravado; a classificação e a recusa usam o mesmo instante |
| Efeitos colaterais | na recusa, um evento `ACE.ACESSO.NEGAR` com o motivo, a operação e a chave pedidas e o instante da decisão, num segundo batch; nenhuma alteração, linha do tempo, evento de sucesso, tarefa ou mensagem |
| Estados | não muda estado de negócio |
| Exceções | operação PUBLICO não escreve; a manutenção direta no banco, fora da API, segue o procedimento próprio, com o canal MANUTENCAO ([GOVERNANCA.md](GOVERNANCA.md), seção 6) |
| Mensagens | NEGADO, com CONTA_BLOQUEADA, OPERACAO_DIVERGENTE_DO_CATALOGO (rodada 048), ATRIBUICAO_DE_OUTRA_CONTA, ATRIBUICAO_REVOGADA, ATRIBUICAO_FORA_DA_VIGENCIA, PERFIL_SEM_OPERACAO, FORA_DO_ESCOPO, OPERACAO_INATIVA ou SESSAO_INVALIDA (códigos propostos) |
| Entidades | `sis_execucoes_em_curso`, `ace_sessoes`, `ace_identidades`, `ace_atribuicoes`, `ace_perfis`, `ace_perfil_operacoes`, `ace_operacoes`, `aud_eventos` |
| Operações | todas as de alteração |
| Testes | C12a a C12l, C13a a C13h e C3c, no SQLite local; portão G-D1-01 no D1; pacotes P2 e P3 |
| Estado | decidida (D-039, DN-1), não implementada |
| Histórico | 15/11/2026: registrada (mandato 01 da P0); revista no mesmo dia (mandato 02 da P0): vigência e sessão no instante da decisão, pelo relógio do banco; 16/11/2026: decidida pelo responsável (D-039, DN-1), sem mudança de conteúdo (mandato 04 da P0) |

## 5. Registro por domínio

### 5.1 Institucional (`ins`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| INS-R01 | Semestre no formato AAAAS; "AAAA/S" só é aceito na leitura da migração | F02, F10 | CI | Documentado | vigente (formato) | INS.PERIODO.SALVAR | ins_periodos_letivos | DDL |
| INS-R02 | Janela inclusiva nas duas pontas, com precisão de minuto (agora ≥ abertura e agora ≤ fechamento) | F02 | CI | Confirmado | vigente | INS.SERVICOS.CONSULTAR, *.PEDIDO.ENVIAR | ins_janelas | P2 |
| INS-R03 | Uma janela por serviço e semestre | PLAT | IP | Proposto | proposta | INS.JANELA.SALVAR | ins_janelas (índice único) | DDL |
| INS-R04 | Serviço CONTINUO fica aberto enquanto ativo; SAZONAL só aceita pedido dentro de uma janela | F02 | CI | Documentado | vigente | INS.SERVICOS.CONSULTAR, *.PEDIDO.ENVIAR | ins_servicos, ins_janelas | P2 |
| INS-R05 | Falha ao ler as janelas fecha o serviço (o Painel do aluno do legado abre) | F17 | IP | Proposto | proposta | INS.SERVICOS.CONSULTAR | ins_janelas | P2 |
| INS-R06 | Um módulo da plataforma atende no máximo um serviço, e o envio de um pedido acha a janela pelo serviço do módulo do tipo, como cada formulário do legado acha a sua linha da PERIODOS pelo texto; sem serviço ativo cadastrado no ambiente, o tipo não recebe pedido. Exceção explícita, ainda proposta: o módulo mix tem dois serviços (inclusão e exclusão de intercambistas), e o envio acha a janela pelo código do serviço, não pela do módulo | F01, F02, PLAT | IP | Proposto | proposta | INS.SERVICO.SALVAR, *.PEDIDO.ENVIAR | ins_servicos (índice único parcial, exceto mix) | C5d |

### 5.2 Pessoas (`pes`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| PES-R01 | Nº USP só com dígitos, até 15, único entre pessoas e opcional | F03, F10 | CI | Documentado | vigente (formato); unicidade proposta | PES.PESSOA.SALVAR, SOL.IDENTIFICACAO.DECIDIR | pes_pessoas | DDL |
| PES-R02 | E-mail em minúsculas; um endereço pertence a uma pessoa só; um principal por pessoa | F03 | IP | Proposto | proposta (DP-23) | PES.EMAIL.SALVAR | pes_emails | DDL |
| PES-R03 | "Mesma pessoa" = Nº USP e nome (alunos) ou nome e e-mail (docentes): usado para achar duplicidade e para vincular na migração, nunca como chave | F03 | CI | Confirmado | vigente | PES.PESSOA.SALVAR, SOL.IDENTIFICACAO.DECIDIR, MIG.LOTE.EXECUTAR | pes_pessoas, mig_divergencias | P5 |
| PES-R04 | Cadastro duplicado é incorporado ao que fica, nunca apagado | PLAT (princípio P9) | IP | Proposto | proposta | PES.PESSOA.INCORPORAR | pes_pessoas | P2 |
| PES-R05 | Nome não vazio, até 500 caracteres | F03 | CI | Confirmado | vigente | PES.PESSOA.SALVAR | pes_pessoas | DDL |
| PES-R06 | Ingresso como ano e semestre (AAAA/1 ou AAAA/2) | F03 | CI | Confirmado | vigente | PES.VINCULO.SALVAR | pes_vinculos_aluno | DDL |
| PES-R07 | Gênero gramatical M ou F, usado na concordância dos documentos | F03, F11 | CI | Confirmado | vigente; forma neutra é DP-04 | PES.PESSOA.SALVAR, DIP.DOCUMENTO.GERAR | pes_generos_gramaticais, pes_pessoas | DDL |
| PES-R08 | Só o módulo de Pessoas grava o cadastro; a decisão de identificação chama o serviço dele | F10 (PCG-DEC-008), F03 | DR | Confirmado | vigente | PES.*, SOL.IDENTIFICACAO.DECIDIR | pes_* | P2 (teste de arquitetura) |
| PES-R09 | Exportação da lista de pessoas (CSV ou PDF) traz o resultado inteiro dos filtros da tela (busca, vínculo, ano e semestre de ingresso), consultado de novo no servidor com o acesso atual, nunca uma lista montada no navegador; limite de 5.000 pessoas, acima dele a exportação é recusada e o filtro deve ser reduzido | Cronograma de migração, B3 (30/11/2026) | DR | Confirmado | implementada no B3 | PES.PESSOAS.EXPORTAR | pes_pessoas, pes_vinculos_aluno | P4 |
| PES-R10 | Mudar o setor ou o cargo de servidor ou docente na ficha encerra o vínculo naquele dia e abre outro, com início no mesmo dia (data de São Paulo). O anterior não é apagado. Completar campo vazio, ou corrigir no mesmo dia o que foi registrado no dia, não abre período; a correção do setor fica na trilha com antes e depois, e a do cargo só com a marca, porque é texto livre (DP-21). Acesso e alcance leem só o vínculo ativo, e os períodos encerrados só são devolvidos a quem alcança todos os setores | Decisão do responsável em 29/12/2026 (D-65 dos chamados) | DR | Confirmado | publicada em 29/12/2026 (PR #156) | PES.FICHA.SALVAR | pes_vinculos, aud_alteracoes | P2 |

### 5.3 Acesso (`ace`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| ACE-R01 | A identidade vem só da sessão autenticada no servidor; a página nunca diz quem é | F03, PLAT (D-013) | DR | Confirmado | vigente; D-013 | ACE.SESSAO.INICIAR | ace_identidades, ace_sessoes | P3 |
| ACE-R02 | Entram só contas Workspace de domínio permitido (`hd`) ou, pela D-048, contas `@gmail.com` admitidas pela equipe em `ace_admissoes`; as demais são recusadas | F06, F03, PLAT (D-013, D-048) | CI | Confirmado | vigente; ampliada pela D-048 (mandato 12, implementação a reauditar) | ACE.SESSAO.INICIAR, ACE.ADMISSAO.CONCEDER, ACE.ADMISSAO.REVOGAR | ace_identidades, ace_admissoes | P3, M12 |
| ACE-R03 | Acesso da equipe por lista explícita (LEITOR, ADMINISTRADOR); coringa, grupo, valor que não é e-mail ou perfil inválido não dão acesso; falha fechada | F03, F11 | CI | Confirmado | vigente | ACE.ATRIBUICAO.CONCEDER e toda operação de PERFIL | ace_atribuicoes, ace_perfis | P3 |
| ACE-R04 | No legado, e-mail repetido na lista fica com o menor perfil; na plataforma, um perfil vigente por pessoa e módulo | F03 | CI | Confirmado | substituída por unicidade (proposta) | ACE.ATRIBUICAO.CONCEDER | ace_atribuicoes | C5b, C5c |
| ACE-R05 | Autorização conferida no servidor em toda operação; esconder menu não é segurança | PLAT (mandato, seção 10; D-013), F17 | DR | Confirmado | decidida | todas | ace_perfil_operacoes | P3 |
| ACE-R06 | Revogar perfil encerra as sessões da pessoa no mesmo batch | PLAT | IP | Proposto | proposta | ACE.ATRIBUICAO.REVOGAR | ace_atribuicoes, ace_sessoes | P3 |
| ACE-R07 | Conta Google vinculada sozinha à pessoa só quando o e-mail verificado pertence a exatamente uma pessoa; senão, vinculação manual. Mandato 12 (recomendação do autor): só na rota Workspace, e a conta vinculada sozinha não usa operações de perfil até a equipe confirmar o vínculo; a conta Gmail nasce com o vínculo da admissão (MANUAL) e nunca vincula pelo e-mail | PLAT | IP | Proposto | proposta | ACE.SESSAO.INICIAR, ACE.IDENTIDADE.VINCULAR | ace_identidades, pes_emails, ace_admissoes | P3, M12 |
| ACE-R08 | Sem senha própria | PLAT (mandato, seção 10; D-013) | DR | Confirmado | decidida | — | nenhuma coluna de senha | revisão |
| ACE-R09 | A escrita só é admitida se a autorização (sessão, conta, atribuição, perfil, operação e escopo) vale no estado da transação que grava e no instante da decisão, lido do relógio do banco; a checagem prévia do Worker não basta | PLAT (achado B-01 da auditoria independente da P0 e reauditoria; D-039, DN-1) | DR | Confirmado | decidida (D-039, DN-1, 16/11/2026), não implementada | todas as de alteração | sis_execucoes_em_curso, ace_sessoes, ace_identidades, ace_atribuicoes | C12, C13, C3c |

### 5.4 Auditoria (`aud`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| AUD-R01 | Sem auditoria, sem alteração (ficha na seção 4) | F04 | DR | Confirmado | vigente, não atômica no legado | todas de alteração | aud_eventos | C1 |
| AUD-R02 | A auditoria só aceita inclusão | F04 | CI | Confirmado | vigente | — | aud_eventos, aud_alteracoes, aud_selos | C4a, C4b |
| AUD-R03 | Selo SHA-256 encadeado (sequência e hash), conferível de ponta a ponta | F04 | CI | Confirmado | vigente; adotado na plataforma pela DP-09 (D-045), formato `aud-selo/1` e âncora diária fora do D1 | AUD.SELO.GERAR, AUD.SELO.CONFERIR, AUD.ANCORA.CRIAR | aud_selos, aud_ancoras | P3 (`p3_auditoria`, `p3_adaptador`) |
| AUD-R04 | Nome, Nº USP e e-mail do aluno, como campos estruturados de identificação, não são copiados para `aud_alteracoes`: fica só a marca de que o campo mudou (`valor_omitido = 1`); valor N3 nunca é copiado. A equivalência ao legado vale só para esses campos; termos de busca e navegação (DP-10) e texto livre (DP-21) são diferenças deliberadas, decididas na D-045 (nota abaixo da tabela) | F04, F09 | CI | Parcial | vigente; DP-21 (D-045): antes e depois só de campo estruturado habilitado, N2 pessoal omitido até a DP-11 | todas de alteração | aud_alteracoes (valor_omitido) | P2; P3 (`DP-21` em `p3_auditoria`) |
| AUD-R05 | Texto de observação gravado antes e depois (decisão de 22/10/2026, Habilitações) | F09 | DR | Confirmado | substituída na plataforma pela DP-21 (D-045): o texto livre, inclusive nas observações de Habilitações, fica só com a marca da alteração (`valor_omitido = 1`); vale no legado até a virada | HAB.NOTA.ACRESCENTAR | aud_alteracoes | P3 (`DP-21`) |
| AUD-R06 | Navegação e termos de busca registrados ("tudo é registrado" no legado) | F04 | DH | Documentado | DP-10 (D-045): navegação por 30 dias com módulo, código e sessão; a busca registra ocorrência e quantidade, nunca o termo; a abertura da ficha fica na trilha administrativa | AUD.NAVEGACAO.REGISTRAR, AUD.NAVEGACAO.EXPURGAR | aud_navegacao | P3 (`DP-10` em `p3_auditoria`) |
| AUD-R07 | Nada é apagado automaticamente; prazo de guarda a validar | F04, F05 | DR | Confirmado | vigente; prazo é DP-11 | AUD.EXPURGO.EXECUTAR (desligada) | aud_alteracoes | C4c, C4d |
| AUD-R08 | Código de evento nunca é reaproveitado; operação descontinuada fica inativa | F04 | CI | Confirmado | vigente | — | ace_operacoes | revisão |
| AUD-R09 | Evento de navegação tem a identidade tirada da sessão, nunca da página | F04 | CI | Confirmado | vigente | AUD.NAVEGACAO.REGISTRAR | aud_navegacao | P3 |
| AUD-R10 | Só conta institucional com perfil abre a auditoria (decisão 5 do legado) | F04 | DR | Confirmado | vigente | AUD.EVENTOS.CONSULTAR | ace_perfis | P3 |

**Escopo de `AUD-R04` (16/11/2026, mandato 04 da P0, correção CL-4).** A confiança passou de Confirmado para Parcial, como pedem o achado N-01 e a condição C3 do [parecer da P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md) e a [seção 5 do `FIDELIDADE_LEGADO.md`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/FIDELIDADE_LEGADO.md#5-força-da-evidência-e-escopo-exc-r07-e-aud-r04) do confronto das propostas (PR #18 @ `eef7ec7`). A fonte é `docs/sistemas/abertura-habilitacoes/AUDITORIA.md` @ `a08959c` (F09). Na L28, o pedido é identificado pelo Registro ID, e nome, Nº USP e e-mail do aluno não são copiados para a auditoria, com duas exceções confirmadas pelo responsável. Nas L55–64 estão as quatro escolhas confirmadas em 22/10/2026:

| Escolha do legado | Na proposta | Decisão e teste |
|---|---|---|
| 1. Os termos de busca (histórico, filtro de pendentes, ajuda) são gravados e podem ser um nome ou um Nº USP | diferença deliberada: a recomendação é registrar que houve busca e quantos resultados vieram, sem o termo | DP-10 (D-045): ocorrência e contagem, sem o termo; teste `DP-10` do P3 |
| 2. O texto das observações vai inteiro, antes e depois, para `ALTERACOES` | diferença deliberada no texto livre: o texto da observação vale nas Habilitações (`AUD-R05`); a extensão aos outros módulos e o tratamento de identificação escrita dentro do texto são da DP-21 | DP-21 (D-045): só a marca da alteração no texto livre, também nas Habilitações; teste `DP-21` do P3 |
| 3. Abrir as listas gera um evento por carregamento | diferença deliberada: navegação curta, em `aud_navegacao`, sem selo (`AUD-R06`) | DP-10 (D-045): 30 dias, expurgo próprio; teste `DP-10 retenção` do P3 |
| 4. O e-mail do aluno avisado não é gravado | equivalente: o e-mail não vai para a auditoria, e o registro leva a ele | coberta por `AUD-R04`; teste do P2 |

O evento (`aud_eventos`) também não guarda nome, Nº USP nem e-mail do aluno, mas isso é desenho da proposta ([ADR-B005](adr/ADR-B005-auditoria-so-acrescimo-e-selo.md)), não equivalência ao legado, e os termos de busca dependem da DP-10. As duas decisões saíram na D-045 (17/11/2026), com o aval institucional previsto na DN-5 da D-039: as escolhas 1 a 3 são diferença deliberada decidida.

### 5.5 Integrações (`int`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| INT-R01 | Toda tarefa no Google nasce no mesmo batch do fato, é idempotente e nunca é presumida feita junto com a transação | PLAT | IP | Proposto | proposta | INT.TAREFA.RESERVAR, INT.TAREFA.CONCLUIR | int_tarefas, int_tipos_tarefa | P4 |
| INT-R02 | Recibo ao aluno sai como "não responder", e nenhum e-mail automático vai à caixa do Serviço | F06, F07, F08, F09, F10 | DR | Confirmado | vigente (recibos dos formulários) | *.PEDIDO.ENVIAR, SOL.RECIBO.REENVIAR | int_mensagens (responder_para vazio) | P4 |
| INT-R03 | Falha no envio do recibo não cancela o pedido nem o protocolo; vira evento | F06, F07, F08, F09, F10 | CI | Confirmado | vigente | *.PEDIDO.ENVIAR | sol_eventos, int_mensagens | P4 |
| INT-R04 | Reenvio de recibo no máximo a cada 2 minutos, ao e-mail da sessão | F10 | CI | Confirmado | vigente | SOL.RECIBO.REENVIAR | sol_notificacoes, int_mensagens | P2 |
| INT-R05 | Envio com reserva; reserva parada há mais de 10 minutos pede confirmação; na plataforma, ENVIO_INCERTO e só a equipe decide reenviar | F08, F09 | CI | Confirmado | vigente | INT.TAREFA.REPROCESSAR | int_mensagens | P4 |
| INT-R06 | A plataforma nunca manda arquivo à lixeira nem renomeia arquivo existente; move preservando o ID | F10, F11 | DR | Confirmado | vigente (colação 2.0) | DOC.*, DIP.DOCUMENTO.* | doc_documentos | P4 |
| INT-R07 | O aviso que a equipe manda ao aluno aceita resposta, no endereço institucional do Serviço | F08, F09, F11 | CI | Confirmado | vigente (gerenciadores do trancamento total e das habilitações, Gerenciador de Diplomas) | *.ALUNO.AVISAR | int_mensagens (responder_para) | P4 |
| INT-R08 | E-mail que fica mais de um dia na fila sem ser buscado gera uma divergência na conferência diária, uma vez só. Com as filas em vigor, a Central avisa a equipe quando há envio parado há mais de 30 minutos, mostra a cada pessoa os avisos que não chegaram nos pedidos que ela atende ou chefia, e ao mestre, quantos e-mails do portal não saíram em sete dias. | CHAMADOS-AUD-A01-02; CHAMADOS-ARQ-01 §13.6 | DR | Confirmado | divergência sempre ativa; Central com a chave da 1B e a virada | INT.RECONCILIACAO.EXECUTAR, ATE.FILA.MINHA | int_tarefas, int_divergencias | 1B |

### 5.6 Documentos (`doc`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| DOC-R01 | Arquivo aceito pelo conteúdo (PDF, JPEG, PNG), até 10 MB, até 5 por envio, com SHA-256 | F10 | CI | Confirmado | vigente | DOC.ARQUIVO.RECEBER | doc_formatos, doc_tipo_formatos, doc_documentos | P2 |
| DOC-R02 | Documento não trocado numa correção é mantido (REUTILIZADO, aponta o mesmo documento) | F10 | CI | Confirmado | vigente | COL.PEDIDO.CORRIGIR | col_documentos | P2 |
| DOC-R03 | Reutilizar documento de outra colação só com escolha do aluno, sem apagar evidência anterior | F10 (PCG-DEC-002, PCG-DEC-003) | DR | Documentado | decidida, não implementada | — | col_documentos | — |
| DOC-R04 | Excluir ou cancelar registro não apaga pasta nem arquivo | F11 (4.0.1) | DR | Confirmado | vigente | DIP.PROCESSO.CANCELAR, DIP.DOCUMENTO.DESVINCULAR | doc_pastas, doc_documentos | P2 |
| DOC-R05 | O arquivo anexado nunca é guardado no Worker, no D1 nem em armazenamento da Cloudflare: fica só no Google Drive. O banco guarda os IDs da pasta e do arquivo no Drive e os dados de controle (tipo, nome, formato, tamanho, SHA-256, situação e conferência) | Decisão do responsável (01/12/2026) | DR | Confirmado | decidida (vale para o B7 em diante) | DOC.* | doc_pastas, doc_documentos | — |
| DOC-R06 | O Drive é do setor dono do fluxo. Todos os fluxos atuais são do Serviço de Graduação, e os anexos deles vão para o Drive do GRADIP, gravados pelo adaptador da conta institucional do GRADIP. Fluxo de outro setor (secretarias, departamentos) só terá Drive próprio quando existir, com conta e pasta raiz configuradas para ele; quem é do setor acessa os arquivos do setor | Decisão do responsável (01/12/2026) | DR | Confirmado | decidida; outros setores são ideia futura | DOC.* | doc_pastas | — |
| DOC-R07 | Uma pasta por aluno dentro da pasta dos alunos já configurada no GRADIP, compartilhada entre os fluxos (colação, BUSP e os seguintes), como DIP-R03; o arquivo enviado por outro setor sobre o pedido do aluno (recolhimento e recibo do BUSP, enviados pela Contabilidade) também vai para a pasta do aluno | Decisão do responsável (01/12/2026) | DR | Confirmado | decidida | DOC.* | doc_pastas (PESSOA), doc_documentos | — |
| DOC-R08 | O aluno não tem acesso ao Drive. No portal, vê o nome e a situação dos próprios anexos (recebido, conferido, troca pedida); quem abre o arquivo é a equipe | Decisão do responsável (01/12/2026) | DR | Confirmado | decidida | SOL.PROPRIAS.CONSULTAR, DOC.* | doc_documentos | — |
| DOC-R09 | Setor parceiro que anexa em fluxo do GRADIP (Contabilidade no BUSP) anexa pelo portal; o adaptador do GRADIP grava na pasta do aluno. As pessoas do setor parceiro não entram no Drive do GRADIP e, no portal, veem só os anexos dos pedidos que atendem; a equipe do GRADIP vê todos | Decisão do responsável (01/12/2026, 22h08) | DR | Decidido | pendente | DOC.*, BUSP (B8) | doc_documentos | — |
| DOC-R10 | O anexo do aluno vai para a pasta dele. Sem pasta registrada, o adaptador procura dentro da pasta dos alunos uma pasta com o Nº USP no nome e a reaproveita; sem nenhuma, cria "Nome completo Nº USP" (o padrão do legado, sem traço). Com mais de uma candidata (no cadastro importado ou no Drive), o envio é recusado até a equipe escolher a pasta na ficha. A busca no Drive percorre as páginas; resposta incompleta, token repetido ou limite de 100 páginas de até 100 itens impede criar/escolher pasta (SEG-007, rodada 164). Sem a pasta dos alunos configurada, o envio direto fica fechado no portal real | Decisão do responsável (01/12/2026, 22h16: nome da pasta) e proposta do Claude (escolha pela equipe, sem objeção) | DR | Confirmado | decidida | DOC.BILHETE.EMITIR, DOC.BILHETE.USAR, DOC.BILHETE.CONCLUIR | doc_pastas (PESSOA, RAIZ_ALUNOS), doc_pastas_importadas | — |
| DOC-R11 | O aluno só anexa pelo campo do formulário do pedido; não há envio avulso. Cada campo é um tipo de documento, e o servidor dá o nome do arquivo no envio, uma vez: "Rótulo do campo - Nome completo - protocolo.ext" (com " (2)" quando o campo aceita mais de um arquivo), sem caracteres que o Drive ou o Windows recusam; o nome não muda depois (DOC-R04). O anexo que não chega em 24 horas fica "Não chegou". "Meus documentos" é só leitura. A equipe vê os anexos na ficha do pedido, com "Visualizar" (desde 08/12/2026, o arquivo vem pelo bilhete de leitura e abre numa janela do portal com "Baixar"; a prévia do Drive e o "Abrir no Drive" saíram a pedido do responsável) | Decisão do responsável (01/12/2026, 23h19) | DR | Confirmado | decidida (componentes prontos; ligados a partir do B7) | DOC.ANEXO.LIBERAR, *.PEDIDO.ENVIAR, *.PEDIDO.ABRIR, DOC.DOCUMENTOS.CONSULTAR | doc_documentos, doc_solicitacao_documentos, doc_bilhetes | — |

### 5.7 Solicitações (`sol`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| SOL-R01 | Protocolado não é cadastro aprovado nem colação deferida; o aluno nunca lê "deferido" no formulário ("indeferido", negativa explícita do TRT-R10, não conta) | F10 (PCG-DEC-007, 06/11/2026) | DR | Confirmado | vigente | COL.*, SOL.PROPRIAS.CONSULTAR | sol_estados (rotulo_publico) | P2 |
| SOL-R02 | Falta de cadastro não impede protocolar no prazo (colação); nos demais tipos, DP-06 | F10 (PCG-DEC-007) | DR | Confirmado | vigente (colação); pendente (demais) | COL.PEDIDO.ENVIAR | sol_tipos, sol_solicitacoes | P2 |
| SOL-R03 | Mesma chave de envio devolve o mesmo pedido (ficha na seção 4) | F10 | CI | Confirmado | vigente | *.PEDIDO.ENVIAR | sol_solicitacoes | C3b |
| SOL-R04 | Prazo conferido uma vez, com o instante do servidor no recebimento, nunca reescrito | F10 | CI | Confirmado | vigente | *.PEDIDO.ENVIAR | sol_solicitacoes (recebido_em, janela_id) | P2 |
| SOL-R05 | O protocolo só aparece ao aluno depois de gravado e relido | F10 | CI | Confirmado | vigente | COL.PEDIDO.ENVIAR | sol_solicitacoes | P2 |
| SOL-R06 | O motivo da identificação pendente nunca vai à página nem ao recibo; a tela é a mesma para conflito e para falta de cadastro | F10 | DR | Confirmado | vigente | COL.FORMULARIO.ABRIR, SOL.PROPRIAS.CONSULTAR | sol_motivos_identificacao | P2 |
| SOL-R07 | Pendência da equipe = estado com `requer_acao_equipe = 1`, critério único para todos os tipos | PLAT | IP | Proposto | proposta (DP-14) | SOL.PENDENCIAS.CONSULTAR | sol_estados, sol_vw_pendencias | C7b |
| SOL-R08 | Identificação rejeitada mostra o motivo ao aluno e permite novo pedido (decisão de 11/11/2026) | F10, F03 | DR | Confirmado | vigente | SOL.IDENTIFICACAO.DECIDIR | sol_decisoes_identificacao | P2 |
| SOL-R09 | Texto livre até 4.000 caracteres (2.000 nas observações da habilitação, como no legado); acima é recusado, nunca cortado | F06, F07, F08, F09 | CI | Confirmado | vigente | *.PEDIDO.ENVIAR | sol_textos_restritos | P2 |
| SOL-R10 | Neutralizar fórmula (= + - @ no início) só ao escrever em planilha; o banco guarda o texto como veio | F06, F10 | IP | Proposto | proposta | tarefas de planilha | int_tarefas | P4 |

### 5.8 Exclusão de disciplinas (`exc`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| EXC-R01 | Um pedido tem várias disciplinas (no legado, uma linha por disciplina com o mesmo Pedido ID) | F06 | CI | Confirmado | vigente | EXC.PEDIDO.ENVIAR | exc_pedidos, exc_itens | P2 |
| EXC-R02 | De 1 a 6 disciplinas por pedido | F06 | CI | Confirmado | vigente | EXC.PEDIDO.ENVIAR | exc_itens | P2 |
| EXC-R03 | Disciplina repetida no mesmo pedido é recusada | F06 | CI | Confirmado | vigente | EXC.PEDIDO.ENVIAR | exc_itens (índice único) | DDL |
| EXC-R04 | Nome vem do cadastro; código antigo vira o atual; código fora do cadastro aceita o nome digitado | F06 | CI | Confirmado | vigente | EXC.PEDIDO.ENVIAR | exc_itens, ec_codigos_anteriores | P2 |
| EXC-R05 | Pendente enquanto alguma disciplina não foi decidida (ficha na seção 4) | F06 | CI | Confirmado | vigente | EXC.ITEM.DECIDIR | exc_itens, sol_solicitacoes | P2 |
| EXC-R06 | Aviso, sem bloqueio, se a disciplina já está em pedido pendente | F06 | CI | Confirmado | vigente | EXC.PEDIDO.ENVIAR | exc_itens | P2 |
| EXC-R07 | Sem limite de pedidos por aluno: o formulário mostra o histórico de vários pedidos do mesmo aluno e aceita novo envio, e nenhum trecho examinado impõe limite (evidência por ausência; nota abaixo da tabela) | F06 | CI | Indiciária | vigente no legado; confirmar com o Serviço de Graduação no P4 de Exclusão | EXC.PEDIDO.ENVIAR | — | P4 (Exclusão) |
| EXC-R08 | Atendimento em ordem de chegada; o pedido decidido só volta pela correção de uma disciplina (EXC-R13) | F06 | CI | Documentado | vigente (revista no B4, 01/12/2026) | EXC.ITEM.DECIDIR, EXC.PEDIDOS.LISTAR | sol_estados | P4 (Exclusão) |
| EXC-R09 | Turma é texto de até 20 caracteres | F06 | CI | Confirmado | vigente | EXC.PEDIDO.ENVIAR | exc_itens | DDL |
| EXC-R10 | Ano de ingresso de 1950 até o ano atual | F06 | CI | Confirmado | vigente | EXC.PEDIDO.ENVIAR | exc_pedidos | P2 |
| EXC-R11 | O aviso "Atenção" mostra a hora de encerramento com a data de fim da retificação (confirmado com o Serviço de Graduação na versão 1.0) | F06 | DR | Confirmado | vigente | EXC.PEDIDO.ENVIAR (página) | ins_periodos_letivos | P4 |
| EXC-R12 | A equipe decide cada disciplina: excluída ou indeferida; o indeferimento exige motivo (10 a 2.000 caracteres), que o aluno vê no aviso e em Meus pedidos | Decisão do responsável (01/12/2026) | DR | Confirmado | vigente | EXC.ITEM.DECIDIR | exc_itens | P4 (Exclusão) |
| EXC-R13 | Reabrir uma disciplina decidida é exceção para corrigir engano: apaga a decisão (a anterior fica no histórico) e devolve o pedido concluído a pendente no mesmo batch | Decisão do responsável (01/12/2026), como HAB-R05 | DR | Confirmado | vigente | EXC.ITEM.REABRIR | exc_itens, sol_solicitacoes, aud_alteracoes | P4 (Exclusão) |
| EXC-R14 | O aviso ao aluno é ação separada da decisão: com o pedido concluído, lista o resultado de cada disciplina (e o motivo das indeferidas); mensagem livre a qualquer momento; aviso já enviado exige confirmação | Decisão do responsável (01/12/2026), molde de TRT/HAB | DR | Confirmado | vigente | EXC.ALUNO.AVISAR | sol_notificacoes, int_mensagens | P4 (Exclusão) |

**Confiança de `EXC-R07` (16/11/2026, mandato 04 da P0, correção CL-4).** A confiança passou de Confirmado para Indiciária, como pedem o achado N-01 e a condição C3 do [parecer da P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/45263ac171efa0c523a98908f713f8d2ca216365/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md) e a [seção 5 do `FIDELIDADE_LEGADO.md`](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/FIDELIDADE_LEGADO.md#5-força-da-evidência-e-escopo-exc-r07-e-aud-r04) do confronto das propostas (PR #18 @ `eef7ec7`). O recorte examinado é `sistemas/exclusao-disciplinas/formulario/src/Codigo.gs` @ `a08959c` (F06): L567 (um pedido fica pendente enquanto alguma disciplina não foi concluída), L613–624 (agrupamento das linhas em pedidos), L632 (`buscarHistorico_`) e L698 (o histórico volta à página). O arquivo limita as disciplinas de cada pedido (L96 e L799, `EXC-R02`), mas nenhum trecho examinado proíbe um novo pedido nem conta os anteriores. É evidência por ausência de condição, não prova de que nenhuma outra camada limite os pedidos (uma orientação dada à equipe fora do código, por exemplo). No P4 de Exclusão, a confirmação com o Serviço de Graduação fica registrada no levantamento do módulo, e o teste com o ID da regra confere que a plataforma aceita mais de um pedido do mesmo aluno. Se o Serviço informar um limite, a regra muda no registro, com histórico, antes do código ([PLANO_IMPLEMENTACAO.md](PLANO_IMPLEMENTACAO.md), seção 12).

### 5.9 Trancamento parcial (`trp`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| TRP-R01 | Até 6 disciplinas, em ordem de preferência | F07 | CI | Confirmado | vigente | TRP.PEDIDO.ENVIAR | trp_itens | P2 |
| TRP-R02 | Créditos-aula matriculados de 1 a 99 | F07 | CI | Confirmado | vigente | TRP.PEDIDO.ENVIAR | trp_pedidos | DDL |
| TRP-R03 | Mais de um pedido por aluno até o fim do prazo | F07 | CI | Documentado | vigente | TRP.PEDIDO.ENVIAR | — | P2 |
| TRP-R04 | Justificativa opcional, até 4.000 caracteres, tratada como sensível | F07 | CI | Confirmado | vigente | TRP.PEDIDO.ENVIAR | sol_textos_restritos | P2 |
| TRP-R05 | Declaração de ciência obrigatória; o texto muda a cada semestre e a versão aceita é guardada | F07 | CI | Confirmado | vigente | TRP.PEDIDO.ENVIAR | sol_solicitacoes (declaracao_versao) | P2 |
| TRP-R06 | A equipe decide cada disciplina: trancada ou indeferida; o indeferimento exige motivo (10 a 2.000 caracteres), que vai ao aluno. O pedido fica pendente enquanto alguma disciplina falta e a última decisão o conclui no mesmo batch | F07 + decisão do responsável (01/12/2026, B5) | DH | Confirmado | vigente (portal) | TRP.ITEM.DECIDIR | trp_itens, sol_solicitacoes | P2 |
| TRP-R07 | Recibo ao aluno; nada é enviado à caixa do Serviço | F07 | DR | Confirmado | vigente (1.1) | TRP.PEDIDO.ENVIAR | int_mensagens | P4 |
| TRP-R08 | Reabrir uma disciplina decidida é exceção para corrigir engano (o legado avisa que o trancamento é irreversível): apaga a decisão (a anterior fica na auditoria e na linha do tempo) e devolve o pedido concluído a pendente no mesmo batch | decisão do responsável (01/12/2026, B5) | DH | Confirmado | vigente (portal) | TRP.ITEM.REABRIR | trp_itens, sol_solicitacoes | P2 |
| TRP-R09 | O aviso ao aluno é ação separada da decisão: com o pedido concluído, lista o resultado de cada disciplina e o motivo das indeferidas; mensagem livre a qualquer momento; aviso já enviado exige confirmação | decisão do responsável (01/12/2026, B5) | DH | Confirmado | vigente (portal) | TRP.ALUNO.AVISAR | sol_notificacoes, int_mensagens | P2 |

### 5.10 Trancamento total (`trt`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| TRT-R01 | Havendo pedido pendente da mesma conta, o novo pedido exige confirmação explícita, conferida na mesma transação | F08 | CI | Confirmado | vigente | TRT.PEDIDO.ENVIAR | trt_pedidos | P2 |
| TRT-R02 | O pedido pode ser concluído e reaberto; reabrir apaga a data de conclusão atual e o histórico guarda a anterior | F08 (gerenciador 1.1, não implantado) | CI | Documentado | no main, não implantada | TRT.PEDIDO.CONCLUIR, TRT.PEDIDO.REABRIR | sol_solicitacoes, sol_eventos | C1 |
| TRT-R03 | Concluir exige a versão lida | F08 | CI | Confirmado | vigente | TRT.PEDIDO.CONCLUIR | sol_solicitacoes | C1b |
| TRT-R04 | Ano de ingresso de 2000 até o ano atual | F08 | CI | Confirmado | vigente | TRT.PEDIDO.ENVIAR | trt_pedidos | P2 |
| TRT-R05 | Resposta SIM à pergunta de ciência e confirmação é obrigatória | F08 | CI | Confirmado | vigente | TRT.PEDIDO.ENVIAR | trt_pedidos | DDL |
| TRT-R06 | As regras mostradas ao aluno reproduzem a Resolução CoG 3761/1990 e alterações | F08 | RA | Documentado (texto normativo não conferido nesta rodada) | vigente | TRT.PEDIDO.ENVIAR (página) | sol_solicitacoes (declaracao_versao) | P4 |
| TRT-R07 | Aviso por e-mail com reserva; aviso já enviado ou incerto exige confirmação | F08 | CI | Confirmado | vigente | TRT.ALUNO.AVISAR | sol_notificacoes, int_mensagens | P4 |
| TRT-R08 | E-mail para contato obrigatório, com até 200 caracteres e formato de e-mail | F08 | CI | Confirmado | vigente | TRT.PEDIDO.ENVIAR | trt_pedidos | P2 |
| TRT-R09 | O recibo vai ao e-mail do login, com cópia ao contato quando for outro e for um contato atual da mesma pessoa no cadastro. Declarar o contato no pedido não o autoriza automaticamente. Avisos/indeferimento e remessa ao adaptador seguem a mesma restrição (S-01, rodada 164) | F08; correção autorizada pelo responsável em 02/12/2026 | CI | Confirmado | vigente (formulário 1.2 em diante) | TRT.PEDIDO.ENVIAR | int_mensagem_destinatarios | P4 |
| TRT-R10 | O pedido pendente pode ser indeferido com motivo obrigatório (10 a 2.000 caracteres), que vai ao aluno por e-mail na mesma transação; exige a versão lida, e o indeferido pode ser reaberto | Decisão do responsável, 30/11/2026 | DR | Confirmado | decidida, implementada no B1 | TRT.PEDIDO.INDEFERIR, TRT.PEDIDO.REABRIR | sol_solicitacoes, sol_notificacoes, int_mensagens | P4 |

### 5.11 Abertura de habilitações (`hab`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| HAB-R01 | No legado, concluído = situação contém "conclu" (sem distinção de maiúsculas) e o resto é pendente; o Painel conta só "pendente" exato (divergência DH-6 do legado). Na plataforma vale só para ler o legado, e a importação recusa situação vazia ou desconhecida (HAB-R11) | F09 | CI | Confirmado | vigente | HAB.PEDIDOS.LISTAR | sol_estados | P5 |
| HAB-R02 | Linha sem Nome não é pedido | F09 | CI | Confirmado | vigente | MIG.LOTE.EXECUTAR | mig_lotes | P5 |
| HAB-R03 | Confirmação de pedido repetido só se já houver pedido pendente do mesmo programa | F09 (formulário 2.0) | CI | Confirmado | vigente, implementada no B2 | HAB.PEDIDO.ENVIAR | hab_pedido_programas | P4 |
| HAB-R04 | Bacharelado aparece antes de Licenciatura; no legado as duas vão na mesma célula, separadas por ", " | F09 | CI | Confirmado | vigente | HAB.PEDIDO.ENVIAR | hab_programas | P4 |
| HAB-R05 | A data de conclusão é o instante em que a equipe registra a conclusão. Reabrir é exceção para corrigir engano: apaga a data atual, a nova conclusão vale e o histórico guarda todas. O aviso ao aluno não muda a data (DP-15) | Decisão do responsável, 01/12/2026 | DR | Confirmado | decidida, implementada no B2 | HAB.PEDIDO.CONCLUIR, HAB.PEDIDO.REABRIR | sol_solicitacoes, sol_eventos | P4 |
| HAB-R06 | Aviso por e-mail independe de concluir; já avisado exige confirmação; um aviso com menos de 2 minutos bloqueia outro (no legado, a reserva de 10 minutos) | F09 | CI | Confirmado | vigente, implementada no B2 | HAB.ALUNO.AVISAR | sol_notificacoes, int_mensagens | P4 |
| HAB-R07 | No legado, a coluna J é dividida entre aluno e equipe; a plataforma separa o texto do aluno da nota da equipe, e na migração a célula inteira vai para o texto restrito, sem separar autores | F09 | IP | Proposto | proposta | HAB.NOTA.ACRESCENTAR | sol_textos_restritos, sol_notas | P5 |
| HAB-R08 | A aba "2021 - 2022" é histórica e só leitura: entra pela importação com origem própria e nenhuma ação da equipe a altera | F09 | DR | Confirmado | vigente, implementada no B2 | HAB.PEDIDOS.LISTAR, HAB.PEDIDO.CONCLUIR, HAB.PEDIDO.REABRIR | sol_solicitacoes (origem MIGRACAO), hab_pedidos | P4 |
| HAB-R09 | Abrir a página não atribui Registro ID; na plataforma o ID nasce no envio | F09 | CI | Confirmado | vigente | HAB.PEDIDO.ENVIAR | sol_solicitacoes | P2 |
| HAB-R10 | O pedido pendente pode ser indeferido com motivo obrigatório (10 a 2.000 caracteres), que vai ao aluno por e-mail na mesma transação; exige a versão lida, e o indeferido pode ser reaberto (como o TRT-R10) | Decisão do responsável, 30/11/2026 (TT), estendida no B2 | DR | Confirmado | decidida, implementada no B2 | HAB.PEDIDO.INDEFERIR, HAB.PEDIDO.REABRIR | sol_solicitacoes, sol_notificacoes, int_mensagens | P4 |
| HAB-R11 | Pendente é só o estado PENDENTE, com o mesmo critério no painel, na central de notificações e no gerenciador. Na importação, "pendente" vira PENDENTE, situação com "conclu" vira CONCLUIDO, e situação vazia ou outro texto vira divergência no plano, nunca concluído por omissão | Decisão do responsável, 01/12/2026 | DR | Confirmado | decidida, implementada no B2 | HAB.PEDIDOS.LISTAR | sol_solicitacoes, sol_estados | P4 |

### 5.12 Pedido de colação (`col`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| COL-R01 | Protocolo PCG-AAAAS-NNNNN, sequencial por colação, nunca reaproveitado | F10 | CI | Confirmado | no main, não implantada | COL.PEDIDO.ENVIAR | sol_sequencias_protocolo, sol_solicitacoes | C3a |
| COL-R02 | Correção só com prazo aberto e conferência não iniciada (ficha na seção 4) | F10, F11 | DR | Confirmado | no main, não implantada | COL.PEDIDO.CORRIGIR | col_versoes | P2 |
| COL-R03 | Correção sem nenhuma mudança é recusada | F10 | CI | Confirmado | no main, não implantada | COL.PEDIDO.CORRIGIR | col_versoes | P2 |
| COL-R04 | Havendo pedido ativo da conta na colação, o envio é correção; senão, protocolo novo | F10 | CI | Confirmado | no main, não implantada | COL.PEDIDO.ENVIAR | col_pedidos, sol_solicitacoes | P2 |
| COL-R05 | Pelo menos um curso concluído entre Formação de Psicólogo(a), Bacharelado e Licenciatura; habilitação pendente não pode ser declarada concluída | F10 | CI | Confirmado | vigente | COL.PEDIDO.ENVIAR, COL.PEDIDO.CORRIGIR | col_versao_habilitacoes | DDL, P2 |
| COL-R06 | Colação por procuração exige nome e RG do procurador | F10 | CI | Confirmado | vigente | COL.PEDIDO.ENVIAR | col_versoes | DDL |
| COL-R07 | Telefone celular e e-mail alternativo obrigatórios (no legado, conferidos só no navegador) | F10 | CI | Confirmado | vigente; conferência no servidor proposta | COL.PEDIDO.ENVIAR | col_versoes | P2 |
| COL-R08 | Ano de ingresso de 1950 até o ano seguinte | F10 | CI | Confirmado | vigente | COL.PEDIDO.ENVIAR | col_versoes | P2 |
| COL-R09 | Elegível para encaminhar: recebido, identificação confirmada (ou decisão aprovada) e a maior versão recebida ainda não encaminhada nem retida | F11 | CI | Confirmado | no main, não implantada | DIP.ENCAMINHAMENTO.EXECUTAR, DIP.ENCAMINHAMENTO.AUTOMATICO | dip_encaminhamentos, col_versoes | P2 |
| COL-R10 | O nome no processo é o do cadastro central, não o digitado (decisão de 11/11/2026) | F11 | DR | Confirmado | no main, não implantada | DIP.ENCAMINHAMENTO.EXECUTAR | dip_processos | P2 |
| COL-R11 | Um processo por pessoa e colação (ficha na seção 4) | F11 | DR | Confirmado | no main, não implantada | DIP.PROCESSO.ADICIONAR, DIP.ENCAMINHAMENTO.EXECUTAR | dip_processos | DDL |
| COL-R12 | O recibo não leva RG nem anexos | F10 | CI | Confirmado | no main, não implantada | COL.PEDIDO.ENVIAR | int_mensagens | P4 |
| COL-R13 | Identificação rejeitada: aviso com protocolo e motivo; novo pedido permitido (decisão de 11/11/2026) | F10, F03 | DR | Confirmado | no main, não implantada | SOL.IDENTIFICACAO.DECIDIR | sol_decisoes_identificacao, sol_estados (identificacao_rejeitada) | C11b, P2 |
| COL-R14 | Correção retida quando a equipe já começou a conferir (STATUS_PREENCHIDO) ou o aluno apontou divergência (DIVERGENCIA_APONTADA, 10/11/2026) | F11 | DR | Confirmado | no main, não implantada | DIP.ENCAMINHAMENTO.EXECUTAR, DIP.ENCAMINHAMENTO.AUTOMATICO | dip_encaminhamentos, sol_eventos (CORRECAO_RETIDA) | P2 |

### 5.13 Colação e diplomas (`dip`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| DIP-R01 | A etapa atual é a primeira ainda não OK: Dados Pessoais, Histórico Escolar, Colação e Encerramento, emissão | F11 | CI | Confirmado | vigente (4.0.0) | DIP.ETAPA.SALVAR, DIP.PROCESSOS.LISTAR | dip_etapas, dip_processo_etapas | P2 |
| DIP-R02 | Qualquer valor em "Status — Dados Pessoais" significa que a equipe começou e bloqueia a correção do aluno; na plataforma, a primeira linha da etapa marca o pedido de colação no mesmo batch | F11, F10 | DR | Confirmado | vigente | DIP.ETAPA.SALVAR, COL.PEDIDO.CORRIGIR | dip_processo_etapas, col_pedidos (conferencia_iniciada_em) | C11c, P2 |
| DIP-R03 | Pasta por pessoa, compartilhada entre colações; cancelar processo não apaga a pasta | F11 (4.0.1) | DR | Confirmado | no main, não implantada | DIP.PROCESSO.CANCELAR | doc_pastas | DDL, P4 |
| DIP-R04 | LEITOR vê; ADMINISTRADOR grava, gera, envia e exclui (decisão de 05/11/2026) | F11 | DR | Confirmado | vigente | DIP.* | ace_perfis, ace_perfil_operacoes | P3 |
| DIP-R05 | Resultado da análise: APTO, NAO_APTO ou CONFERIR; valor ausente nunca vira zero nem cumprido | F11 | CI | Confirmado | vigente | DIP.HISTORICO.ANALISAR | dip_analises_historico | P2 |
| DIP-R06 | O conjunto de regras é escolhido pelo curso do PDF, pela habilitação e pelo estado ATIVO; nenhum ou mais de um ATIVO = sem decisão automática | F11 | CI | Confirmado | vigente | DIP.HISTORICO.ANALISAR | dip_analises_historico, rc_conjuntos | P2 |
| DIP-R07 | Uma linha por habilitação e execução, só acrescentada; a confirmação da equipe é manual | F11 | CI | Confirmado | vigente | DIP.HISTORICO.CONFIRMAR | dip_analises_historico | P2 |
| DIP-R08 | No legado, upload com o mesmo nome manda o arquivo antigo à lixeira sem confirmação; na plataforma, upload nunca substitui: cria registro novo que aponta o anterior | F11 | IP | Proposto | proposta (o legado tem o risco aberto) | DIP.DOCUMENTO.ENVIAR | dip_processo_documentos, doc_documentos | P4 |
| DIP-R09 | Concordância de gênero nos documentos gerados, inclusive do(a) Secretário(a) Geral | F11 | CI | Confirmado | vigente | DIP.DOCUMENTO.GERAR | dip_signatarios, pes_generos_gramaticais | P4 |
| DIP-R10 | A análise automática do histórico da Licenciatura não existe no legado | F11 | CI | Confirmado | vigente | DIP.HISTORICO.ANALISAR | rc_conjuntos | — |

### 5.14 Estrutura curricular (`ec`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| EC-R01 | `disciplina_id` = "disc_" + UUID, nunca editado nem reaproveitado; os outros módulos guardam o ID, não o código (decisão de 15/10/2026) | F12 | DR | Confirmado | decidida; formulários do legado ainda gravam texto | EC.* | ec_disciplinas | DDL |
| EC-R02 | Código único entre as disciplinas não substituídas | F12 | CI | Confirmado | vigente | EC.DISCIPLINA.SALVAR, EC.DISCIPLINA.TROCAR_CODIGO, EC.LISTA_UNIDADE.INCLUIR, EC.IMPORTACAO.APLICAR | ec_disciplinas | DDL |
| EC-R03 | Troca de código como "mesma disciplina" (mantém o ID, guarda o código antigo) ou "disciplina nova" (a antiga fica Substituída e aponta a nova) | F12 | DR | Confirmado | decidida (15/10/2026) | EC.DISCIPLINA.TROCAR_CODIGO | ec_disciplinas, ec_codigos_anteriores | P2 |
| EC-R04 | `uso_grade` calculado pelo universo: só EXTERNA fica fora da grade | F12 | CI | Confirmado | vigente | — | ec_disciplinas | C7a |
| EC-R05 | Carga horária = 15 h por crédito-aula + 30 h por crédito-trabalho | F12 | CI | Documentado | vigente | EC.IMPORTACAO.APLICAR | ec_disciplinas | P2 |
| EC-R06 | Tipo e semestre ideal "principais", tirados da oferta efetiva, pela precedência Formação de Psicólogo(a), Bacharelado, Licenciatura | F12 | CI | Confirmado | vigente | GH.ENVIO.PREVIA, EC.DISCIPLINAS.CONSULTAR | ins_habilitacoes, ec_ofertas, ec_ajustes_oferta | P4 |
| EC-R07 | Semestre de oferecimento pelo período ideal da oferta efetiva: ímpar = 1º, par = 2º; nos dois quando a disciplina aparece nos dois; o escolhido na ficha prevalece; a disciplina do IP para outros cursos, que não tem oferta, usa o informado no cadastro | F12 | CI | Confirmado | vigente | EC.DISCIPLINAS.CONSULTAR, GH.ENVIO.PREVIA | ec_ofertas, ec_ajustes_disciplina, ec_disciplinas | DDL, P4 |
| EC-R08 | Observação interna nunca vai a secretarias nem a alunos | F12 | CI | Confirmado | vigente | EC.CATALOGO.CONSULTAR, GH.GRADE.CONSULTAR | ec_disciplinas | P2 |
| EC-R09 | Dado do Júpiter nunca é sobrescrito por ajuste; o ajuste fica em camada própria | F12 | CI | Confirmado | vigente | EC.DISCIPLINA.SALVAR, EC.IMPORTACAO.APLICAR | ec_ajustes_disciplina, ec_ajustes_oferta, ec_vw_disciplinas_efetivas | C7c |
| EC-R10 | Importação em três passos: prévia validada no servidor, confirmação da mesma prévia (assinatura), aplicação | F12 | CI | Confirmado | vigente | EC.IMPORTACAO.PREVIA, EC.IMPORTACAO.APLICAR | ec_importacoes | P2 |
| EC-R11 | Requisitos do mesmo grupo são alternativos ("ou"); grupos diferentes valem todos ("e") | F12 | CI | Confirmado | vigente | EC.IMPORTACAO.APLICAR | ec_requisitos | P2 |
| EC-R12 | Código de currículo com 12 dígitos: curso (5), habilitação (4), ano e semestre de cadastro (3) | F12 | CI | Documentado | vigente | EC.IMPORTACAO.APLICAR | ec_curriculos | DDL |
| EC-R13 | Zero não é vazio: número ausente fica NULL | F12 | CI | Confirmado | vigente | EC.IMPORTACAO.APLICAR | ec_disciplinas | DDL |
| EC-R14 | Oferta ajustada é uma lista de vínculos (currículo, tipo, período) que substitui a oferta do Júpiter inteira; lista vazia retira a disciplina de todas as habilitações. A lista guardada não é reescrita: o vínculo de currículo substituído segue a cadeia de sucessão, do mesmo curso e da mesma habilitação, até o currículo em uso. Vínculo sem sucessor, de outro curso ou habilitação, em cadeia circular ou em conflito com outro fica a revisar e não conta; disciplina só com vínculos a revisar fica sem oferta efetiva, sem voltar sozinha ao Júpiter; voltar ao Júpiter é ação explícita da ficha | F12 | CI | Confirmado | vigente (1.8.9 e 1.8.10) | EC.DISCIPLINA.SALVAR, EC.DISCIPLINAS.CONSULTAR, GH.ENVIO.PREVIA | ec_ajustes_oferta, ec_ajustes_disciplina, ec_curriculos | P4 |
| EC-R15 | Valores que só o PDF traz, lidos por OCR (EXT, versões, informações dos currículos), só são gravados depois que quem importa confirma ter conferido a lista inteira, com a página ao lado de cada valor; acima de 7.000 valores a prévia é bloqueada, nunca cortada; número sem coerência aritmética conferida não é gravado | F12 | CI | Confirmado | vigente | EC.IMPORTACAO.PREVIA, EC.IMPORTACAO.APLICAR | ec_importacoes | P4 |
| EC-R16 | Lista de disciplinas por unidade: só CSV; a prévia mostra só códigos ainda não usados na base (inclusive excluídas e fora da estrutura) e as linhas ignoradas, com o motivo; a inclusão confere a assinatura da prévia e grava num batch as escolhidas, fora da grade | F12 | CI | Confirmado | vigente (1.8.1 a 1.8.3) | EC.LISTA_UNIDADE.PREVIA, EC.LISTA_UNIDADE.INCLUIR | ec_disciplinas | P4 |
| EC-R17 | Excluir uma disciplina não apaga nada: marca a situação Excluída e a tira da lista e da grade em preparação; restaurar desfaz; leitores não veem as excluídas | F12 | CI | Confirmado | vigente | EC.DISCIPLINA.SALVAR, EC.DISCIPLINAS.MARCAR, EC.DISCIPLINAS.CONSULTAR | ec_disciplinas | P4 |
| EC-R20 | Catálogo mínimo (B3): a planilha DISCIPLINAS entra pelo operador, com plano antes de gravar (novas, alteradas, iguais e divergências); linha com dado inválido ou ambíguo (código repetido, código anterior de outra disciplina, situação desconhecida, crédito não numérico, total diferente de aula + trabalho) fica de fora como divergência, nunca corrigida em silêncio; disciplina que não veio na planilha não é apagada nem alterada | Cronograma de migração, B3 (30/11/2026) | DR | Confirmado | implementada no B3 | — (operador) | ec_disciplinas, ec_codigos_anteriores, ec_cargas, ec_historico | P4 |
| EC-R21 | Formulário consulta só o necessário: código atual, nome, créditos e se a disciplina está ativa; o código anterior é traduzido para o atual; disciplina fora do catálogo não é recusada pela consulta (o formulário decide, como no legado, que aceita nome declarado de disciplina externa) | Cronograma de migração, B3 | DR | Confirmado | implementada no B3 | EC.CATALOGO.CONSULTAR | ec_disciplinas, ec_codigos_anteriores | P4 |
| EC-R22 | Pedido já recebido nunca é reescrito quando a disciplina muda de código, nome ou créditos: ele guarda o que o aluno informou e, quando houver, o disciplina_id | Cronograma de migração, B3 | DR | Confirmado | vigente | EC.DISCIPLINA.SALVAR | ec_disciplinas | P4 |
| EC-R23 | A carga da planilha DISCIPLINAS traz também a oferta por habilitação (aba OFERTA_HABILITACAO): para cada disciplina aceita, a oferta e os requisitos nos currículos que vieram no arquivo passam a ser os do arquivo, com o antes e o depois no histórico; currículo que não veio fica como está; disciplina com alguma linha de oferta recusada não tem a oferta mexida | Pedido do responsável, 01/12/2026 | DR | Confirmado | vigente | (operador) | ec_ofertas, ec_requisitos, ec_curriculos, ec_historico | P4 |

### 5.15 Regras curriculares (`rc`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| RC-R01 | Só conjuntos ATIVO entram na contagem do aluno e na análise de histórico (decisão de 14/10/2026) | F13 | DR | Confirmado | vigente | RC.CONTAGEM.CONSULTAR, DIP.HISTORICO.ANALISAR | rc_conjuntos | P2 |
| RC-R02 | Na contagem do aluno, valor em branco conta zero | F13 | DR | Confirmado | vigente | RC.CONTAGEM.CONSULTAR | — | P2 |
| RC-R03 | Eletivas excedentes compensam livres quando o conjunto diz SIM | F13 | DR | Confirmado | vigente | RC.CONTAGEM.CONSULTAR | rc_conjuntos | P2 |
| RC-R04 | Booleanos SIM/NAO do legado viram 1/0, com leitura tolerante sem acento | F13 | CI | Confirmado | vigente | MIG.LOTE.EXECUTAR | mig_equivalencias | P5 |
| RC-R05 | Colunas novas só no fim, nunca reordenadas (precedente de expandir e contrair) | F13 | CI | Confirmado | vigente | — | — | revisão |
| RC-R06 | Correção de conjunto ATIVO guarda cópia antes e depois (decisão 4 da auditoria do legado) | F13 | DR | Confirmado | vigente | RC.CONJUNTO.SALVAR | rc_revisoes | P2 |
| RC-R07 | Na contagem de créditos, nada do aluno vai ao servidor | F13 | DR | Confirmado | vigente | RC.CONTAGEM.CONSULTAR | — | P4 |
| RC-R08 | Ativar exige conjunto em RASCUNHO, válido e com currículo, e inativa no mesmo passo o ATIVO da mesma habilitação e do mesmo currículo; currículos diferentes da mesma habilitação podem ter ATIVO ao mesmo tempo | F13 | CI | Confirmado | vigente | RC.CONJUNTO.ATIVAR, RC.CONJUNTOS.CONSULTAR | rc_conjuntos | DDL, P4 |
| RC-R09 | Só conjunto em RASCUNHO é editado; o ATIVO, só por correção com motivo, sem mudar currículo, seleção automática nem critério de seleção; o INATIVO, nunca. Mudar um conjunto que não é rascunho é criar outro por cópia (nova versão ou outro currículo), com identificadores novos e seleção automática desligada, sem tocar no de origem | F13 | CI | Confirmado | vigente | RC.CONJUNTO.SALVAR, RC.CONJUNTO.COPIAR, RC.CONJUNTO.INATIVAR | rc_conjuntos, rc_revisoes | P4 |
| RC-R10 | No máximo um requisito numérico ativo por critério no mesmo conjunto | F13 | CI | Confirmado | vigente | RC.CONJUNTO.SALVAR | rc_requisitos_numericos | DDL |
| RC-R11 | Rascunho que não serve mais é descartado (passa a INATIVO, sem apagar): a lista fica limpa e o histórico preservado | B6 (01/12/2026), proposta técnica sobre o legado, que só apagava linhas | CI | Proposto | vigente (portal) | RC.CONJUNTO.INATIVAR | rc_conjuntos | P4 |
| RC-R12 | A planilha REGRAS_CURRICULARES entra pelo operador, com plano antes (ImportarPessoas.ps1 -Regras): conjunto novo é inserido com o estado da planilha; conjunto que já existe na base não é sobrescrito; habilitação, currículo e campo do leitor que não forem achados viram divergência e nada é gravado | B6 (01/12/2026), molde da carga de disciplinas (EC-R20) | CI | Confirmado | vigente (portal) | — | rc_conjuntos, rc_requisitos_numericos, rc_grupos, rc_disciplinas_regra | P4 (laboratório) |
| RC-R13 | A contagem de créditos é aberta a qualquer pessoa, sem login: `GET /api/catalogo/regras`, só no portal do aluno, devolve os conjuntos ATIVO (RC-R01) sem observação interna e não aceita dado nenhum na pergunta (RC-R07). A pessoa escolhe o currículo numa lista com todos os cadastrados e ativos | Decisão do responsável (23/12/2026), rodada 216 | DR | Confirmado | vigente (portal) | — (rota pública de leitura) | rc_conjuntos | P4 |
| RC-R14 | Na contagem de créditos, Formação de Psicólogo(a) e Bacharelado dividem um formulário: o que a pessoa digita vale para as duas. A Licenciatura tem formulário próprio. O cálculo e o resultado continuam por habilitação, e os mínimos exigidos aparecem só no resultado. O currículo é o código do curso (47011, 47012…); o semestre só aparece quando a mesma habilitação tem mais de um conjunto ativo | Decisão do responsável (23/12/2026), rodadas 219 e 220 | DR | Confirmado | vigente (portal) | — (cálculo no navegador) | — | P4 |

### 5.16 Grade horária (`gh`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| GH-R01 | Modalidade Prática leva a Horário Variável, sem início | F14 | CI | Confirmado | vigente | GH.LINHA.SALVAR | gh_linhas | P2 |
| GH-R02 | Conflito de Eletiva ou Livre com Obrigatória do mesmo semestre ideal (ficha na seção 4) | F14 | CI | Confirmado | vigente | GH.LINHA.SALVAR | gh_linhas | P2 |
| GH-R03 | No legado, obrigatórias entre si, optativas entre si e colagens de mais de 50 linhas não são conferidas; na plataforma toda gravação é conferida | F14 | CI | Confirmado | vigente | GH.LINHA.SALVAR | gh_linhas | P2 |
| GH-R04 | 1 crédito-aula = 1 hora: fim = início + créditos-aula | F14 | CI | Confirmado | vigente | GH.LINHA.SALVAR | gh_linhas | P2 |
| GH-R05 | Início aceito de 08:00 a 12:00 e de 13:30 a 17:30, de meia em meia hora | F14 | CI | Confirmado | vigente | GH.LINHA.SALVAR | gh_linhas | P2 |
| GH-R06 | Envio da estrutura para a grade com prévia canônica ("grade-horaria-envio/1") e SHA-256 | F12 | CI | Confirmado | vigente | GH.ENVIO.PREVIA, GH.ENVIO.APLICAR | gh_envios | P2 |
| GH-R07 | Cada secretaria edita só as suas abas | F14 | CI | Confirmado | vigente | GH.LINHA.SALVAR, GH.ESCOPO.SALVAR | gh_escopos_edicao | P3 |
| GH-R08 | Grade pública sem login e sem IDs de arquivo; abre na grade atual durante o preenchimento; docentes divulgados (o legado pede confirmar com o responsável funcional) | F15 | CI | Confirmado | vigente; mostrar só a versão publicada é a DP-29 | GH.GRADE.CONSULTAR | gh_linhas, gh_linha_docentes | P4 |
| GH-R09 | O semestre da grade é a chave do semestre, não o nome do arquivo | F14, F15 | IP | Proposto | proposta (L-16) | GH.ENVIO.APLICAR | gh_grades | DDL |
| GH-R10 | Aba pelo prefixo do código: PSA, PSC, PSE, PST; 470 = Interdepartamentais; demais = Outras Unidades | F12 | CI | Confirmado | vigente | GH.ENVIO.APLICAR | gh_grupos | P2 |
| GH-R11 | A pré-carga a partir de grade anterior copia modalidade, se será oferecida, docentes, dia, início, vagas, observações e colunas de práticas, mas não a sala (decisão de 15/10/2026) | F12 | DR | Documentado | decidida, não implementada | GH.ENVIO.APLICAR | gh_envios | P2 |
| GH-R12 | O quadro público mostra só linhas que serão oferecidas, não Práticas, com semestre ideal de 1 a 10, de segunda a sexta e com fim depois do início; quadro de 08:00 a 12:00 e de 13:30 a 18:00; sala vazia aparece como "A definir" | F15 | CI | Confirmado | vigente | GH.GRADE.CONSULTAR | gh_linhas | P4 |
| GH-R13 | Envio: uma linha por disciplina; tipo e semestre ideal da habilitação de menor código (0, 100, 200); disciplinas para outros cursos sem tipo e sem semestre; nome seguido da observação da grade; ordem Obrigatórias, Eletivas, Livres, sem tipo, depois semestre ideal e código | F12 | CI | Confirmado | vigente | GH.ENVIO.PREVIA, GH.ENVIO.APLICAR | gh_linhas | DDL, P2 |
| GH-R14 | A auditoria da grade (edições com o valor anterior e o novo, histórico de cada disciplina, aberturas da planilha das secretarias) é só leitura e fica aberta a administradores e leitores da Estrutura (Comissão de Graduação); as aberturas dependem do registro de navegação (DP-10) | F12 | CI | Confirmado | vigente (1.7.0 a 1.11.3) | GH.AUDITORIA.CONSULTAR | aud_eventos, aud_alteracoes, aud_navegacao | P4 |
| GH-R15 | A consulta pública da grade (`GET /api/catalogo/grade`, sem login, só leitura) mostra só o retrato publicado pela Graduação: teóricas oferecidas, com horário, tipo e semestre ideal de 1 a 10, com os ministrantes; sem vagas, justificativas nem identificadores. Editar a grade não muda o publicado; publicar de novo troca o anterior. Sem nenhuma publicação, a página mostra a grade de 2027/1 da planilha dos departamentos | Pedido do responsável (23/12/2026), rodada 217; DP-29 decidida por ele no mesmo dia | DR | Confirmado | vigente (portal) | GH.GRADE.PUBLICAR, GH.GRADE.RETIRAR | gh_publicacoes | P4 |
| GH-R16 | Durante o semestre, com a grade publicada, só a Graduação abre turma (da grade ou de qualquer disciplina da Estrutura), altera a ficha ou fecha a turma. Fechar pede motivo, tira a turma da grade, dos conflitos e das pendências e guarda a ficha; reabrir devolve como estava. O motivo não é público. Os alunos veem a mudança quando a Graduação publica de novo (GH-R15), e a tela lista o que mudou. Optativa fechada não entra na prévia do ano seguinte; obrigatória entra | Pedido do responsável (24/12/2026), rodada 224 | DR | Confirmado | vigente (portal) | GH.TURMA.FECHAR, GH.TURMA.REABRIR, GH.TURMA.INCLUIR, GH.TURMA.SALVAR | gh_turmas | P4 |
| GH-R17 | A grade 2027/1 preenchida pelos departamentos na planilha é a oficial. A carga a leva ao ciclo antes da primeira publicação: completa horário, oferta, modalidade teórica e ministrantes encontrados no cadastro, não troca o que já foi preenchido e lista o que não entrou e o que conferir. Tipo, nome, créditos e semestre ideal continuam os da Estrutura | Pedido do responsável (24/12/2026), rodada 224 | DR | Confirmado | vigente (portal) | GH.GRADE.CARREGAR | gh_turmas, gh_ministrantes | P4 |

### 5.17 Migração do legado (`mig`)

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| MIG-R01 | Correção silenciosa de histórico é proibida; toda mudança de dado na migração é divergência com decisão registrada | F16 | DR | Confirmado | vigente (guia do legado) | MIG.DIVERGENCIA.RESOLVER | mig_divergencias | P5 |
| MIG-R02 | Invariante não é comportamento antigo: o que o legado fazia por limitação da planilha não vira regra | F16 | DR | Confirmado | vigente (guia do legado) | — | — | revisão |
| MIG-R03 | Todo registro migrado aponta a fonte, o lote e a linha de origem | PLAT | IP | Proposto | proposta | MIG.LOTE.EXECUTAR | mig_origens | P5 |
| MIG-R04 | Dado ambíguo vira divergência para decisão humana; nunca é adivinhado | F16, PLAT | IP | Proposto | proposta | MIG.LOTE.EXECUTAR | mig_divergencias | P5 |
| MIG-R05 | Formatos do legado aceitos na leitura (ingresso "AAAA/S" ou "AAAAS"; disciplina "PSA0101 - Nome" ou "PSA0101 Nome") | F16 | CI | Documentado | vigente (guia do legado) | MIG.LOTE.EXECUTAR | mig_equivalencias | P5 |
| MIG-R06 | Uma fonte tem no máximo um lote em andamento e uma execução concluída por instantâneo; refazer é um lote novo que substitui o anterior e só grava o que falta | PLAT | IP | Proposto | proposta | MIG.LOTE.EXECUTAR | mig_lotes | C10a, C10b |
| MIG-R07 | Registro migrado tem ID estável: o Registro ID do legado, quando existe; senão, um ID derivado da fonte e da chave estável da linha, para que importar de novo nunca duplique | PLAT | IP | Proposto | proposta | MIG.LOTE.EXECUTAR | mig_origens, sol_solicitacoes, pes_pessoas | P5 |

### 5.18 2ª via do BUSP (`busp`)

Lidas do contrato do legado (commit `c06c569`, pasta `docs/sistemas/segunda-via-busp`) e ajustadas onde aquele contrato registra um defeito. O administrador do portal concede as permissões; a Contabilidade não concede acesso.

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| BUSP-R01 | Defeito no cartão não grava pedido nem anexo. A tela só orienta o balcão. | contrato legado, fluxo 1 | CI | Documentado | vigente no legado | BUSP.PEDIDO.ENVIAR | busp_pedidos | B8 |
| BUSP-R02 | Roubo ou furto exige boletim PDF, JPG ou PNG e nasce em Pendente de Análise. | contrato legado, fluxo 2 | CI | Documentado | vigente no legado | BUSP.PEDIDO.ENVIAR | busp_pedidos, doc_documentos | B8 |
| BUSP-R03 | Perda ou extravio não pede anexo do aluno, nasce aguardando o Serviço Técnico de Apoio Financeiro e avisa o e-mail configurado com nome, número USP, e-mail, protocolo e o link do painel. O CPF não vai no e-mail: fica na ficha do pedido, no painel. A resposta ao aviso volta ao aluno quando o e-mail dele é da USP; fora disso, vai para `gradip@usp.br`, e a mensagem diz isso. Se o e-mail configurado falta, o pedido permanece e a falha fica visível para a Graduação. Os arquivos não vão no e-mail. | contrato legado, fluxo 3; achado F6; responsável em 05/12/2026 e 29/12/2026 (Frente B dos chamados, AVI-R14) | DR | Confirmado | decidida para esta entrega | BUSP.PEDIDO.ENVIAR | busp_pedidos, busp_configuracao, int_mensagens | B8 |
| BUSP-R04 | O pedido usa o nome e o número USP do cadastro confirmado da sessão. O número digitado não escolhe pasta nem altera o cadastro. | contrato legado, achado F4 | CI | Documentado | correção do achado | BUSP.PEDIDO.ENVIAR | sol_solicitacoes, pes_pessoas | B8 |
| BUSP-R05 | O aluno cancela roubo ou furto só na análise, sem declaração. Cancela perda ou extravio só enquanto aguarda o Serviço Técnico de Apoio Financeiro, e só com a declaração de que não pagou o Pix. Depois da confirmação, o worker recusa. O cancelamento da perda avisa a Contabilidade na hora, com nome, número USP, protocolo e o link do painel, para não gerar o QR Code. Valem para ele a ausência do CPF e o endereço de resposta da BUSP-R03. Um cancelamento do aluno continua no painel; se o pagamento aparecer, a confirmação reativa o pedido até a emissão e a reativação fica na auditoria. Não há devolução pelo portal. A Graduação e o administrador cancelam qualquer pedido antes da emissão, com motivo obrigatório. A linha não é apagada. | responsável em 05/12/2026 | DR | Confirmado | decidida para esta entrega | BUSP.ALUNO.CANCELAR, BUSP.PEDIDO.CANCELAR, BUSP.FINANCEIRO.CONFIRMAR | busp_pedidos, sol_solicitacoes, aud_alteracoes, int_mensagens | B8 |
| BUSP-R06 | Emitir exige o par caso e estado: roubo ou furto só na análise; perda ou extravio só depois da Contabilidade. | contrato legado, achado G9 | CI | Documentado | correção do achado | BUSP.PEDIDO.EMITIR | busp_pedidos, sol_solicitacoes | B8 |
| BUSP-R07 | A Contabilidade confirma só perda ou extravio ainda aguardando, com recibo e recolhimento, no mesmo batch do estado Pendente de Emissão, de quem confirmou e do e-mail ao aluno. | contrato legado, fluxo do painel; achados R1, R2, R10; DOC-R07, DOC-R09 | CI | Documentado | correção dos achados | BUSP.FINANCEIRO.CONFIRMAR | busp_pedidos, doc_documentos, doc_solicitacao_documentos | B8 |
| BUSP-R08 | O aviso de retirada só vale com o pedido emitido. Reenvio é explícito. O carimbo guarda quem enviou. Não há estado preso entre reservar e gravar. | contrato legado, achados G2 e G6 | CI | Documentado | correção dos achados | BUSP.PEDIDO.AVISAR | busp_pedidos, int_mensagens | B8 |
| BUSP-R09 | O painel conta análise e emissão como pendência da Graduação, o aguardando financeiro à parte e os emitidos sem aviso de retirada à parte. A ordem das listas é a data real. | contrato legado, painel dos servidores; achados G4 e R6 | CI | Documentado | vigente no legado, com o aviso de retirada visível | BUSP.PAINEL.RESUMO, BUSP.PEDIDOS.LISTAR | sol_solicitacoes, busp_pedidos | B8 |
| BUSP-R10 | Para usuário comum, Graduação e Contabilidade são exclusivas: o banco não admite os dois perfis vigentes. O administrador, pelo papel mestre já existente, opera os dois lados sem esses perfis. Quem não tem o perfil é recusado no worker. A Contabilidade não recebe identificador de arquivo. | responsável em 05/12/2026; DOC-R09 | DR | Confirmado | decidida para esta entrega | BUSP.FINANCEIRO.LISTAR, BUSP.FINANCEIRO.ABRIR, BUSP.FINANCEIRO.CONFIRMAR, BUSP.PEDIDO.EMITIR, ACE.PORTAL.CONFIGURAR | ace_perfil_operacoes, ace_mestres, doc_documentos | B8 |
| BUSP-R11 | Taxa, local, horário, prazo e dica da catraca saem de uma linha só, editável pela Graduação ou pelo administrador. A taxa inicial de perda ou extravio é R$ 18,38. Roubo ou furto com boletim que menciona o BUSP é isento. Local, horário, prazo e dica nascem vazios. | responsável em 05/12/2026; achado F13 | DR | Confirmado | decidida para esta entrega; o texto da dica continua em aberto | BUSP.CONFIGURACAO.SALVAR, BUSP.FORMULARIO.CONSULTAR | busp_configuracao | B8 |

### 5.19 Atendimento: cargos e configuração (`ate`)

Regras da arquitetura [CHAMADOS-ARQ-01 revisada](../chamados/rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md), com os mesmos códigos dela, na parte que as etapas 1A e 1B usam. As demais entram com a etapa que as implementar. A 1A depende da chave `CHAMADOS_1A`; a 1B, também de `CHAMADOS_1B` e da virada gravada pelo mestre. As duas nascem desligadas.

| ID | Regra | Fonte | Classe | Confiança | Estado | Operações | Tabelas | Testes |
|---|---|---|---|---|---|---|---|---|
| CAR-R01 | Chefia é uma pessoa, um setor e um período, com uma titular de cada vez. A mesma pessoa não acumula chefia nem menus exclusivos da Graduação e da Contabilidade na 2ª via do BUSP. O papel de mestre não conta como menu exclusivo: o mestre pode chefiar um setor. | CHAMADOS-ARQ-01 §2.5; N-03; responsável em 27/12/2026 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.GRAVAR | ate_chefias | 1A |
| CAR-R02 | O cargo abre os serviços do setor, com edição, enquanto estiver em vigor, sem administração do portal, sem acesso amplo a Pessoas e sem outro setor. Na 1A só é medido. Com as filas em vigor, abre de fato, menos onde houver bloqueio pessoal (0). | CHAMADOS-ARQ-01 §2.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | todas as que tocam pedido (worker/banco/alcance-declaracoes.mjs) | ate_chefias, ate_alcances_em_curso | 1B |
| CAR-R03 | Só o mestre cadastra e encerra a titular. A chefia configura o setor e não concede cargo nem menu. | CHAMADOS-ARQ-01 §2.5 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.GRAVAR | ate_chefias | 1A |
| CAR-R04 | A titular em exercício indica quem a substitui, e não quem substituirá outra chefia do setor. O mestre pode indicar em emergência. A indicação vale só para a nomeação e o período que a pessoa confirmou. Se um dos dois mudou antes de gravar, nada é gravado e a confirmação é pedida de novo. A escolha é entre as pessoas do setor com permissão compatível, com início e término. Bloqueio pessoal (0) em serviço do setor recusa a indicação e, se vier depois dela, suspende a substituição naquele setor, sem apagar o registro. A saída é trocar a pessoa (CAR-R12) ou retirar o bloqueio, que nunca sai sozinho. | CHAMADOS-ARQ-01 §2.5; CHAMADOS-COR-1A04, 29/12/2026 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.SUBSTITUIR, ATE.AFASTAMENTO.GRAVAR | ate_chefias | 1A |
| CAR-R05 | A substituição começa e termina sozinha, pelo relógio do banco, e só vale enquanto a chefia substituída estiver em vigência. Adiar a chefia para depois do começo de uma substituição é recusado. Quem substitui não indica outra substituição, e a titular não perde o cargo. | CHAMADOS-ARQ-01 §2.5 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.SUBSTITUIR, ATE.CHEFIA.GRAVAR | ate_chefias | 1A |
| CAR-R06 | Cada ato de quem substitui fica gravado como feito em substituição à chefia. | CHAMADOS-ARQ-01 §2.5 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.DESTINO.GRAVAR, ATE.PRAZO.GRAVAR, ATE.PARAMETRO.GRAVAR, ATE.AFASTAMENTO.GRAVAR | ate_historico | 1A |
| CAR-R07 | Afastar a chefia exige uma substituição que cubra o período todo e que valha: quem está com bloqueio, sem vínculo ou com acesso dos dois lados do BUSP não cobre. Cada nomeação que o afastamento atravessa precisa da sua, em qualquer setor e também quando a mesma pessoa é renovada na chefia. Quem substitui pode ser indicado junto com o afastamento, para uma nomeação e um período ditos no pedido. O servidor confere e não escolhe por conta própria. A exigência é a mesma ao registrar e ao levar o afastamento para datas novas. O afastamento já gravado continua valendo se a substituta ficar impedida depois, e dentro das datas dele dá para reduzir, mudar quem cobre os pedidos ou encerrar. Setor sem chefia em exercício aparece ao mestre. | CHAMADOS-ARQ-01 §2.5; CHAMADOS-COR-1A03, 28/12/2026, e COR-1A04, 29/12/2026 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.AFASTAMENTO.GRAVAR, ATE.CARGOS.CONSULTAR | ate_afastamentos, ate_chefias | 1A |
| CAR-R08 | O nome exibido do cargo é texto livre e não muda permissão. | CHAMADOS-ARQ-01 §2.5 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.GRAVAR | ate_chefias | 1A |
| CAR-R09 | Cargo e autorização são sempre de uma pessoa do cadastro, nunca de um setor nem de uma conta compartilhada. | CHAMADOS-ARQ-01 §2.5 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.GRAVAR, ATE.AUTORIZACAO.GRAVAR, ATE.PARECERISTA.GRAVAR | ate_chefias, ate_autorizacoes, ate_pareceristas | 1A |
| CAR-R10 | Encerrar um cargo não apaga nada: o histórico mostra quem ocupou, o período e quem concedeu. | CHAMADOS-ARQ-01 §2.5 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CARGOS.CONSULTAR | ate_chefias, ate_historico | 1A |
| CAR-R11 | A trava da CAR-R01 é conferida por quem grava, nos dois sentidos: ao dar cargo ou substituição e ao dar o menu. Vale a permissão efetiva, com a regra pessoal à frente da herança do setor, e contam os cargos já programados. | CHAMADOS-ARQ-01 §2.5; REV-18 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.GRAVAR, ATE.CHEFIA.SUBSTITUIR, ATE.SERVICO.SETOR, ACE.PORTAL.CONFIGURAR | ate_chefias, ace_portal_acessos | 1A |
| CAR-R12 | Trocar quem substitui a chefia é uma gravação só: a substituição que sai termina na hora, ou nem começa, a nova assume daqui para a frente e os afastamentos em aberto ligados à primeira passam para ela com as mesmas datas. Se a que sai já começou, a troca é contínua: a nova começa no instante em que ela termina, sem data futura. Se qualquer parte for recusada, nada muda. O passado, o bloqueio e o que já foi feito por quem sai ficam como estão. Vale quem pode indicar (CAR-R04). | CHAMADOS-COR-1A02 e COR-1A03, 28/12/2026 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CHEFIA.SUBSTITUIR | ate_chefias, ate_afastamentos | 1A |
| ATE-R01 | Todo pedido aberto que pede ação está em alguma fila ou em "Sem responsável". O critério é o do núcleo (`requer_acao_equipe`). Pedido em espera fica à parte, sem contar como pendência. A 2ª via do BUSP aparece em dois serviços, cada um com a própria situação, e a identificação pendente é outra fila do mesmo pedido. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.FILA.MINHA, ATE.FILA.CONSULTAR, ATE.PAINEL.CONSULTAR, ATE.VIRADA.CONSULTAR | ate_vw_fila | 1B |
| ATE-R02 | Pedido sem registro de responsável está em "Sem responsável". | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.PAINEL.CONSULTAR, ATE.FILA.CONSULTAR, ATE.ITEM.ATRIBUIR | ate_itens | 1B |
| ATE-R03 | Só recebe pedido quem tem vínculo ativo no setor do serviço e edição nele, pelo menu ou pelo cargo. Atribuir ou transferir nunca dá permissão a ninguém. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.ATRIBUIR, ATE.ITEM.TRANSFERIR, ATE.ITEM.DEVOLVER, ATE.ITEM.DESFAZER, ATE.LOTE.MOVER, ATE.DESTINO.LISTAR | ate_itens | 1B |
| ATE-R04 | Toda movimentação confere a versão do item. Se alguém mexeu antes, a segunda pessoa recebe conflito. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.ATRIBUIR, ATE.ITEM.TRANSFERIR, ATE.ITEM.DEVOLVER, ATE.ITEM.DESFAZER, ATE.LOTE.MOVER | ate_itens | 1B |
| ATE-R05 | Trocar o responsável não muda situação, prazo, ordem, datas, versão nem conteúdo do pedido. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.ATRIBUIR, ATE.ITEM.TRANSFERIR, ATE.ITEM.DEVOLVER, ATE.ITEM.DESFAZER, ATE.LOTE.MOVER | ate_itens, ate_movimentos | 1B |
| ATE-R06 | Toda movimentação registra quem era, quem ficou, de que setor saiu, em que setor ficou, quem fez, em que cargo, com qual autoridade, quando e o recado. A ordem entre mover e concluir é a do número do evento da auditoria. | CHAMADOS-ARQ-01 §3.1; ARQ-02 §3.1 (D-62) | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.ATRIBUIR, ATE.ITEM.TRANSFERIR, ATE.ITEM.DEVOLVER, ATE.ITEM.DESFAZER, ATE.LOTE.MOVER, ATE.ITEM.HISTORICO | ate_movimentos, ate_vw_conclusoes | 1B |
| ATE-R07 | O servidor comum age só no que está com ele, ou no que está aberto a todo o setor. Pedido de colega não aparece, não abre e não aceita gravação. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.FILA.MINHA e as que tocam pedido | ate_itens, ate_alcances_em_curso | 1B |
| ATE-R08 | Quem está ausente continua no painel, com a data de volta. Ao escolher para quem vai o pedido, a lista mostra a ausência e quem cobre. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.PAINEL.CONSULTAR, ATE.DESTINO.LISTAR | ate_afastamentos | 1B |
| ATE-R09 | Quem perdeu a permissão ou o vínculo com o setor não some com o pedido: ele conta em "Sem responsável" na mesma hora, e a rotina do dia registra a volta. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ROTINA.ACESSOS, ATE.PAINEL.CONSULTAR | ate_movimentos, ate_itens | 1B |
| ATE-R10 | Serviço que muda de setor leva junto os abertos, com registro. Cada um fica com quem está, se a pessoa também atende no setor novo; senão, vai para "Sem responsável" dele (ATE-R03). Na 2ª via do BUSP cada setor tem a própria linha: quando o pedido volta da Contabilidade, continua com quem estava. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.SERVICO.SETOR | ate_itens, ate_movimentos | 1B |
| ATE-R11 | Não existe "assumir" na rotina do servidor. A chefia que atende um pedido sem responsável fica com ele, na mesma gravação; se ele está com alguém, continua com essa pessoa. No serviço aberto a todo o setor, vale o mesmo para quem atende. O mestre atende sem ficar com o pedido. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | as que decidem pedido (worker/banco/alcance-declaracoes.mjs) | ate_movimentos, ate_itens | 1B |
| ATE-R12 | A camada de filas não guarda situação. Ela lê a situação do próprio pedido, então concluir no gerenciador basta. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.FILA.MINHA, ATE.PAINEL.CONSULTAR, ATE.VIRADA.CONSULTAR | ate_vw_fila | 1B |
| ATE-R13 | Nenhuma movimentação exige justificativa. O recado é opcional. | CHAMADOS-ARQ-01 §3.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.ATRIBUIR, ATE.ITEM.TRANSFERIR, ATE.ITEM.DEVOLVER, ATE.ITEM.DESFAZER, ATE.LOTE.MOVER | ate_movimentos | 1B |
| DIS-R01 | Cada serviço pertence a um setor e tem um destino: a chefia distribui, que é o inicial, direto para uma pessoa ou qualquer pessoa do setor (DIS-R11). | CHAMADOS-ARQ-01 §3.2; responsável em 28/12/2026 | DR | Confirmado | configurável com a chave da 1A; distribui com a chave da 1B e a virada | ATE.DESTINO.GRAVAR | ate_destinos, ate_servico_setores | 1A |
| DIS-R02 | No destino direto, o pedido novo vai para a pessoa; se ela estiver afastada, para quem cobre; sem cobertura, para Sem responsável. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | calculada com a chave da 1A; distribui com a chave da 1B e a virada | ATE.CONFIG.CONSULTAR | ate_destinos, ate_afastamentos | 1A |
| DIS-R03 | Mudar o destino vale para os próximos pedidos. O que está em andamento não se mexe. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.DESTINO.GRAVAR | ate_destinos | 1A |
| DIS-R04 | Afastamento tem início, término e, se a chefia quiser, quem cobre. Sem motivo, porque é dado pessoal. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.AFASTAMENTO.GRAVAR | ate_afastamentos | 1A |
| DIS-R05 | A fila atual só muda de mãos se a chefia pedir: ao registrar o afastamento ou depois, em lote. Na volta, nada retorna sozinho. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.AFASTAMENTO.GRAVAR, ATE.LOTE.MOVER | ate_movimentos, ate_itens | 1B |
| DIS-R06 | Lote é tudo ou nada, só dentro do setor, até 100 pedidos por gravação, com os identificadores num parâmetro JSON só. Cada pedido ganha a própria linha no histórico. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.LOTE.MOVER | ate_lotes, ate_movimentos | 1B |
| DIS-R09 | Se a pessoa do destino perder a permissão, a configuração mostra Pessoa sem acesso e o pedido novo fica sem responsável até a chefia trocar. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | calculada com a chave da 1A; distribui com a chave da 1B e a virada | ATE.CONFIG.CONSULTAR | ate_destinos | 1A |
| DIS-R10 | Não há rodízio automático. A tabela de modos aceita outro modo sem refazer nada, e foi assim que entrou o da DIS-R11. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.DESTINO.GRAVAR | ate_modos_destino | 1A |
| DIS-R11 | No destino "Qualquer pessoa do setor", o pedido novo fica aberto a todas as pessoas com vínculo no setor e permissão de alterar no serviço, seja quem for a chefia. Se ninguém tiver a permissão, a tela mostra Sem responsável. Setor em que todos os serviços usam esse destino não precisa de chefia. É o destino escolhido para a etapa financeira da 2ª via do BUSP; quem configura marca na tela. | Responsável em 28/12/2026 | DR | Confirmado | configurável com a chave da 1A; vale para os pedidos com a chave da 1B e a virada | ATE.DESTINO.GRAVAR, ATE.CONFIG.CONSULTAR, ATE.CARGOS.CONSULTAR | ate_destinos, ate_modos_destino | 1A |
| TRA-R01 | Transferir troca o responsável. Protocolo, mensagens, anexos, datas, versão e histórico do pedido ficam iguais. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.TRANSFERIR | ate_itens, ate_movimentos | 1B |
| TRA-R03 | O histórico interno guarda o responsável antes e depois, com autor e hora. O recado é opcional e aparece para quem recebeu. O assunto entra na etapa 2. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.TRANSFERIR, ATE.ITEM.HISTORICO | ate_movimentos | 1B |
| TRA-R04 | Só aparece como destino quem pode receber naquele serviço e naquele setor. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.DESTINO.LISTAR | pes_vinculos, ace_portal_acessos, ate_chefias | 1B |
| TRA-R05 | Quem transfere ou devolve deixa de ver o pedido na mesma gravação, e a tela avisa. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.TRANSFERIR, ATE.ITEM.DEVOLVER | ate_itens | 1B |
| TRA-R06 | "Desfazer" aparece por oito segundos e devolve o pedido a quem estava, se ninguém mexeu depois. Só desfaz quem fez, e o cargo usado precisa continuar em vigor. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.DESFAZER | ate_movimentos | 1B |
| TRA-R08 | Cada pedido de um lote guarda a própria movimentação, com o cargo de quem transferiu. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.LOTE.MOVER | ate_lotes, ate_movimentos | 1B |
| TRA-R09 | O servidor vê só os nomes e as ausências de quem pode receber. A chefia vê também quantas pendências cada pessoa tem. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.DESTINO.LISTAR | ate_itens | 1B |
| TRA-R10 | "Devolver à chefia" deixa o pedido em "Sem responsável" e fica na mesma janela, com recado opcional. | CHAMADOS-ARQ-01 §4.1 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.DEVOLVER | ate_itens, ate_movimentos | 1B |
| HIS-R01 | Nenhum pedido anterior recebe responsável por dedução. A virada não distribui nada. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.VIRADA.GRAVAR | ate_viradas, ate_itens | 1B |
| HIS-R02 | Enquanto não for atribuído, só a chefia do setor alcança o pedido anterior. O mestre alcança com registro. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.CONSULTAR | ate_viradas, ate_itens | 1B |
| HIS-R03 | Dos abertos antes da virada, a tela mostra quantos são e a data do mais antigo, por formulário. Quem recebe os novos aparece como sugestão. Nada acontece antes da prévia e da confirmação. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.CONSULTAR, ATE.ANTERIORES.PREVER | ate_vw_fila | 1B |
| HIS-R04 | Dos concluídos e importados, a chefia filtra por formulário, período, nome ou número USP, seleciona, escolhe a pessoa e a finalidade, confere a prévia e confirma. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.CONSULTAR, ATE.ANTERIORES.PREVER, ATE.ANTERIORES.ATRIBUIR | ate_lotes | 1B |
| HIS-R05 | Há duas finalidades para o pedido anterior concluído. Só consultar: a pessoa lê até uma data e não muda nada. Cuidar daqui em diante: passa a ser responsável. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.ATRIBUIR | ate_consultas, ate_itens | 1B |
| HIS-R06 | Atribuir pedido anterior não muda situação, datas, decisão, autor, mensagens, anexos, ciclos nem versão do pedido. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.ATRIBUIR | ate_itens | 1B |
| HIS-R07 | Atribuir pedido anterior não avisa o solicitante. Concluído atribuído não conta como pendência. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.ATRIBUIR | ate_itens | 1B |
| HIS-R08 | A atribuição de pedido anterior tem tipo próprio na movimentação e guarda autor, cargo, destino, finalidade, data de término, lote e o filtro usado, sem o nome buscado. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ITEM.ATRIBUIR | ate_movimentos, ate_lotes, ate_consultas | 1B |
| HIS-R09 | O lote segue a DIS-R06. Acima de 100, a tela divide em partes, cada uma com a própria prévia. Pedido que já tem responsável não entra: usa-se a transferência comum. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.PREVER, ATE.ANTERIORES.ATRIBUIR | ate_lotes | 1B |
| HIS-R10 | A chefia pode retirar a atribuição ou a consulta quando quiser, e o acesso termina na operação seguinte. A consulta também termina sozinha na data. O histórico guarda o começo e o fim. | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.RETIRAR | ate_consultas, ate_movimentos | 1B |
| HIS-R11 | Ter liberação de consulta não torna ninguém responsável. Pedido anterior sem responsável que for reaberto fica em "Sem responsável". | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.ATRIBUIR | ate_consultas | 1B |
| HIS-R12 | Nas duas finalidades, a pessoa escolhida já precisa poder atender naquele serviço. A atribuição não concede menu (ATE-R03). | CHAMADOS-ARQ-01 §3.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.ATRIBUIR, ATE.DIPLOMAS.ATRIBUIR | ate_consultas, ate_itens | 1B |
| DPL-R01 | O processo de diploma tem responsável próprio, separado do responsável pelo pedido de colação da mesma pessoa. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.DIPLOMAS.ATRIBUIR | ate_itens | 1B |
| DPL-R02 | Processo novo vindo de pedido de colação ou de encaminhamento segue o destino de Diplomas. O criado à mão fica com quem o cadastrou, se essa pessoa pode atender no setor. | CHAMADOS-ARQ-01 §3.5; N-04 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | COL.PEDIDO.ENVIAR, DIP.ENCAMINHAMENTO.*, DIP.PROCESSO.ADICIONAR | ate_movimentos, ate_itens | 1B |
| DPL-R03 | Processo que já existia na virada fica sem responsável até a chefia atribuir: uma colação inteira, só uma situação, só uma etapa ou uma seleção. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.CONSULTAR, ATE.DIPLOMAS.ATRIBUIR | ate_itens | 1B |
| DPL-R04 | Se os pedidos de colação daquela turma já estão com alguém, a prévia informa e sugere a pessoa. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.ANTERIORES.PREVER | ate_itens | 1B |
| DPL-R05 | Atribuir uma colação alcança só os processos que existem naquele momento. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.DIPLOMAS.ATRIBUIR | ate_lotes | 1B |
| DPL-R06 | Os pedidos de colação das mesmas pessoas só vão junto se a chefia marcar essa opção. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.DIPLOMAS.ATRIBUIR | ate_lotes | 1B |
| DPL-R07 | Atribuir não muda etapa, data, documento nem a marca de expedido. Concluir uma etapa não troca o responsável. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.DIPLOMAS.ATRIBUIR | dip_processos | 1B |
| DPL-R08 | Operação de Diplomas que envolve mais de um registro exige alcance em todos. Se faltar em um, nada é gravado. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | DIP.PEDIDO.VINCULAR, DIP.ENCAMINHAMENTO.EXECUTAR | ate_alcances_em_curso | 1B |
| DPL-R09 | O servidor vê, em cada colação, só os próprios processos e a contagem deles. A chefia vê todos. | CHAMADOS-ARQ-01 §3.5 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | DIP.PROCESSOS.LISTAR, DIP.RESUMO.CONSULTAR | ate_alcances_em_curso | 1B |
| PAR-R06 | O parecer vai sempre para a equipe, e só a equipe responde a quem pediu. Não existe habilitação de parecerista para responder direto. Substitui a resposta direta prevista na arquitetura, §6.2. | Responsável em 28/12/2026 | DR | Confirmado | decidida; os pareceres são da etapa 2B, e o cadastro da 1A já não tem a opção | ATE.PARECERISTA.GRAVAR | ate_pareceristas | 1A |
| CFG-R02 | Todo parâmetro tem um padrão seguro: a chefia distribui, o prazo é de 10 dias úteis e não há parecerista. | CHAMADOS-ARQ-01 §3.3 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CONFIG.CONSULTAR | ate_servicos, ate_parametros_tipos | 1A |
| CFG-R03 | Toda mudança guarda quem fez, quando, o valor antigo, o novo e desde quando vale. | CHAMADOS-ARQ-01 §3.3 | DR | Confirmado | decidida; em vigor com a chave da 1A | todas as escritas ATE | ate_historico | 1A |
| CFG-R04 | Mudança de configuração vale para a frente e nunca reescreve responsável, data prometida ou decisão de pedido que já existe. | CHAMADOS-ARQ-01 §3.3 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.SERVICO.SETOR, ATE.DESTINO.GRAVAR, ATE.PRAZO.GRAVAR, ATE.PARAMETRO.GRAVAR | ate_servico_setores, ate_destinos, ate_prazos, ate_parametros | 1A |
| CFG-R05 | A chefia em exercício configura o próprio setor. O mestre configura cargos e qualquer setor. | CHAMADOS-ARQ-01 §3.3 | DR | Confirmado | decidida; em vigor com a chave da 1A | ATE.CONFIG.CONSULTAR, ATE.DESTINO.GRAVAR, ATE.PRAZO.GRAVAR, ATE.PARAMETRO.GRAVAR, ATE.AFASTAMENTO.GRAVAR | ate_chefias | 1A |
| CFG-R06 | O servidor recusa prazo vazio ou zero, substituição sem término, pessoa sem vínculo ativo, setor no lugar de pessoa e duas titulares no mesmo período. | CHAMADOS-ARQ-01 §3.3 | DR | Confirmado | decidida; em vigor com a chave da 1A | todas as escritas ATE | ate_chefias, ate_prazos | 1A |
| CFG-R08 | A tela diz o efeito antes de salvar. Na substituição da chefia, o efeito dito traz a pessoa e as datas, e é só isso que pode ser gravado. | CHAMADOS-ARQ-01 §3.3; CHAMADOS-COR-1A04, 29/12/2026 | DR | Confirmado | decidida; em vigor com a chave da 1A | telas Cargos e Serviços e destinos | — | 1A |
| PRZ-R01 | Cada serviço usa o prazo do setor, um prazo próprio em dias úteis ou, em colação e diplomas, o calendário da cerimônia. A contagem é da etapa 4. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | configurável na 1A; contagem na etapa 4 | ATE.PRAZO.GRAVAR, ATE.PARAMETRO.GRAVAR | ate_prazos, ate_parametros | 1A |
| ESC-R01 | Um pedido só é alcançado pelo responsável, pela chefia em exercício no setor, pela equipe quando o serviço está aberto a qualquer pessoa do setor (DIS-R11), por quem tem consulta liberada, até a data, pelo solicitante e pelo mestre. Para os outros a resposta é a de um pedido que não existe. O parecer entra na etapa 3. Na 1A a regra só é calculada e contada; com as filas em vigor, ela recusa. | CHAMADOS-ARQ-01 §2.4 e §13.3 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | todas as que tocam pedido (worker/banco/alcance-declaracoes.mjs) | ate_alcances_em_curso | 1B |
| ESC-R02 | A conferência é do servidor, em toda leitura e em toda gravação, e se repete dentro da gravação, no instante do banco. A tela só mostra o que veio. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | todas as que tocam pedido | ate_alcances_em_curso | 1B |
| ESC-R03 | O menu do serviço, ou o cargo, abre a tela. O alcance decide quais pedidos aparecem nela. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | listas dos gerenciadores | ate_alcances_em_curso | 1B |
| ESC-R04 | Vale para lista, ficha, decisão, nota, aviso, anexo, busca, contagem, relatório e notificação, nos sete formulários e nos diplomas. Cada operação declara o alcance, e um teste falha se faltar. | CHAMADOS-ARQ-01 §2.4 e §13.3 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | worker/banco/alcance-declaracoes.mjs | ate_alcances_em_curso | 1B |
| ESC-R05 | Número também é informação: o servidor comum não recebe a quantidade de pedidos dos colegas nem o total do setor. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.FILA.MINHA, ATE.NOVIDADE.CONSULTAR, listas dos gerenciadores | ate_alcances_em_curso | 1B |
| ESC-R06 | Mudou o responsável, o cargo ou a data, o acesso muda na operação seguinte. Tela aberta, link antigo, bilhete de arquivo e aviso ainda na fila deixam de valer. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | todas as que tocam pedido; DOC.LEITURA.USAR; INT.TAREFA.RESERVAR | ate_alcances_em_curso, ate_avisos | 1B |
| ESC-R07 | Quem tem só leitura no serviço e conta de setor não recebem pedidos e não veem nenhum. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.FILA.MINHA, listas dos gerenciadores | ate_alcances_em_curso | 1B |
| ESC-R08 | Pedido concluído depois da virada continua com quem era responsável na conclusão. Se reabrir, volta para a mesma pessoa. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.FILA.MINHA | ate_itens | 1B |
| ESC-R09 | Pedido sem responsável, inclusive o anterior à virada, só a chefia do setor alcança, a não ser no serviço aberto a todo o setor. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | ATE.FILA.CONSULTAR, ATE.ANTERIORES.CONSULTAR | ate_itens | 1B |
| ESC-R10 | A recusa fica registrada, sem o conteúdo do pedido. O acesso do mestre a pedido que não está com ele também, com a autoridade usada. | CHAMADOS-ARQ-01 §2.4 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | todas as que tocam pedido (worker/banco/alcance-declaracoes.mjs) | aud_eventos | 1B |
| AVI-R11 | Quando o pedido muda de mãos, o aviso por e-mail à equipe que ainda não saiu é cancelado na mesma gravação. Antes de entregar a tarefa ao adaptador, o banco confere de novo se a pessoa ainda responde pelo pedido. O que o adaptador já reservou sai e é registrado como enviado. Na 1B nenhuma operação cria esse aviso: a regra é provada com uma fila de teste. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a chave da 1B e a virada | movimentações do módulo ate, INT.TAREFA.RESERVAR | ate_avisos, int_tarefas, int_mensagens | 1B |
| DIS-R07 | O que a equipe registra fica com quem registrou, se essa pessoa pode atender no setor do assunto. Quem digitou nunca aparece como quem pediu. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.REGISTRAR, DIP.PROCESSO.ADICIONAR | ate_itens | 2 |
| DIS-R08 | Mudar para assunto de outro setor leva o pedido à entrada daquele setor, sem mostrar as pessoas de lá. O mesmo vale para o BUSP quando vai à Contabilidade. | CHAMADOS-ARQ-01 §3.2 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.MUDAR_ASSUNTO | ate_itens, ate_movimentos | 2 |
| CHA-R01 | Abrir exige contato confirmado, assunto, resumo de uma linha e mensagem. Arquivo é opcional. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.ENVIAR | cha_chamados | 2 |
| CHA-R02 | O protocolo só aparece depois da gravação. Repetir o envio devolve o mesmo protocolo. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.ENVIAR | cha_chamados, cha_sequencias_protocolo | 2 |
| CHA-R03 | A gravação do chamado não depende do arquivo. Se um falhar, o pedido existe e a tela mostra qual falta. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.ENVIAR, DOC.ANEXO.LIBERAR | cha_mensagem_documentos | 2 |
| CHA-R04 | Existe sempre a opção "Outro assunto, ou não sei". Ninguém deixa de pedir por não saber classificar. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.FORMULARIO.CONSULTAR, CHA.ASSUNTO.GRAVAR | cha_assuntos | 2 |
| CHA-R05 | Se o assunto tem formulário próprio, a tela oferece o formulário antes. Quem preferir pode seguir com "Minha dúvida é outra". | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.FORMULARIO.CONSULTAR | cha_assunto_formularios | 2 |
| CHA-R06 | Mensagem enviada não se edita nem se apaga. Corrige-se com outra mensagem. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | todas as que gravam mensagem | cha_mensagens | 2 |
| CHA-R07 | Nota interna fica numa tabela própria, sem coluna de visibilidade, separada da conversa pública. Nenhuma consulta de quem pediu ou do parecerista lê essa tabela. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.ANOTAR, CHA.CHAMADO.CONSULTAR | cha_notas_internas | 2 |
| CHA-R08 | Arquivo da equipe só chega ao solicitante se estiver ligado a uma mensagem pública. Arquivo solto é interno. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.CONSULTAR | cha_mensagem_documentos, cha_internos_documentos | 2 |
| CHA-R09 | A resposta leva o número da última mensagem que a pessoa viu. Se chegou outra depois, inclusive um complemento, a resposta não sai e o rascunho fica. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.RESPONDER, CHA.CHAMADO.ENCERRAR | cha_chamados, cha_mensagens | 2 |
| CHA-R10 | Quem pediu escreve ao abrir, ao responder a uma pergunta, ao complementar e ao reabrir. A resposta a uma pergunta devolve o chamado a "Para fazer" do mesmo responsável. O complemento segue a seção 5.3. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.ENVIAR, CHA.PEDIDO.RESPONDER, CHA.PEDIDO.COMPLEMENTAR | cha_mensagens | 2 |
| CHA-R12 | Mudar o assunto é opcional. Ninguém precisa reclassificar para responder ou concluir. Quando mudar, mantém protocolo, conversa, anexos, data de abertura e o prazo em curso. O assunto anterior fica no histórico. O prazo do assunto novo só vale se o pedido for reaberto depois. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.MUDAR_ASSUNTO | cha_classificacoes, cha_chamados | 2 |
| CHA-R13 | Chamado que deveria ser formulário é encerrado como "Orientado", com o link. Nada é convertido. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.ENCERRAR | ate_ciclos | 2 |
| CHA-R14 | Chamado repetido é encerrado como "Duplicado" e aponta para o principal. O vínculo só a equipe vê. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.ENCERRAR | cha_chamados | 2 |
| CHA-R15 | Registrar pela equipe exige só quem pediu e o que pediu, sem e-mail nem conta de quem pediu. Quem digitou fica como responsável e nunca como solicitante. Canal e assunto são opcionais. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.REGISTRAR | cha_chamados | 2 |
| CHA-R16 | Nenhum texto do solicitante aparece no e-mail, no log ou no título da página do navegador. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | todas as do módulo cha | int_mensagens | 2 |
| CHA-R17 | Dúvida resolvida na hora, por qualquer canal, não precisa de registro. O sistema não cobra nem mede isso. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | nenhuma | cha_chamados | 2 |
| CHA-R18 | Todo arquivo da equipe nasce marcado como pessoal, a menos que a pessoa diga o contrário. O envio de arquivo pela equipe é da etapa 3. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.RESPONDER | cha_mensagem_documentos | 2 |
| CHA-R19 | Há assuntos que só a equipe usa para classificar. Eles não aparecem para quem pede. | CHAMADOS-ARQ-01 §3.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.FORMULARIO.CONSULTAR | cha_assuntos | 2 |
| PRZ-R02 | Todo chamado tem data. Quem pediu só pode aguardar se souber até quando. Se o assunto não tiver prazo próprio, vale o do setor; se o setor não tiver, vale o geral. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.ENVIAR, CHA.CHAMADO.REGISTRAR | ate_ciclos, ate_prazos | 2 |
| PRZ-R03 | A contagem começa no dia útil seguinte ao da abertura. Sábado, domingo e dia cadastrado como sem expediente não contam. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | as que abrem, retomam ou reabrem | ate_ciclos, ins_dias_sem_expediente | 2 |
| PRZ-R04 | Incluir ou retirar um dia sem expediente recalcula os prazos abertos, com registro do valor antigo. Não mexe em nova previsão informada pela equipe. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | INS.DIAS.GRAVAR | ate_ciclos, ate_prazos_historico | 2 |
| PRZ-R05 | Mudar o prazo na configuração vale para os pedidos abertos a partir dali. Quem já recebeu uma data continua com ela. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.PRAZO.GRAVAR | ate_ciclos | 2 |
| PRZ-R06 | Mudar de responsável, de setor ou de assunto não mexe no prazo em curso. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.ITEM.TRANSFERIR, CHA.CHAMADO.MUDAR_ASSUNTO | ate_ciclos | 2 |
| PRZ-R07 | Em `AGUARDANDO_SOLICITANTE`, o sistema guarda quantos dias úteis faltavam. Na volta, a contagem recomeça no dia útil seguinte, com esse saldo. Se o prazo já tinha vencido, o pedido volta como vencido, e a equipe pode informar nova previsão. Enquanto a resposta não vem, não há botão de cobrar. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.RESPONDER, CHA.PEDIDO.RESPONDER, CHA.CHAMADO.RETOMAR | ate_pausas | 2 |
| PRZ-R08 | Aguardar outra área ou um parecer não para o relógio. Vencido o prazo, o pedido volta a "Para fazer" e conta como atrasado, mesmo sem o lembrete ter chegado. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.ROTINA.LEMBRAR | cha_chamados | 2 |
| PRZ-R09 | A linha da fila mostra a idade do pedido. "Vence hoje" aparece no próprio dia. O vermelho, só depois de vencido. | CHAMADOS-ARQ-01 §5.1 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.FILA.MINHA, ATE.FILA.CONSULTAR | ate_ciclos | 2 |
| PRZ-R10 | Quem pediu vê, na primeira linha da tela, a situação e a data. O recibo leva a mesma data. | CHAMADOS-ARQ-01 §5.2 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.CONSULTAR | ate_ciclos | 2 |
| PRZ-R11 | Dentro do prazo, a tela diz "É só aguardar" e que o aviso chega por e-mail. Não há botão de cobrar nem convite a perguntar pelo andamento. O que se oferece é acrescentar informação ou arquivo. | CHAMADOS-ARQ-01 §5.2 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.CONSULTAR | ate_ciclos | 2 |
| PRZ-R12 | O WhatsApp e o balcão continuam, com o mesmo prazo. Perguntar por lá não faz o pedido andar mais rápido. | CHAMADOS-ARQ-01 §5.2 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | nenhuma | cha_chamados | 2 |
| PRZ-R13 | Vencido o prazo, aparece "Cobrar resposta": um clique, sem texto. O pedido vai ao alto da fila do responsável, com a etiqueta "Cobrou", e conta como atrasado no cartão que a chefia vê. Nova cobrança só depois do intervalo configurado, que nasce em 5 dias úteis. A tela mostra a partir de quando. | CHAMADOS-ARQ-01 §5.4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.COBRAR | ate_cobrancas | 2 |
| PRZ-R14 | Se o caso vai demorar, o responsável informa uma nova data e uma frase para quem pediu. A data anterior não se apaga, e o atraso interno continua contado pela primeira. A cobrança passa a seguir a data nova. A data precisa ser um dia útil futuro. Se houver pausa depois, as duas contagens param e voltam juntas. | CHAMADOS-ARQ-01 §5.5 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.PREVISAO | ate_previsoes | 2 |
| PRZ-R15 | Responder dentro do prazo de reabertura, que nasce em 10 dias corridos, reabre o chamado com o mesmo protocolo e o mesmo responsável. Se ele não estiver mais ativo, vai para "Sem responsável". Começa um ciclo novo, com o prazo vigente do assunto. | CHAMADOS-ARQ-01 §5.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.RESPONDER | ate_ciclos, ate_itens | 2 |
| PRZ-R16 | Depois desse prazo, o botão passa a ser "Fazer novo pedido sobre este". O novo nasce ligado ao antigo, e só a equipe vê a ligação. | CHAMADOS-ARQ-01 §5.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.ENVIAR | cha_chamados | 2 |
| PRZ-R17 | O encerramento por falta de resposta nasce desligado. A equipe encerra à mão. O desfecho está reservado, e nenhuma operação o grava. | CHAMADOS-ARQ-01 §5.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | nenhuma: a rotina não foi criada | ate_desfechos | 2 |
| PRZ-R18 | Pedido encerrado não é apagado. | CHAMADOS-ARQ-01 §5.6 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | todas as do módulo cha | cha_chamados | 2 |
| CMP-R01 | Enquanto o chamado estiver aberto, quem pediu pode acrescentar informação e arquivos quantas vezes precisar, sem intervalo mínimo e sem justificar. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.COMPLEMENTAR | cha_mensagens | 2 |
| CMP-R02 | O complemento entra na conversa pública, marcado como "Complemento" para a equipe e "acrescentado" para quem pediu. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.COMPLEMENTAR | cha_mensagens | 2 |
| CMP-R03 | Não muda a data, a situação, o responsável nem a posição na fila. Não é cobrança. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.COMPLEMENTAR | cha_chamados, ate_ciclos | 2 |
| CMP-R04 | Não manda e-mail à equipe. A fila mostra "Complemento", ou "3 complementos", até alguém abrir o pedido. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.COMPLEMENTAR, ATE.FILA.MINHA | cha_vistos | 2 |
| CMP-R05 | Se chegar enquanto a equipe escreve, a resposta fica retida para a pessoa ler antes de enviar (CHA-R09). | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.RESPONDER | cha_chamados | 2 |
| CMP-R06 | Em "Precisamos de você", só existe o campo de resposta. O que a pessoa escrever ali é a resposta, e o prazo volta a contar. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.RESPONDER | cha_mensagens | 2 |
| CMP-R07 | Se a informação nova exigir mais tempo, o servidor informa uma nova previsão (PRZ-R14). O sistema não muda a data sozinho. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.PREVISAO | ate_previsoes | 2 |
| CMP-R08 | Os limites fixos são só os técnicos: 4.000 caracteres por mensagem, 10 MB por arquivo, três formatos e 5 arquivos em cada envio, com novo envio permitido em seguida. Não há teto de mensagens, de arquivos nem de volume por chamado. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.COMPLEMENTAR | cha_mensagens, cha_mensagem_documentos | 2 |
| CMP-R09 | O controle de ritmo protege a infraestrutura e nunca recusa um pedido legítimo. Quando o mesmo pedido passa de 10 envios em uma hora ou de 200 MB em um dia, a tela mostra uma verificação contra robôs. Feita a verificação, o envio segue na hora, com o texto e os arquivos que já estavam ali, e a contagem recomeça. Se a verificação falhar ou estiver fora do ar, a pessoa espera no máximo dez minutos, com tudo guardado, e envia. Os dois números são ajustáveis no servidor, pelo uso medido. | CHAMADOS-ARQ-01 §5.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.COMPLEMENTAR, CHA.PEDIDO.RESPONDER | cha_verificacoes | 2 |
| AVI-R01 | A partir da etapa 2, o e-mail a quem pede deve sair como `noreply@usp.br`. Enquanto esse envio não estiver provado, a rota de hoje continua e o texto diz para falar pelo portal, e não pelo e-mail. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | envio de e-mail do adaptador | int_mensagens | 2 |
| AVI-R03 | Nenhum texto, em português ou em inglês, pede resposta por e-mail. Os avisos que hoje dizem "responda a este e-mail" (`trp-aviso.mjs:21`, `exc-aviso.mjs:21`, `modulos/dip.mjs:47` e `modulos/busp.mjs:140`) passam a apontar para o pedido no portal. A única exceção é a tela de quem não consegue entrar, que precisa continuar mostrando um contato. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | todas as que avisam quem pediu | int_mensagens | 2 |
| AVI-R04 | O e-mail leva a pessoa ao próprio pedido, por um botão com UUID (`#/pedidos/<id>`), compatível inclusive com os 5 módulos que têm `prefixo_protocolo = NULL`. Se a sessão venceu, ela entra e cai no mesmo lugar. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | todas as que avisam quem pediu | int_mensagens | 2 |
| AVI-R05 | Onde a equipe escreve uma mensagem livre ao aluno, a tela lembra que ele não consegue responder por e-mail. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.RESPONDER e avisos dos gerenciadores | int_mensagens | 2 |
| AVI-R06 | Quem não consegue entrar no portal não fica sem saída. Pedido registrado em nome de externo não dispara aviso automático enquanto a pessoa não tiver acesso; a equipe responde pelo e-mail institucional, como hoje. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.REGISTRAR | cha_chamados | 2 |
| AVI-R08 | O e-mail diz que há novidade no pedido e traz o botão. Não leva texto da conversa, CPF, número USP nem anexo. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | todas as que avisam quem pediu | int_mensagens | 2 |
| AVI-R09 | Duas respostas seguidas em menos de dez minutos geram um aviso só. Concluir com resposta ou documento gera só o e-mail de conclusão. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.CHAMADO.RESPONDER | cha_notificacoes, int_tarefas | 2 |
| AVI-R10 | O aviso de que o pedido já está com a equipe espera dez minutos. Se a primeira resposta sair nesse intervalo, ou se a distribuição for desfeita, ele é cancelado. Nunca sai duas vezes no mesmo pedido. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.ITEM.ATRIBUIR, ATE.ITEM.DESFAZER | cha_notificacoes, int_tarefas | 2 |
| AVI-R12 | Quem pediu lê "Serviço de Graduação" no lugar do nome de quem atende. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.CONSULTAR | cha_mensagens | 2 |
| AVI-R13 | Não há e-mail de atraso por pedido para a equipe. A chefia pode ligar um resumo diário, desligado por padrão: no máximo um por dia útil, só quando houver pedido sem responsável há mais de um dia útil, com a contagem e o link. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.ROTINA.RESUMIR, ATE.AVISO.GRAVAR | ate_avisos_setor, ate_resumos | 2 |
| AVI-R14 | O aviso a colega e a quem dá parecer sai com a mesma regra de remetente dos demais. O aviso do BUSP à Contabilidade é a exceção: é um e-mail de trabalho, aceita resposta e não leva o CPF. | CHAMADOS-ARQ-01 §7.3 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | BUSP.PEDIDO.ENVIAR, BUSP.ALUNO.CANCELAR, movimentações do módulo ate | int_mensagens | 2 |
| SAT-R01 | Avalia quem pediu, com a própria conta. O servidor confere o direito pelo pedido, em toda gravação. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR | ate_avaliacoes | 2 |
| SAT-R02 | Podem ser avaliados os ciclos concluídos como Atendido, Orientado ou Não atendido, e também os cancelados. Ficam fora só Duplicado, porque a avaliação é a do pedido principal, e Sem resposta. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR | ate_desfechos, ate_avaliacoes | 2 |
| SAT-R03 | Uma avaliação por ciclo, sem edição e sem exclusão pela tela. Reabrir e concluir de novo permite uma nova, e a anterior continua. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR | ate_avaliacoes | 2 |
| SAT-R04 | Envio repetido não cria outra avaliação e devolve a que já existe. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR | ate_avaliacoes | 2 |
| SAT-R05 | A tela envia o número do ciclo que mostrou. Se o pedido foi reaberto nesse meio-tempo, o servidor recusa, explica e preserva o texto digitado. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR | ate_ciclos | 2 |
| SAT-R06 | O prazo é de 30 dias corridos depois da conclusão, ou até o pedido reabrir. Não há lembrete. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR | ate_ciclos | 2 |
| SAT-R07 | O comentário tem até 1.000 caracteres e é tratado sempre como texto. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR, ATE.AVALIACAO.EXPORTAR | ate_avaliacoes | 2 |
| SAT-R08 | Pedido registrado pela equipe para quem não tem conta não recebe convite. Quem digitou nunca avalia. Quem era responsável na conclusão também não avalia o próprio atendimento. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.ENVIAR | cha_chamados | 2 |
| SAT-R09 | O convite vai no aviso "Pedido concluído", que já existe, e na página do pedido. Quando a própria pessoa cancela, ele aparece na tela que confirma o cancelamento. Nenhum e-mail novo. O e-mail não leva nota nem comentário. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.CONSULTAR | cha_notificacoes | 2 |
| SAT-R10 | Convite oferecido é aviso de conclusão enviado, cancelamento feito pela própria pessoa ou, se o e-mail falhou, a própria avaliação recebida pela página. Cada conclusão conta uma vez. O portal não registra quem viu nem quem dispensou. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.LISTAR | cha_notificacoes, cha_eventos, ate_avaliacoes | 2 |
| SAT-R11 | A avaliação nunca atrasa nem condiciona o download, a resposta ou a reabertura. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | CHA.PEDIDO.CONSULTAR | ate_avaliacoes | 2 |
| SAT-R12 | Nota e comentário não aparecem na ficha, na fila, nos avisos, na busca nem na auditoria do pedido. A regra vale para o dado no servidor, e não só para a tela. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | todas as que leem pedido | ate_avaliacoes | 2 |
| SAT-R13 | Assunto restrito: a avaliação é gravada, mas não entra em lista nem planilha. | CHAMADOS-ARQ-02 §4 | DR | Confirmado | decidida; em vigor com a entrada dos chamados aberta | ATE.AVALIACAO.LISTAR, ATE.AVALIACAO.EXPORTAR | cha_assuntos | 2 |

## 6. Histórico do registro

| Data | Mudança |
|---|---|
| 30/12/2026 | Chamados, etapa 2: entram as regras dos chamados, de prazo, complemento e cobrança, dos avisos a quem pediu e da avaliação (CHA, PRZ, CMP, AVI e SAT), com as DIS-R07 e DIS-R08. Valem com a entrada dos chamados aberta, que nasce desligada |
| 30/12/2026 | Chamados, etapa 1B: entram as regras de fila, distribuição, transferência, alcance, pedidos anteriores, diplomas e avisos à equipe (TRA, DPL, HIS, ESC e AVI-R11), e a INT-R08, do e-mail parado na fila. CAR-R02, ESC-R01 e ESC-R10 deixam de ser só medidas quando as filas estão em vigor |
| 29/12/2026 | Frente B dos chamados: BUSP-R03 e BUSP-R05 revistas. O CPF sai dos dois avisos ao Serviço Técnico de Apoio Financeiro, o que substitui a confirmação de 05/12/2026, e a resposta deixa de impedir o envio quando o e-mail do aluno não é da USP (AVI-R14) |
| 28/12/2026 | Chamados, etapa 1A: entram as regras de cargo, distribuição, configuração, prazo e alcance usadas pelo módulo `ate`, com os códigos da arquitetura CHAMADOS-ARQ-01 |
| 05/12/2026 | B8: o responsável aprovou o cancelamento. O aluno cancela na janela do próprio caso; a perda exige a declaração de Pix e avisa a Contabilidade; um pagamento posterior reativa o pedido. BUSP-R05 atualizada. A dica da catraca continua em aberto |
| 05/12/2026 | B8: o responsável confirmou a taxa de R$ 18,38, o CPF no aviso ao Serviço Técnico de Apoio Financeiro, a exclusividade dos perfis e o nome oficial. BUSP-R11 registrada. A dica da catraca e o cancelamento de perda continuam em aberto |
| 05/12/2026 | B8: BUSP-R01 a BUSP-R10, lidas do contrato da 2ª via e da orientação de acesso da Contabilidade |
| 12/11/2026 | Criação do registro na rodada 1: 149 regras em 17 domínios, 6 fichas completas |
| 12/11/2026 | Revisão na mesma rodada: fontes de INT-R02 e INT-R03 ampliadas, porque os formulários da exclusão, dos trancamentos e da habilitação também enviam recibo "não responder" e mantêm o pedido quando o recibo falha |
| 12/11/2026 | Revisão na mesma rodada: INS-R06 registrada. O tipo de pedido deixou de apontar um serviço no catálogo, porque o serviço é dado de cada ambiente (ADR-B009); o vínculo passou a ser o módulo |
| 12/11/2026 | Revisão na mesma rodada: TRT-R08 e TRT-R09 registradas, lidas no formulário 1.3 do trancamento total |
| 12/11/2026 | Revisão na mesma rodada: INT-R02 restrita aos recibos e INT-R07 registrada, porque os avisos dos gerenciadores aceitam resposta no endereço do Serviço (153 regras) |
| 12/11/2026 | Revisão na mesma rodada: COL-R02, COL-R09, COL-R13, COL-R14 e DIP-R02 ajustadas à regra R5 da [ARQUITETURA.md](ARQUITETURA.md), seção 4 (leitura e composição na direção das dependências): a conferência iniciada passou a ser uma marca em `col_pedidos`, gravada por `dip`; o encaminhamento automático, uma reação de `dip`; a rejeição da identificação, um papel em `sol_estados`. Nenhuma regra nova |
| 13/11/2026 | Revisão na mesma rodada, ao escrever o README de currículos contra o código do legado: EC-R14 a EC-R17 e RC-R08 a RC-R10 registradas (oferta ajustada e sucessão de currículos; conferência dos valores lidos por OCR; lista de disciplinas por unidade; exclusão; ativação, edição e cópia de conjuntos; um requisito ativo por critério). EC-R06, EC-R07 e EC-R09 passaram a apontar o serviço da oferta efetiva e a ficha gravada numa operação só; fontes F12 e F13 ampliadas (160 regras) |
| 13/11/2026 | Revisão na mesma rodada, ao escrever o README da grade horária contra o código do legado: GH-R14 registrada (auditoria da grade aberta a leitores e administradores da Estrutura), com a operação `GH.AUDITORIA.CONSULTAR`; fonte F12 ampliada (161 regras) |
| 15/11/2026 | Revisão na mesma rodada, ao comparar a proposta com as prévias visuais do main: o estado de GH-R08 passou a citar a DP-29 (grade pública na hora ou só a versão publicada). Nenhuma regra nova (161 regras) |
| 15/11/2026 | Mandato 01 da P0 do banco, depois do achado B-01 da auditoria independente: ACE-R09 registrada, com ficha (a autorização vale dentro da transação que grava, não só na checagem prévia do Worker); fonte PLAT ampliada; cenários C1 a C12 (162 regras, 7 fichas) |
| 15/11/2026 | Mandato 02 da P0 do banco, depois da reauditoria: ficha da ACE-R09 revista (a vigência da atribuição e a expiração da sessão valem no instante da decisão, lido do relógio do banco; início inclusivo, fim e expiração exclusivos); cenários C1 a C13. Nenhuma regra nova (162 regras, 7 fichas) |
| 22/11/2026 | Mandato 12 do P3 (D-048): ACE-R02 ampliada às contas `@gmail.com` admitidas em `ace_admissoes` (migration 0046); ACE-R07 restrita à rota Workspace, com a conta vinculada sozinha sem operações de perfil até a confirmação (recomendação do autor). Nenhuma regra nova |
| 01/12/2026 | B3 do cronograma de migração: EC-R20 a EC-R22 e PES-R09 registradas (carga da planilha DISCIPLINAS com plano, consulta restrita dos formulários, pedido histórico preservado; exportação inteira da lista de pessoas) |
| 01/12/2026 | Segunda parte do B3, a pedido do responsável (carga completa da planilha): EC-R23 registrada (oferta por habilitação e requisitos vindos da planilha) |
| 01/12/2026 | B4 do cronograma (Exclusão de disciplinas): decisão por disciplina escolhida pelo responsável; EXC-R12 a EXC-R14 registradas; EXC-R05 e EXC-R08 revistas (a correção de uma disciplina devolve o pedido a pendente) |
| 01/12/2026 | B5 do cronograma (Trancamento parcial): TRP-R06 deixa de ser lacuna (decisão por disciplina, trancada ou indeferida, como na Exclusão); novas TRP-R08 (reabrir para corrigir engano) e TRP-R09 (aviso separado com o resultado de cada disciplina); migration 0057. |
| 01/12/2026 | B6 do cronograma (Regras curriculares e simulador): migration 0058; RC-R11 (descartar rascunho) e RC-R12 (carga da planilha pelo operador, com plano) registradas; a validação da ativação vem com a consulta do conjunto (RC.CONJUNTOS.CONSULTAR), sem operação própria. |
| 01/12/2026 | Anexos, antes do B7: DOC-R05 a DOC-R08 decididas pelo responsável (arquivo só no Drive, banco só com IDs; Drive do setor dono, hoje só o GRADIP; pasta por aluno, inclusive para o que a Contabilidade envia no BUSP; aluno sem acesso ao Drive); DOC-R09 (setor parceiro anexa pelo portal, sem entrar no Drive) proposta, aguardando confirmação. |
| 01/12/2026 | Conexão dos anexos com o Drive, antes do B7: DOC-R09 confirmada pelo responsável; DOC-R10 registrada (pasta do aluno achada, reaproveitada ou criada como "Nome completo Nº USP"); migration 0059 (pasta dos alunos, ligação do anexo ao pedido, consulta dos próprios documentos). |
| 02/12/2026 | Anexos dos formulários: DOC-R11 decidida pelo responsável (anexo só pelo campo do formulário, nome dado pelo servidor no envio, "Meus documentos" só leitura, anexos na ficha da equipe com a prévia do Drive); migration 0060 (`DOC.ANEXO.LIBERAR`). |
