# A — reconhecimento e inventário do legado

A principal fonte é `docs/SISTEMAS.md` e `docs/ARQUITETURA_GERAL.md` do repositório `Sistemas_IPUSP_GoogleScript`. As descrições abaixo foram cruzadas com os README de cada sistema e com a enumeração dos arquivos `.gs` e funções selecionadas; **não equivalem à auditoria linha-a-linha dos 981 nós Git nem a uma vistoria das planilhas reais**.

| Sistema | Atores e escrita/leitura | Estado segundo documentação Git | Próximo contrato de dados | Lacuna principal |
|---|---|---|---|---|
| Abertura de habilitações | Aluno envia; gerenciador lista, conclui/reabre, anota, notifica; painel conta | Formulário 2.0 e gerenciador 2.1 descritos como implantados | `academic_request` + `habilitation_request` + histórico + e-mail via job | conflito entre critérios de pendência e colunas J/K compartilhadas |
| Busca-alunos / Pessoas | Servidores consultam e editam cadastros de alunos/docentes/setores; fila colação | 1.3 fonte; 1.4/1.5 ainda em PR | `person`, `person_identifier`, `person_email`, `affiliation`, concessões de acesso | versão implantada e autorização por leitura; fila de cadastro em PR |
| Emissão de diplomas | Servidores revisam dados, PDF histórico, colação, ofício, convocação, diploma e anexos | 4.0.0 em produção segundo responsável; 4.0.1/4.1.0 em PR | `degree_case`, `degree_stage`, `document_object`, `document_relation` | uso compartilhado de pasta e substituição física de documentos; PDF parser fora do SQL |
| Estrutura curricular | Equipe importa Júpiter, confere currículos, ajustes, envia grade e audita | Fonte 1.13, homologação Google incompleta | `discipline`, `curriculum`, `curriculum_discipline`, `curriculum_requirement`, `grade_cycle` | catalogar colunas completas de 9 abas e semântica de importações |
| Exclusão de disciplinas | Aluno faz pedido por 1–6 disciplinas; equipe lê via gerenciador externo | Formulário 1.2 local, não homologado no `/exec`; gerenciador fora do Git | `academic_request`, `request_item` | gerenciador não disponível para engenharia reversa |
| Grade horária visual | Público consulta e exporta PDF, sem escrita | 2.1 local, `/exec` não homologado | views de `grade_offer` e histórico de ciclos | grade publicada não é o mesmo que rascunho do fluxo colaborativo |
| Painel servidores | Servidores editam janelas de formulário e regras curriculares; audita operações | 1.3 implantada, 1.4 fonte não implantada | `request_window`, `curriculum_requirement`, `security_audit_event` | migração fiel das regras curriculares e auditoria sem vazamento |
| Painel solicitações | Aluno vê formulários, janelas e contagem de créditos no browser | 1.3/1.4 implantadas; 1.5 fonte não implantada | API somente leitura para janelas e regras ativas | contagem é estimativa digitada, não histórico acadêmico oficial |
| Pedido colação | Aluno envia documentos e pedido de uma colação, corrige o próprio pedido | Legado privado em operação; 2.x em PR, não implantada | `academic_request` + `degree_case` + documentos + idempotência | arquivos originais privados indisponíveis nesta leitura; validar em ambiente autorizado |
| Trancamento parcial | Aluno indica 1–6 disciplinas, créditos e justificativa; equipe processa fora Git | Formulário 1.2 local, gerenciador ausente | `academic_request`, `request_item` | sem dados oficiais de matrícula; respostas declaradas pelo aluno |
| Trancamento total | Aluno envia declaração; equipe conclui e avisa | Formulário 1.3 local; gerenciador 1.1 não implantado | `academic_request`, notificações | fluxo de tratamento final e normas precisam validação |

## Dependências transversais observadas

`ID_INDEX` resolve planilhas e pastas por chave (produção/homologação); `PERMISSOES_DE_ACESSO` é uma planilha com aba por aplicação; `PERIODOS` governa janelas; `PLANILHA_ALUNOS` é cadastro central; `REGRAS_CURRICULARES` abastece painel e diplomas; `GRADE_HORARIA_PREENCHIMENTO` liga Estrutura Curricular à Grade visual; `PASTA_RAIZ_ALUNOS` fornece pasta por pessoa a várias colações.

## Evidências de código inspecionadas (não exaustivas)

- `sistemas/emissao-diplomas/src/DiplomasBackend.gs`: `executarMutacao_`, `garantirPastaAlunoCentral_`, `substituirArquivoComSeguranca_`, `uploadArquivo`, `excluirArquivo`.
- `sistemas/abertura-habilitacoes/gerenciador/src/Salvamento.gs`: `salvarPedidoSemAuditoria_`, reserva de e-mail; `Pedidos.gs`: pendência e histórico.
- `sistemas/painel-servidores/src/ConfigRegrasCurricularesRepository.gs`: `repoInserirRuleset_`, `repoInserirRequisito_`, `repoInserirAuditoria_`, `repoExcluirLinha_`.
- `sistemas/estrutura-curricular/src/Esquema.gs`: `COLUNAS`, `garantirEstrutura_` e importações; `sistemas/pedido-colacao-grau/src/ColacaoPedidos.gs`: `iniciarOuRetomarColacao_`, `iniciarCorrecaoColacao_`, `documentosVigentesColacao_`.
- `sistemas/busca-alunos/src/PessoasFilaCadastro.gs`: `decidirCadastro`, `vincularFila_`, `criarFila_`.

## Riscos de interpretação

A documentação do legado às vezes descreve **propostas ou PRs futuros** no mesmo arquivo da versão corrente. Um gerenciador fora do Git não pode ser considerado auditado. Não foram usadas planilhas verdadeiras, IDs de recursos ou contas institucionais. Uma estrutura com múltiplas abas pode conter relações históricas que exigem conversão especial, não 1:1 em SQL. A lista de 11 diretórios é inventário de entrada; ideias como Gerenciador de Ofícios constam na documentação mas não possuem código funcional.
