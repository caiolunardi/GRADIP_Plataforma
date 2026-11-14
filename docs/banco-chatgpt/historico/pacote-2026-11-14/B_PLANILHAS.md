# B — Catálogo de planilhas e transformação de dados

Status: **parcial e rastreável**. `OBS` = observado nos documentos/código do legado; `PROP` = destino proposto; `CONF` = precisa conferir com amostra autorizada. Títulos e referências operacionais baseados em `docs/ARQUITETURA_GERAL.md`, `docs/sistemas/*/DADOS_E_SEGURANCA.md`, modelos especializados e fontes `.gs` listadas em A.

| Origem / aba | Chaves e colunas observadas | Destino proposto | Certeza / pendências |
|---|---|---|---|
| `ID_INDEX` primeira aba | Chave, Tipo, ID de Produção, Homologação | `integration_resource` **não modelado em 001**: catálogo técnico criptografado em secret/config, não chaves de alunos; mapeamento por ambiente | OBS; decidir se persistir recursos no SQL ou secret provider |
| `PLANILHA_ALUNOS` | Nº USP, Nome, Ingresso, e-mail principal/secundário, ID da Pasta | `person`, `person_identifier`, `person_email`, `affiliation`, `student_program`, `person_folder` | OBS; ordem e colunas adicionais CONF |
| `PLANILHA_DOCENTES` | Nome, Nº USP, e-mail principal/secundário, gênero `M/F` | `person`, identificadores/e-mails, `affiliation(FACULTY)`; gênero e tratamento ainda **não modelados** | OBS; finalidade/retencão desses campos CONF |
| `SERVIDORES` | Nome, Nº USP, e-mail principal/secundário, setor e `TIPO` | `person`, `affiliation(STAFF)`, `org_unit` | OBS; `TIPO=SETOR` é registro organizacional, não pessoa |
| `PERMISSOES_DE_ACESSO` / várias abas | e-mail C, perfil E, nome B, observação D, aba determina sistema | `auth_account`+`auth_grant(capability,unit)`; não usar e-mail como prova de identidade | OBS; concessão de acesso precisa decisão institucional |
| `PERIODOS` primeira aba | tipo contínuo/sazonal, identificação do formulário, datas D–K; exclusão usa N–Q; regras especiais | `request_window` por tipo/semestre | OBS/PROP; janelas cruzando ano e tipos especiais CONF |
| `REGRAS_CURRICULARES` | `CURRICULOS`, `REQUISITOS_NUMERICOS`, `DISCIPLINAS`, `GRUPOS_REGRAS`, `DICIONARIO`, auditoria | `curriculum`, `curriculum_requirement`, `curriculum_discipline` + versão; grupos/rulesets exigem extensão | OBS; **não há equivalência completa no DDL inicial** |
| `DISCIPLINAS` | `codigo`, `nome`, `creditos_aula`, `codigos_anteriores`, situação `Substituída` | `discipline`, aliases pendentes de tabela especial | OBS/PROP; código antigo deve preservar linhagem |
| `ABERTURA_HABILITACOES` / `Respostas ao formulário 2` | A carimbo, B e-mail, C ciência não verificada, D Nº USP, E Nome, F E-mail USP, G ingresso, H trancamento, I habilitações, **J comentário misto**, **K situação**, L+ ID/Versão/data | `academic_request`, `habilitation_request`, histórico separado, notas aluno/equipe | OBS para J/K; **não unificar automaticamente** valores históricos |
| `ABERTURA_HABILITACOES` / `2021 - 2022` | cabeçalhos flexíveis, consulta apenas, situação interpretada como concluída | `migration_lineage` + pedidos importados com proveniência histórica | CONF para títulos reais, sem escrita no legado |
| `EXCLUSAO_DISCIPLINAS` | uma linha por disciplina; B e-mail, J disciplina, K turma, L Pedido ID, T Situação | `academic_request` cabeçalho + `request_item` N linhas | OBS; gerenciador fora Git impede map completo |
| `TRANCAMENTO_PARCIAL_MATRICULA` | 1 linha por pedido, até 6 disciplinas e situação `pendente` | `academic_request` + `request_item` | OBS; cabeçalhos detalhados CONF |
| `TRANCAMENTO_TOTAL_MATRICULA` | 1 linha por pedido, `Registro ID`, `Versão` opcionais no formulário, situação | `academic_request` + `request_history` | OBS; campos não acadêmicos CONF |
| `PEDIDOS_COLACAO` 2.x PR | `PROTOCOLOS`, `VERSOES`, `DOCUMENTOS`, `DECISOES_CADASTRO` | pedidos/casos/documentos/idempotência/migração | OBS **apenas PR não implantado** |
| `EMISSAO_DIPLOMAS` / `Diplomas` | Nº USP, colação, `Registro ID`, `Versão`, etapas e links do Drive | `degree_case`, `degree_stage`, `person_folder`, `document_relation` | OBS; dezenas de campos específicos não migrados |
| `ESTRUTURA_CURRICULAR` | `Disciplinas`, `Disciplinas por habilitação`, `Requisitos`, `Currículos`, `Importações`, `Alterações`, `Ajustes manuais`, `Disciplinas para outros cursos`, `Sobre` | disciplinas/currículos/requisitos + **tabelas de importação e ajustes ainda pendentes** | OBS; fontes `Esquema.gs`, `MODELO_DE_DADOS.md` |
| `GRADE_HORARIA_PREENCHIMENTO` | PSA/PSC/PSE/PST/Interdepartamentais/Outras Unidades, oferta SIM, modalidade, semestre ideal, dia/hora, docentes, sala | `grade_cycle`, `grade_submission`, `grade_offer`, histórico | OBS; campos secretaria adicionais CONF |
| `INDEX_GRADE_HORARIA_VERSOES_ANTERIORES` | Semestre `AAAA/S`, ID da planilha da cópia | versionamento de `grade_cycle`, snapshot exportado fora SQL | OBS; referência à cópia não equivale a permissão de leitura pública |
| `AUDITORIA_*` | sessões, eventos, alterações/selo quando implementado | `security_audit_event`, histórico funcional e telemetria **separados** | OBS; semântica de auditoria diversa por app |

## Processo obrigatório por coluna na migração

Para cada fonte: (1) capturar esquema/cabeçalhos e ordem **sem PII**, (2) amostra fictícia com casos adversariais, (3) mapear `source_key+tab+row_digest` para destino, (4) homologar tipos, (5) preservar estado bruto em pacote temporário controlado conforme política institucional, (6) classificar divergências, (7) bloquear lotes que perdem semântica. Quando o código usa posições, registrar a posição exata e o cabeçalho real antes da transformação.

**Atenção:** `document_relation` referencia o mesmo arquivo em processos distintos; não destruir pasta/arquivo automaticamente ao excluir um relacionamento. `request_item` preserva o número de ordem da disciplina. O campo J misto da abertura precisa estratégia de separação sem adivinhar autor dos trechos.
