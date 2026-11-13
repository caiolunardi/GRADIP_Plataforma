# Inventário das fontes de dados do legado

> **Estado: levantamento da rodada 1 (12/11/2026).** Entregáveis 1 e 2 do mandato. Fonte: repositório `Sistemas_IPUSP_GoogleScript`, main `a08959c` de 11/11/2026, lido sem nenhuma alteração. Nenhuma planilha real foi aberta, nenhum dado real foi lido e nenhum ID real foi copiado: as estruturas vêm da documentação e do código. Os códigos F01 a F17 das evidências estão em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção 2. A matriz de produtores e consumidores está em [MAPA_DE_DEPENDENCIAS.md](MAPA_DE_DEPENDENCIAS.md), seção 2.

## 1. Método e níveis de confiança

O mandato (seção 2.3) pede não presumir equivalência entre código documentado, versionado, em PR, implantado, comportamento observado e regra aprovada. Cada ficha diz em que estado está a versão lida:

| Estado da versão | Significado |
|---|---|
| implantada | o responsável registrou a publicação (no `/exec` ou no editor) |
| no main, não implantada | versionada e revisada, sem publicação registrada |
| fora do main | só em branch ou PR |
| fora do repositório | código não versionado; só o comportamento relatado ou os arquivos entregues |

Confiança de cada contrato, como no mandato: **Confirmado** (lido no código), **Documentado** (lido na documentação do legado, sem conferência no código), **Proposto** (desenho de versão futura), **Desconhecido**.

## 2. Recursos do ID_INDEX

O ID_INDEX é uma planilha cuja primeira aba tem Chave, Tipo, ID de Produção e ID de Homologação; a coluna de homologação só vale com a propriedade `AMBIENTE = homologacao`. Chave repetida ou sem ID é erro (F01). As chaves:

| Chave | Recurso | Quem grava | Destino na plataforma |
|---|---|---|---|
| PLANILHA_ALUNOS | cadastro de alunos | Pessoas; autocadastro da colação legada; "ID da Pasta" pelo Diplomas | `pes_pessoas`, `pes_emails`, `pes_vinculos_aluno`, `doc_pastas` |
| PLANILHA_DOCENTES | cadastro de docentes | manual | `pes_pessoas`, `pes_vinculos` |
| SERVIDORES | cadastro de servidores e setores | manual | `pes_*`; setores em `ins_unidades` e `ace_identidades` |
| PERMISSOES_DE_ACESSO | listas de acesso por sistema (abas) | manual | `ace_atribuicoes` |
| PERIODOS | janelas dos formulários | Painel dos servidores | `ins_servicos`, `ins_janelas` |
| REGRAS_CURRICULARES | conjuntos de regras e análises de histórico | Painel dos servidores; Diplomas (só ANALISE_HISTORICO) | `rc_*`, `dip_analises_historico` |
| DISCIPLINAS | base única de disciplinas | Estrutura Curricular | `ec_disciplinas`, `ec_codigos_anteriores`, `ec_ofertas` |
| ESTRUTURA_CURRICULAR | currículos, ofertas, requisitos, importações | Estrutura Curricular | `ec_*` |
| EXCLUSAO_DISCIPLINAS | respostas da exclusão | formulário; gerenciador fora do repositório | `sol_solicitacoes`, `exc_*` |
| TRANCAMENTO_PARCIAL_MATRICULA | respostas do trancamento parcial | formulário; gerenciador fora do repositório | `sol_solicitacoes`, `trp_*` |
| TRANCAMENTO_TOTAL_MATRICULA | respostas do trancamento total | formulário; gerenciador | `sol_solicitacoes`, `trt_pedidos` |
| ABERTURA_HABILITACOES | respostas da abertura de habilitação | formulário 2.0; gerenciador 2.1 | `sol_solicitacoes`, `hab_*` |
| PEDIDOS_COLACAO | protocolos da colação 2.0 | formulário 2.0; Pessoas (decisões); Diplomas (encaminhamentos) | `sol_*`, `col_*`, `dip_encaminhamentos` |
| PASTA_PROVISORIOS_COLACAO | pasta dos documentos ainda não encaminhados | formulário 2.0 | `doc_pastas` (PROVISORIA_PEDIDO) |
| EMISSAO_DIPLOMAS | aba Diplomas e aba INFOS | Gerenciador de Diplomas; formulário legado | `dip_*` |
| PASTA_RAIZ_ALUNOS | pasta das pastas dos alunos | Diplomas | `doc_pastas` (RAIZ) |
| TEMPLATE_OFICIO_ID, TEMPLATE_CERTIFICADO_ID, TEMPLATE_FORMANDOS_ID | modelos do Google Docs | manual | configuração do adaptador; tarefa `DOCS.DOCUMENTO.GERAR` |
| GRADE_HORARIA_PREENCHIMENTO | planilha das secretarias do semestre | Estrutura (envio); secretarias | `gh_grades`, `gh_linhas` |
| INDEX_GRADE_HORARIA_VERSOES_ANTERIORES | índice das grades anteriores | Estrutura | `gh_grades` ENCERRADA (DP-13) |
| BACKUP_GRADES_ANTERIORES, AUDITORIA_GRADES_ANTERIORES | pastas das cópias e auditorias das grades | Estrutura | arquivadas (DP-12, DP-13) |
| AUDITORIA_PAINEL_SERVIDORES, AUDITORIA_ABERTURA_HABILITACOES | auditorias no modelo comum | os próprios sistemas | arquivadas (DP-12) |
| SISTEMAS | índice dos aplicativos e das suas abas de permissão | manual | fora do banco (configuração dos portais) |
| OFICIOS | pasta raiz do futuro registro de ofícios | manual | módulo futuro, não modelado |
| SEGUNDA_VIA_BUSP, MATRICULA_INTERCAMBISTAS | respostas de formulários fora do repositório | fora do repositório | serviços com endereço externo até a digitalização (L-01) |

Propriedades do script que guardam estado ou segredo (F01, F09, F11): `ID_INDEX_SPREADSHEET_ID`, `AMBIENTE`, `LINK_PAINEL_ALUNOS`, `MIGRACAO_REGISTRO_ID_CONFIRMACAO`, `RECUPERACAO_REGISTRO`, `HISTORICO_CHAVE_ASSINATURA_SESSAO`, `URLS_SISTEMAS_EQUIPE`. Nenhuma vai para o banco: as que são configuração viram configuração do ambiente; as de segredo, segredo do Worker ou do adaptador.

## 3. Fichas por fonte

### 3.1 Cadastro de alunos (PLANILHA_ALUNOS)

| Dimensão | Conteúdo |
|---|---|
| Identificação | Gerenciador de Pessoas (antes Comunidade IPUSP e Busca de Alunos), formulário da colação, Gerenciador de Diplomas; uma aba |
| Estrutura | Número USP (só dígitos) · Nome do Aluno (não vazio, até 500) · Ingresso (AAAA/1 ou AAAA/2) · eMail · ID da Pasta (só leitura, preenchido pelo Diplomas) · eMail Secundario; colunas lidas pelo título na ficha; o autocadastro da colação legada grava por posição A–F |
| Identidade | sem chave técnica; "mesma pessoa" = Nº USP + nome (PES-R03); Nº USP repetido já ocorreu (revisão 4.0.1 do Diplomas) |
| Relações | 1 linha por aluno; referenciado por texto (Nº USP, e-mail) em todos os pedidos |
| Operações | Pessoas grava (único escritor, exceto ID da Pasta); formulários leem para preencher a página; a auditoria da Estrutura lê por posição |
| Regras | conflito por campo com o valor de abertura (concorrência otimista); fórmulas e ID da Pasta só leitura; e-mails válidos |
| Histórico | sem histórico de alterações; a auditoria do Pessoas 1.4/1.5 registra decisões da fila (DECISOES_CADASTRO) |
| Integrações | Drive (pasta da pessoa) |
| Segurança | N2; Web App "Somente eu", executa como o implantador; a 1.3 envia o cadastro inteiro ao navegador para a busca |
| Evidência | F03 (`docs/sistemas/busca-alunos/README.md`, `DADOS_E_SEGURANCA.md`, `FILA_CADASTRO.md`; `sistemas/busca-alunos/src/PessoasAcesso.gs`, `PessoasFilaCadastro.gs`) |
| Confiança | Confirmado (1.4 e 1.5 no main, não implantadas; 1.3 implantada) |

### 3.2 Cadastro de docentes (PLANILHA_DOCENTES)

| Dimensão | Conteúdo |
|---|---|
| Identificação | Gerenciador de Pessoas, Painel dos servidores (saudação), planilha das secretarias (lista de docentes por IMPORTRANGE) |
| Estrutura | N. USP · NOME · M / F (só M ou F) · E-mail · ID da Pasta · eMail Secundario; TRATAMENTO é fórmula não exibida |
| Identidade | "mesma pessoa" = nome + e-mail |
| Relações | docentes da grade são texto escolhido de uma lista (coluna H da grade) |
| Operações | manual; Pessoas lê e grava |
| Regras | gênero gramatical para concordância (PES-R07) |
| Histórico | nenhum |
| Integrações | IMPORTRANGE para a aba DataBase da planilha das secretarias |
| Segurança | N2 |
| Evidência | F03 |
| Confiança | Documentado |

### 3.3 Cadastro de servidores (SERVIDORES)

| Dimensão | Conteúdo |
|---|---|
| Identificação | Gerenciador de Pessoas, Painel dos servidores (saudação) |
| Estrutura | E-MAIL · NOME · Setor · N.USP · TIPO (SERVIDOR ou SETOR; vazio cai numa regra antiga pelo início do nome) · ID da Pasta · eMail Secundario |
| Identidade | e-mail |
| Relações | linha SETOR é conta institucional de um setor, não pessoa |
| Operações | manual; Pessoas lê e grava |
| Regras | TIPO decide se é pessoa ou setor |
| Histórico | nenhum |
| Integrações | nenhuma |
| Segurança | N2 |
| Evidência | F03 |
| Confiança | Documentado |

### 3.4 Listas de acesso (PERMISSOES_DE_ACESSO e aba PAINEL_SERVIDORES)

| Dimensão | Conteúdo |
|---|---|
| Identificação | uma aba por sistema: PESSOAS_IPUSP, GERENCIADOR_HABILITACOES, EMISSAO_DIPLOMAS, ESTRUTURA_CURRICULAR e as abas dos cards do Painel; a aba PAINEL_SERVIDORES do Painel dos servidores |
| Estrutura | N. USP · Nome · e-mail · Observação · Perfil (LEITOR ou ADMINISTRADOR) |
| Identidade | e-mail normalizado |
| Relações | nenhuma chave; a pessoa é repetida por texto em cada aba |
| Operações | manual; cada sistema lê a sua aba |
| Regras | coringa, grupo, valor que não é e-mail ou perfil inválido não dão acesso; e-mail repetido fica com o menor perfil; falha fechada (SEM_IDENTIFICACAO, SEM_ACESSO, ACESSO_INDISPONIVEL, SO_LEITURA); cache de 60 s; no Pessoas, ADMINISTRADOR só salva se também for editor individual da planilha |
| Histórico | nenhum; quem tinha acesso antes não fica registrado |
| Integrações | nenhuma |
| Segurança | N2; só três sistemas conferiam o acesso no servidor em 26/10/2026 (Painel, Habilitações, Estrutura); o Pessoas passou a conferir na 1.4, ainda não implantada |
| Evidência | F03, F09, F11, F17 |
| Confiança | Confirmado |

### 3.5 Janelas dos formulários (PERIODOS)

| Dimensão | Conteúdo |
|---|---|
| Identificação | Painel dos servidores (grava), Painel de Solicitações e formulários (leem); aba "Página1" ou a primeira |
| Estrutura | uma linha por formulário, por posição: A indicador (nome do formulário) · B link · C tipo (sazonal ou contínuo) · D–G abertura e fechamento do 1º semestre (data e hora) · H–K idem do 2º · M semestre da colação (AAAA/S) · N–Q retificação (só Exclusão) |
| Identidade | o texto do indicador, não a URL |
| Relações | cada formulário procura a sua linha pelo texto |
| Operações | Painel dos servidores grava (ADMINISTRADOR, auditado) |
| Regras | janela inclusiva, com minuto (INS-R02); a colação usa D–G como janela única que atravessa o semestre e deixa H–K vazias; a Exclusão grava datas como texto, os demais como data; falha de leitura abre o serviço no Painel do aluno (herdado; INS-R05 inverte) |
| Histórico | perdido: cada semestre sobrescreve o anterior |
| Integrações | nenhuma |
| Segurança | N0/N1 |
| Evidência | F01, F02 |
| Confiança | Confirmado; o CSV fictício do legado chama a coluna B de "Observação" (L-09) |

### 3.6 Exclusão de disciplinas (EXCLUSAO_DISCIPLINAS)

| Dimensão | Conteúdo |
|---|---|
| Identificação | formulário 1.2 (no main, não homologado no `/exec`); gerenciador fora do repositório; aba "Respostas ao formulário 1" |
| Estrutura | por posição, A–T: carimbo · e-mail do login · Nº USP · nome · (vazia) · ano de ingresso · curso e habilitações separados por " + " · concluirá (Sim/Não) · ciente · "CÓDIGO - Nome" · turma (até 20) · Pedido ID (UUID por envio) · (vazias) · observações (até 4.000) · fluxo antigo · Situação ("concluído" = resolvido) |
| Identidade | Pedido ID; linhas antigas sem Pedido ID valem uma por pedido |
| Relações | uma linha por disciplina; todas as linhas do pedido repetem carimbo e Pedido ID |
| Operações | formulário acrescenta; gerenciador muda T; o Painel dos servidores lê B, J e T por posição: a 1.4 (no main) abre a planilha pela chave EXCLUSAO_DISCIPLINAS, mas a documentação do legado ainda descreve um ID próprio no código, e a versão publicada não foi conferida (L-08) |
| Regras | 1 a 6 disciplinas; disciplina repetida recusada; nome do cadastro; código antigo vira o atual; aviso sem bloqueio se já pendente; pendente enquanto alguma linha não tem "conclu" em T (EXC-R01 a EXC-R11) |
| Histórico | nenhum além das linhas |
| Integrações | Gmail: recibo "não responder" ao e-mail do login; se falhar, o pedido continua gravado |
| Segurança | N2; observações podem ser sensíveis; qualquer conta @usp.br envia |
| Evidência | F06 |
| Confiança | Confirmado no formulário; Desconhecido no gerenciador (L-01) |

### 3.7 Trancamento parcial (TRANCAMENTO_PARCIAL_MATRICULA)

| Dimensão | Conteúdo |
|---|---|
| Identificação | formulário 1.2 (no main, não homologado); gerenciador fora do repositório; primeira aba |
| Estrutura | pelo título: Situação do Pedido · Carimbo · Endereço de e-mail · Número USP · Nome · créditos-aula matriculados (1–99) · ficará com menos de 12? · concluirá neste semestre? · Justificativa (opcional, até 4.000) · Disciplina 1 a 6 ("CÓDIGO - Nome") · declaração de ciência (título muda por semestre) |
| Identidade | nenhuma chave; uma linha por pedido |
| Relações | disciplinas em colunas repetidas, em ordem de preferência |
| Operações | formulário acrescenta e grava "pendente"; gerenciador desconhecido |
| Regras | TRP-R01 a TRP-R07; o formulário nunca cria coluna |
| Histórico | nenhum |
| Integrações | Gmail: recibo "não responder" ao e-mail do login (TRP-R07) |
| Segurança | N2; justificativa pode citar saúde (N3) |
| Evidência | F07 |
| Confiança | Confirmado no formulário; Desconhecido no gerenciador |

### 3.8 Trancamento total (TRANCAMENTO_TOTAL_MATRICULA)

| Dimensão | Conteúdo |
|---|---|
| Identificação | formulário 1.3 (no main, não homologado); gerenciador 1.1 no main não implantado; 1.0 em uso restrito; aba única |
| Estrutura | pelo título: Situação (Pendente/Concluído) · Carimbo · Endereço de e-mail · Nome Completo · Número USP · Ano de Ingresso (2000 até o ano atual) · E-mail para contato · Justificativa (opcional) · confirmação (SIM) · criadas pelo gerenciador no fim: Data de Conclusão · Registro ID · Versão · E-mail Enviado |
| Identidade | Registro ID (UUID) + Versão |
| Relações | nenhuma |
| Operações | formulário acrescenta; gerenciador conclui, reabre e avisa; migração automática do Registro ID |
| Regras | TRT-R01 a TRT-R07: pedido pendente exige confirmação; reabrir limpa a data; reserva "ENVIANDO…" com data; mais de 10 minutos pede confirmação; "Erro de integridade" com Registro ID repetido |
| Histórico | nenhum além da linha |
| Integrações | Gmail: recibo do formulário (desde a 1.2), com cópia para o e-mail de contato quando for outro; aviso do gerenciador |
| Segurança | N2/N3; o gerenciador em uso não confere acesso no servidor (`docs/governanca/DIAGNOSTICO_2026-10-20.md`) |
| Evidência | F08 |
| Confiança | Confirmado |

### 3.9 Abertura de habilitações (ABERTURA_HABILITACOES)

| Dimensão | Conteúdo |
|---|---|
| Identificação | formulário 2.0 implantado (05/11/2026) e gerenciador 2.1 implantado (22/10/2026); aba atual "Respostas ao formulário 2"; aba "2021 - 2022" só leitura |
| Estrutura | A Carimbo · B Endereço de e-mail · C declaração · D Nº USP · E Nome · F E-mail USP (destinatário) · G Ano de ingresso · H trancou? · I programa pedido (as duas habilitações na mesma célula, separadas por ", ") · J observações (aluno e equipe na mesma célula, até 2.000) · K Situação · L Registro ID · M Versão · N E-mail Enviado (data ou reserva) · O Data de Conclusão |
| Identidade | Registro ID + Versão (contrato único de versão); linha sem Nome não é pedido |
| Relações | nenhuma |
| Operações | formulário acrescenta (fora da trava do gerenciador, porque são projetos diferentes); gerenciador conclui, reabre, avisa; Painel conta "pendente" |
| Regras | HAB-R01 a HAB-R09; concluído = K contém "conclu"; o Painel conta só "pendente" exato (divergência registrada no legado) |
| Histórico | auditoria completa no modelo comum (AUDITORIA_ABERTURA_HABILITACOES) |
| Integrações | Gmail: recibo do formulário 2.0 e aviso do gerenciador |
| Segurança | N2; lista GERENCIADOR_HABILITACOES; Web App do domínio com autorização no servidor |
| Evidência | F09 |
| Confiança | Confirmado; "Nenhum documento normativo sobre o processo foi fornecido": as regras são comportamento implementado; títulos da aba antiga desconhecidos (L-03) |

### 3.10 Pedido de colação 2.0 (PEDIDOS_COLACAO)

| Dimensão | Conteúdo |
|---|---|
| Identificação | formulário 2.0/2.1 no main desde 11/11/2026, não implantado; virada prevista junto com o encaminhador do Diplomas 4.1 e a fila do Pessoas 1.5; o formulário legado em uso está fora do Git (L-02) |
| Estrutura | abas pelo título: PROTOCOLOS (protocolo PCG-AAAAS-NNNNN, Protocolo ID, chave de envio, e-mail da sessão, Recebimento RECEBENDO/RECEBIDO, Cadastro CONFIRMADO/PENDENTE, motivo, Recebido em, Colação, janela, semestre, Nº USP e nome informados, Registro ID, pasta) · VERSOES (versão, chave, situação, dados do pedido em JSON) · DOCUMENTOS (ID, tipo RG/CERTIDAO, ID do arquivo, origem ENVIADO/REUTILIZADO, SHA-256, tamanho, formato) · EVENTOS · DECISOES_CADASTRO (do Pessoas) · ENCAMINHAMENTOS (do Diplomas) |
| Identidade | Protocolo ID; chave de envio; protocolo legível |
| Relações | versões, documentos e eventos por Protocolo ID; decisões e encaminhamentos por Protocolo ID e versão |
| Operações | um escritor por aba (PCG-DEC-008): formulário (PROTOCOLOS, VERSOES, DOCUMENTOS, EVENTOS), Pessoas (DECISOES_CADASTRO), Diplomas (ENCAMINHAMENTOS); linhas nunca apagadas; única mudança é RECEBENDO → RECEBIDO |
| Regras | COL-R01 a COL-R14, SOL-R01 a SOL-R06, DOC-R01 a DOC-R03; protocolo antes de tudo (PCG-DEC-009); falta de cadastro não impede protocolar (PCG-DEC-007) |
| Histórico | versões e eventos completos; datas ISO 8601 com fuso |
| Integrações | Drive (subpasta do protocolo), Gmail (recibo) |
| Segurança | N2/N3 (documentos civis) |
| Evidência | F10 |
| Confiança | Confirmado (no main, não implantado) |

### 3.11 Diplomas (EMISSAO_DIPLOMAS: abas Diplomas e INFOS)

| Dimensão | Conteúdo |
|---|---|
| Identificação | Gerenciador de Colação de Grau e Diplomas 4.0.0 em produção desde 06/11/2026; 4.0.1 e 4.1.0 no main, não implantadas |
| Estrutura | aba Diplomas pelo título exato: Registro ID · Versão · Nome · Nº USP · E-mail · habilitações solicitadas · M/F · Nº RG · Status — Dados Pessoais · Colação (AAAAS) · por habilitação (Bacharelado, Licenciatura, Formação de Psicólogo(a)): concluiu?, ano, colação realizada, diploma emitido, cumpre requisitos · pasta · ofício e certificado gerados · e-mails enviados · diploma expedido · Status — Histórico Escolar · Status — Colação e Encerramento · campos do formulário (telefone, e-mail alternativo, procuração, antecipada, observações, permanece matriculado, habilitações pendentes); INFOS: tipos de arquivo (coluna A) e nome e gênero do(a) Secretário(a) Geral |
| Identidade | Registro ID + Versão; uma linha por (Nº USP, colação), imposta na 4.0.1 |
| Relações | grupo de colunas repetido por habilitação; pasta por pessoa compartilhada entre colações |
| Operações | o Gerenciador grava; o formulário legado grava pelo título e cria coluna que falta (divergência de acento cria coluna duplicada); o encaminhador 4.1 acrescenta ou corrige só colunas permitidas |
| Regras | DIP-R01 a DIP-R10, COL-R09 a COL-R11, COL-R14 |
| Histórico | ANALISE_HISTORICO (em REGRAS_CURRICULARES); auditoria completa no modelo comum não confirmada (L-10) |
| Integrações | Drive (pasta da pessoa, uploads da equipe), Docs (ofício, certificado, lista de formandos), Gmail |
| Segurança | N2/N3; lista EMISSAO_DIPLOMAS; LEITOR vê e ADMINISTRADOR grava (decisão de 05/11/2026) |
| Evidência | F10, F11 |
| Confiança | Confirmado; formato das colunas de marcação desconhecido (L-20); tipos de INFOS não vistos (L-04) |

### 3.12 Regras curriculares (REGRAS_CURRICULARES)

| Dimensão | Conteúdo |
|---|---|
| Identificação | Painel dos servidores (lê e grava), Painel de Solicitações (lê, contagem de créditos), Diplomas (lê; acrescenta em ANALISE_HISTORICO) |
| Estrutura | abas com cabeçalhos exatos (ausente ou repetido é erro): CURRICULOS (conjunto, curso, habilitação, estrutura curricular, versão, vigência, status RASCUNHO/ATIVO/INATIVO, seleção automática, semestres, excedente de eletivas, revisão) · REQUISITOS_NUMERICOS · DISCIPLINAS (das regras) · GRUPOS_REGRAS (ONE_OF, MIN_COUNT, MIN_CREDITS) · ANALISE_HISTORICO · DICIONARIO · AUDITORIA_REGRAS_CURRICULARES (PREPARADA/CONFIRMADA/FALHOU) · README |
| Identidade | `ruleset_id` (formato a conferir, L-12); `requisito_id`, `regra_disciplina_id`, `grupo_id` |
| Relações | requisitos, disciplinas e grupos por `ruleset_id` |
| Operações | Painel grava (auditado); Diplomas só acrescenta análises |
| Regras | RC-R01 a RC-R07; booleanos SIM/NAO; colunas novas só no fim (RC-R05) |
| Histórico | auditoria com cópia antes e depois em JSON |
| Integrações | leitor de PDF do histórico (Diplomas) |
| Segurança | N0 nas regras; N2/N3 nas análises |
| Evidência | F13 |
| Confiança | Confirmado |

### 3.13 Estrutura curricular (ESTRUTURA_CURRICULAR)

| Dimensão | Conteúdo |
|---|---|
| Identificação | Estrutura Curricular ("Grade Horaria - Config" no Google), 1.12.0 no main; 1.13.0 no main, não homologada; esquema 3, 9 abas pelo título |
| Estrutura | Sobre · Disciplinas · Disciplinas por habilitação · Requisitos · Currículos · Importações · Alterações · Ajustes manuais · Disciplinas para outros cursos |
| Identidade | código Júpiter da disciplina; código do currículo (12 dígitos); "Identificador" próprio nas disciplinas para outros cursos |
| Relações | oferta por currículo e habilitação; requisitos com grupo ("ou") |
| Operações | importação do Júpiter (CSV ou PDF) em prévia, confirmação da mesma prévia e aplicação; manifesto e abas duplas para ativação, porque o Sheets não tem transação entre abas |
| Regras | EC-R03 a EC-R13; dado oficial nunca sobrescrito por ajuste |
| Histórico | Importações e Alterações campo a campo |
| Integrações | envio para a planilha das secretarias |
| Segurança | N0; lista ESTRUTURA_CURRICULAR |
| Evidência | F12 |
| Confiança | Confirmado |

### 3.14 Base única de disciplinas (DISCIPLINAS)

| Dimensão | Conteúdo |
|---|---|
| Identificação | migração 1.12.0 no main (20/10/2026); implantação e etapas 2 a 5 pendentes |
| Estrutura | DISCIPLINAS (disciplina_id, código, códigos anteriores, nome, universo, uso_grade calculado, unidade, departamento, créditos, cargas, tipo e semestre principais, situação, substituída por, origem do registro, chave da estrutura, revisão) · OFERTA_HABILITACAO · HISTORICO · DICIONARIO · LEIA-ME |
| Identidade | `disciplina_id` = "disc_" + UUID, nunca editado nem reaproveitado; código único entre as não substituídas |
| Relações | os outros sistemas deveriam guardar o `disciplina_id` (decisão de 15/10/2026), mas os formulários gravam "CÓDIGO - Nome" |
| Operações | Estrutura grava; formulários leem código, nome e créditos (cache de 1 h) |
| Regras | EC-R01 a EC-R04; troca de código como mesma disciplina ou disciplina nova |
| Histórico | HISTORICO campo a campo |
| Integrações | nenhuma |
| Segurança | N0, exceto observação interna |
| Evidência | F12 (`BASE_DISCIPLINAS.md`) |
| Confiança | Confirmado; domínios de `origem_registro` e unidades das cargas a conferir (L-13, L-14) |

### 3.15 Planilha das secretarias (GRADE_HORARIA_PREENCHIMENTO)

| Dimensão | Conteúdo |
|---|---|
| Identificação | validações 1.1 e proteção por e-mail no main; o semestre é lido do nome do arquivo (L-16) |
| Estrutura | abas Informações · PSA, PSC, PSE, PST, Interdepartamentais, Outras Unidades (cabeçalho na linha 3, dados de 4 a 999) · Acesso · DataBase (oculta); colunas B Cadastro · C–E vindas do envio · F modalidade · G será oferecida · H docentes · I semestre ideal · J créditos · K dia · L início · M fim (fórmula) · N–Q vagas · R observações · S sala · T em diante auxiliares |
| Identidade | posição da linha; código da disciplina como texto |
| Relações | aba pelo prefixo do código (GH-R10) |
| Operações | Estrutura apaga e reescreve no envio (com cópia antes); secretarias preenchem; proteção de hora em hora pela aba Acesso |
| Regras | GH-R01 a GH-R05, GH-R07, GH-R10, GH-R13; colagem de mais de 50 linhas não conferida |
| Histórico | auditoria por semestre (edições e aberturas); cópias de semestres anteriores |
| Integrações | IMPORTRANGE de docentes; gatilhos instalados |
| Segurança | N0/N1; docentes divulgados na página pública |
| Evidência | F14 |
| Confiança | Confirmado; uso real pelas secretarias a conferir (L-21) |

### 3.16 Grade horária pública e versões anteriores

| Dimensão | Conteúdo |
|---|---|
| Identificação | Grade Horária visual 2.1 no main, não homologada; índice INDEX_GRADE_HORARIA_VERSOES_ANTERIORES; pastas de cópias e de auditorias |
| Estrutura | índice: Semestre (AAAA/S) · ID da cópia · ID da auditoria; semestre repetido vale a última linha; linha sem ID é ignorada |
| Identidade | semestre |
| Relações | uma cópia por semestre |
| Operações | Estrutura grava o índice; a página pública só lê |
| Regras | GH-R08, GH-R12; o navegador nunca recebe IDs |
| Histórico | é o próprio histórico |
| Integrações | PDF gerado no navegador por biblioteca de CDN |
| Segurança | N0; pública, sem login |
| Evidência | F15 |
| Confiança | Confirmado |

### 3.17 Auditorias no modelo comum

| Dimensão | Conteúdo |
|---|---|
| Identificação | AUDITORIA_PAINEL_SERVIDORES, AUDITORIA_ABERTURA_HABILITACOES; módulo `shared/auditoria/Auditoria.gs` |
| Estrutura | EVENTOS_<ANO> e ALTERACOES_<ANO> (só acréscimo, selo SHA-256 encadeado), SESSOES, RESUMO_DIARIO, PENDENCIAS, DICIONARIO, LEIA-ME; códigos OBJETO.ACAO com categoria, criticidade, origem e versão de início |
| Identidade | sequência do selo |
| Relações | eventos e alterações por evento |
| Operações | o próprio sistema acrescenta |
| Regras | AUD-R01 a AUD-R10; alteração recusada se a auditoria não abre; o registro final pode falhar depois (não atômico) |
| Histórico | é o histórico |
| Integrações | nenhuma |
| Segurança | N1/N2; nome, Nº USP e e-mail do aluno não são copiados |
| Evidência | F04 |
| Confiança | Confirmado |

### 3.18 Ofícios (OFICIOS)

| Dimensão | Conteúdo |
|---|---|
| Identificação | ideia em desenvolvimento, sem código (`docs/sistemas/gerenciador-oficios/`); hoje, planilha com uma aba por órgão emissor e ano |
| Estrutura | número = linha; número formal digitado; destinos digitados com grafias variadas |
| Identidade | órgão + ano + número |
| Relações | nenhuma |
| Operações | manual |
| Regras | numeração por órgão e ano, nunca reaproveitada (proposta do legado, não implementada) |
| Histórico | a planilha desde 2018 |
| Integrações | Docs e Gmail previstos |
| Segurança | N1/N2 |
| Evidência | `docs/sistemas/gerenciador-oficios/` |
| Confiança | Proposto; não modelado nesta rodada (candidato a módulo futuro, [EXTENSIBILIDADE.md](EXTENSIBILIDADE.md), seção 8) |

### 3.19 Fontes sem contrato conhecido

| Fonte | Situação | Lacuna |
|---|---|---|
| Gerenciadores da Exclusão, do Trancamento parcial, da 2ª via do BUSP e de Intercambistas | fora do repositório | L-01 |
| Formulários da 2ª via do BUSP e de Intercambistas | fora do repositório; só o card do Painel do aluno | L-01 |
| Formulário de colação legado | fora do Git | L-02 |
| Formulário Google original das habilitações | talvez ainda ligado | L-15 |
| Branches e PRs fora do main | PR #29 (documentação da linha de base 3.x do Diplomas) com contrato útil; PR #32 e PR #39 sem efeito em contratos de dados; PRs do Dependabot sem efeito | L-11 |

## 4. Diagnóstico

As limitações do legado que o modelo precisa resolver estão consolidadas em [RISCOS_E_LACUNAS.md](RISCOS_E_LACUNAS.md), seção 5. Em uma frase: os sistemas conversam pelas planilhas, várias vezes por posição de coluna e por texto, sem transação entre abas nem entre projetos, e com a mesma pessoa repetida em vários cadastros e dentro dos pedidos. O legado já desenvolveu defesas maduras para isso (Registro ID e Versão, um escritor por recurso, prévia assinada, conferência depois de gravar, falha fechada), e o modelo as aproveita como regras e padrões, sem copiar as limitações que as tornaram necessárias (MIG-R02).
