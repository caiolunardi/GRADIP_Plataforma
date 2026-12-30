# C — Regras e classificação rastreável

`INSTITUCIONAL` somente com decisão explicitamente documentada; `IMPLEMENTADA` não equivale a norma USP; `PROPOSTA` indica novo contrato; `PENDENTE` exige validação.

| ID | Classe | Regra | Fonte de evidência | Aplicação/teste |
|---|---|---|---|---|
| RN-GRADIP-001 | IMPLEMENTADA | Abertura: K contém 'conclu' = concluído; outros valores = pendente no gerenciador | `docs/sistemas/abertura-habilitacoes/REGRAS_E_CONTRATOS.md §1`; `Pedidos.gs` | Mapear bruto; teste de normalização |
| RN-GRADIP-002 | IMPLEMENTADA | Painel conta pendente só quando K exatamente `pendente`; conflita com RN-001 | mesmo documento §6; `painel-servidores/src/Code.gs` | conflito a decidir, não unificar silenciosamente |
| RN-GRADIP-003 | IMPLEMENTADA | Abertura: J contém comentário do aluno e observação da equipe | `.../MODELO_DE_DADOS.md` | preservar texto bruto, separar apenas por autoria verificada |
| RN-GRADIP-004 | IMPLEMENTADA | Concluir e enviar aviso são opções independentes | `.../REGRAS_E_CONTRATOS.md §3` | separar solicitação e notification |
| RN-GRADIP-005 | IMPLEMENTADA | Aviso interrompido não permite reenviar automaticamente sem reconciliação | `.../REGRAS_E_CONTRATOS.md §3` | estado UNKNOWN e job idempotente |
| RN-GRADIP-006 | IMPLEMENTADA | Abertura: `Registro ID` estável, `Versão>=1`, incremento por gravação | `.../REGRAS_E_CONTRATOS.md §5` | CHECK+controle otimista |
| RN-GRADIP-007 | IMPLEMENTADA | Exclusão: 1–6 disciplinas, turma, ordem de chegada; pedido agrupado por ID | `docs/sistemas/exclusao-disciplinas/README.md` | cabeçalho + itens, UNIQUE posição |
| RN-GRADIP-008 | IMPLEMENTADA | Exclusão não impede nova solicitação de disciplina já pendente (apenas avisa) | mesmo README | não aplicar UNIQUE global por aluno+disciplina |
| RN-GRADIP-009 | IMPLEMENTADA | Trancamento parcial: 1–6 disciplinas, justificativa opcional até 4000, 1–99 créditos-aula declarados | `docs/sistemas/trancamento-parcial/README.md` | validar na API, não deduzir matrícula oficial |
| RN-GRADIP-010 | IMPLEMENTADA | Trancamento total: pedido repetido exige ciência explícita; justificativa opcional | `docs/sistemas/trancamento-total/README.md` | API: confirmação no payload; histórico separado |
| RN-GRADIP-011 | IMPLEMENTADA | Retificação de formulário: conferir janela novamente no envio | exclusão/trancamento/parcial READMEs | verificar janela no instante da gravação |
| RN-GRADIP-012 | INSTITUCIONAL | Contagem: obrigatórias exatas, sem compensação; eletivas excedentes podem compensar livres conforme ruleset; branco=zero | `docs/sistemas/painel-solicitacoes/CONTAGEM_DE_CREDITOS.md` (decisão funcional 14/10/2026) | versões de regras e motor de teste |
| RN-GRADIP-013 | IMPLEMENTADA | Grade visual considera somente SIM, não-prática, semestre ideal 1..10, dia útil, fim após início | `docs/sistemas/grade-horaria-visual/README.md` | VIEW/consulta pública; não valida oferta acadêmica |
| RN-GRADIP-014 | IMPLEMENTADA | Um Nº USP pode possuir diferentes colações; pasta Drive é da pessoa, não do processo | `docs/sistemas/pedido-colacao-grau/README.md`, `emissao-diplomas/README.md` | UNIQUE por processo/colação a definir; sem apagar pasta |
| RN-GRADIP-015 | IMPLEMENTADA | Pedido de colação 2.x usa chave de envio, protocolo e versões persistidas | `pedido-colacao-grau/src/ColacaoPedidos.gs` (não implantado) | idempotency_record; teste 17–18 |
| RN-GRADIP-016 | PROPOSTA | Alterações administrativas exigem concessão ativa no SQL ao gravar, não apenas no carregamento HTTP | novo desenho; `sql/001_baseline.sql` | teste 11 revogação |
| RN-GRADIP-017 | PROPOSTA | Auditoria de alteração deve ocorrer na mesma transação do registro | novo desenho | testes 06, 09, 12, 16 |
| RN-GRADIP-018 | PROPOSTA | Uma requisição nunca pode ser fisicamente apagada pelo aplicativo | novo desenho | teste 15; política de expurgo pendente |
| RN-GRADIP-019 | DEFEITO | Excluir registro de diploma pode apagar a pasta de várias colações | risco documentado em `emissao-diplomas/DADOS_E_SEGURANCA.md`, 4.0.1 propõe correção | proibir cascata em pasta e documento |
| RN-GRADIP-020 | PENDENTE | Fonte normativa, prazos e situações aceitas para abertura/trancamentos/exclusão | documentos de apps, não prova normativa completa | validação do Serviço + normas USP |
| RN-GRADIP-021 | PENDENTE | A autorização para estudante egresso deve admitir conta verificada sem e-mail USP ativo | requisito do mandato | fluxo de prova de vínculo institucional |
| RN-GRADIP-022 | PROPOSTA | Documentos novos criam versão, não substituem silenciosamente objeto externo | contrato futuro colação; docs `CONTRATO_INTEGRACAO.md` | versionar `document_object.supersedes_document_id` |
| RN-GRADIP-023 | PROPOSTA | Worker nunca aceita ID de actor/grant vindo do navegador como autoridade | segurança; proposta | testes API ainda não executados |
| RN-GRADIP-024 | PENDENTE | Validade institucional e fonte do catálogo de disciplinas/aliases/substituídas | `estrutura-curricular/BASE_DISCIPLINAS.md`, `trancamento-parcial/README.md` | confirmar modelo de aliases e versões |

## Semântica e cobertura

As regras de validação de campos e de etapas de todos os gerenciadores **não foram integralmente extraídas** do código. A tabela é um catálogo inicial com rastreio, não a enumeração completa exigida para homologação. Ampliar antes de mapear 1:1 o legado. Em especial, a tipagem de `kind` e os estados do SQL são **PROPOSTA** e não foram aprovados pelo Serviço de Graduação.
