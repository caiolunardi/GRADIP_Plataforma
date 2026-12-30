# GRADIP — Parecer independente P0 da arquitetura de dados Claude

**Data:** 15/11/2026. **Autor:** ChatGPT (auditoria independente, sem participação na redação do PR #13).
**Objeto congelado:** PR #13, commit 0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9.
**Base de legado:** Sistemas_IPUSP_GoogleScript@a08959c557bce551907e75f1db3e1183c5647064.
**Mandato:** docs/banco/PLANO_IMPLEMENTACAO.md §3; docs/banco/PARECER_RODADA_1.md §H.
**Escopo:** análise e documentação; nenhuma alteração no PR #13, nenhum merge, deploy, recurso Google ou banco remoto.

## 0. Veredito

**P0 NÃO APROVADO NESTA RODADA; correção documental e reexecução independente necessárias.**

O projeto de Claude é abrangente, rastreável e tecnicamente sério. A distribuição em núcleo/transversal/domínios, separação pessoa-vínculo-conta, 205 referências SQL, modelagem própria por módulo, migração e governança constituem uma base competitiva para a futura consolidação. O autor não alegou homologação D1 nem produção.

Há, contudo, **um bloqueante arquitetural demonstrado no contrato de autorização de escrita (B-01)**: o modelo de unidade de trabalho exemplificado não integra à condição de gravação a validade atual da concessão de acesso. A verificação no Worker anterior ao lote deixa aberta uma janela de revogação. O problema pode ser corrigido sem redesenhar todo o esquema, mas exige mudança formal no contrato, prova negativa no mesmo banco e revisão dos modelos de operação.

Existe ainda **uma pendência de prova da própria auditoria (B-02)**: os comandos da ferramenta completa de Claude não foram reexecutados pelo revisor, porque o acesso disponível nesta sessão ao repositório privado era de leitura via conector GitHub, sem checkout executável no runtime. Os resultados 30/30 e 13 planos continuam sendo resultados relatados pelo PR, não uma certificação independente. Este parecer fornece comandos exatos para o gate residual.

**Consequência:** não ratificar os ADRs nem começar migrations de implementação com base exclusiva neste parecer. Autorizar, se desejado, uma rodada 2 documental específica e o fechamento dos gates de P0. A prova D1 (P1) permanece separada.

## 1. Método e evidências realizadas

1. Conferidos PR #13, SHA de referência, roteiro de P0, parecer §H, arquitetura, modelo lógico, extensibilidade, integridade/concorrência, autenticação, decisões DP, catálogo de regras, código da ferramenta e 18 SQLs de proposta.
2. Inspeção estática dos 18 SQLs: **103 CREATE TABLE, 196 CREATE INDEX, 2 CREATE VIEW, 8 CREATE TRIGGER e 205 ocorrências de REFERENCES**. As contagens coincidem com o parecer do autor. É inspeção textual, não carga integral em SQLite/D1.
3. Amostra determinística de dez regras (semente 20261115, embaralhamento xorshift32 de 142 regras com fonte de legado): resultados em seção 4 e arquivo EVIDENCIAS_P0.md. Consulta direta aos arquivos citados do legado.
4. Leitura e juízo individual das 29 decisões DP-01 a DP-29: ver MATRIZ_DECISOES_P0.md.
5. Nova extensão conceitual com **Ofícios internos**, processo sem solicitante acadêmico: ver seção 5.
6. Varredura textual indicativa dos 74 arquivos alterados no PR: e-mails candidatos e tokens longos. Não foram identificados e-mails reais introduzidos pelos arquivos novos de docs/banco. Três ocorrências institucionais no arquivo Contexto/ATUAL.md preexistiam ao PR; o patch adiciona apenas referência ao PR #13. Essa busca NÃO substitui gitleaks, inspeção de bytes, análise de IDs reais e auditoria de segredos.
7. Duas reproduções independentes mínimas com SQLite 3.46.1 em memória, com objetos e dados sintéticos: (a) revogar concessão depois da consulta e antes da gravação permite alterar o pedido com o predicado usado no contrato; (b) o CHECK usado para UUID aceita uma cadeia de 36 hífens. O script de reprodução está anexado ao PR desta auditoria. Essas provas não carregam o esquema integral de Claude.

**Não executado:** node --no-warnings docs/banco/ferramentas/ddl.mjs conferir; node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir; suíte inteira C1–C11; EXPLAIN em banco criado pelo DDL; testes D1/Worker. Não atribuir a essas etapas o rótulo EXECUTADO pelo auditor.

## 2. Achados e classificação

### B-01 — BLOQUEANTE P0 — Concessão de acesso não participa do predicado transacional de escrita

**Fonte:** docs/banco/INTEGRIDADE_E_CONCORRENCIA.md §3; docs/banco/AUTENTICACAO_E_PERMISSOES.md §§4–5; docs/banco/ferramentas/ddl.mjs, função concluirPedido.

No molde TRT.PEDIDO.CONCLUIR, a instrução inicial insere a marca quando o pedido possui estado PENDENTE, a versão esperada e execução ainda não concluída. Ela **não consulta** ace_atribuicoes, ace_perfil_operacoes, ace_sessoes nem o escopo aplicável. Os UPDATEs seguintes são protegidos apenas pela existência da marca. A documentação trata recusa de permissão como verificação anterior do Worker.

**Prova independente mínima:** concessão válida na primeira leitura; revogação confirmada; execução das mesmas condições de marca/UPDATE em uma transação SQLite sintética; pedido terminou CONCLUIDO, versão 2, apesar da revogação anterior à escrita. É uma prova do defeito do predicado documentado, não de API inexistente ou do D1 remoto.

**Impacto:** uma operação pode prevalecer usando autorização obsoleta, apesar da intenção de revogação em efeito imediato. Afeta qualquer escritor que usar o molde sem guarda de autorização na mesma unidade transacional.

**Correção exigida:** contrato que vincule operação, ator, grant vigente, perfil habilitado, escopo do objeto, validade temporal e status/sessão aplicáveis à condição transacional. Para cenários em que a autenticação HTTP ou sessão não possa ser revalidada dentro do banco, explicitar a fronteira de consistência e o mecanismo de revogação efetiva. Criar teste negativo: ler como autorizado → revogar e confirmar → tentar gravar com versão ainda válida → nenhuma mudança de negócio, histórico ou tarefa de sucesso. Repetir em SQLite e D1 local no pacote aplicável. Atualizar ADR-B004, autorização, ferramenta e descrição do gate.

**Aceite:** a prova negativa falha no desenho anterior e passa no revisado; nenhum caminho de escrita reutiliza um snapshot de permissão sem limite de validade documentado.

### B-02 — BLOQUEANTE PARA ENCERRAR P0, não defeito comprovado do esquema — Falta reexecutar a ferramenta completa

**Fonte:** docs/banco/PLANO_IMPLEMENTACAO.md §3, item 1, e PARECER_RODADA_1.md §H.

Os dois comandos de conferência e a bateria C1–C11 são entrada formal do P0. O auditor inspecionou o código e verificou as contagens estáticas, mas não obteve um checkout da branch privada no runtime. Assim, não é possível afirmar que a saída do PR foi reproduzida. Os 30 cenários e 13 planos de consulta permanecem **RELATADOS_PELO_AUTOR**.

**Correção de processo:** executar os comandos sobre o SHA 0bfa1b9, registrar versão do Node/SQLite, stdout/stderr, exit code, hash da ferramenta e árvore limpa. Depois reproduzir após corrigir B-01. O responsável pode fazer a prova em estação local ou outro agente com ambiente de execução autorizado.

### N-01 — NÃO BLOQUEANTE P0; exige ajuste de confiança — Duas regras da amostra têm prova menos forte que sua classificação

**Fonte:** REGRAS_DE_NEGOCIO.md, EXC-R07 e AUD-R04; legado de exclusão e auditoria.

EXC-R07 (sem limite de pedidos por aluno) foi marcada CI/Confirmado. O formulário recupera histórico e não mostrou, nos trechos examinados, uma proibição de novas solicitações; isso é **evidência por ausência de condição**, não uma comprovação positiva de inexistência de limite em todas as camadas. Recomenda-se teste do legado ou anotação de confiança.

AUD-R04 (não copiar nome/Nº USP/e-mail do aluno na auditoria) descreve minimização de campos de alteração. Porém a documentação de Habilitações registra **termos de pesquisa que podem conter nome ou Nº USP** na auditoria legada. Distinguir explicitamente ALTERACOES, EVENTOS e navegação; a proposta DP-10 altera esse comportamento, e não deve ser descrita como equivalência integral ao legado.

### N-02 — NÃO BLOQUEANTE P0; corrigir DDL antes de P2 — CHECK de UUID valida conjunto de caracteres, não estrutura

**Fonte:** 01_sis.sql (sis_execucoes_em_curso.execucao_id) e outras colunas UUID.

A condição length(id)=36 AND id NOT GLOB '*[^0-9a-f-]*' aceita uma string de 36 hífens. Uma reprodução SQLite mínima confirmou. Portanto a expressão anotada como validação de formato UUID não garante grupos 8-4-4-4-12 nem posições dos separadores. O Worker pode ter validação adicional, mas a restrição SQL promete mais do que entrega. Corrigir ou documentar conscientemente o limite e testar entradas malformadas.

### N-03 — NÃO BLOQUEANTE P0; bloqueia P2 sem P1 — Compatibilidade D1 não comprovada

**Fonte:** PARECER_RODADA_1.md §H e PLANO_IMPLEMENTACAO.md §4.

O autor reconhece corretamente que D1 batch, recursos específicos de SQLite, rebuild de tabela referenciada, migrations com falha e métricas Free não foram testados. Esta é uma **ressalva honesta e encaminhada ao P1**, não um falso positivo que permita reprovar sozinho o P0. O P0 não autoriza nenhuma migration nem banco remoto.

### N-04 — NÃO BLOQUEANTE P0; decisões antes de P3/P6 — Auditoria e dados pessoais dependem de política

**Fonte:** DP-10, DP-11, DP-21; ddl/proposta/06_aud.sql.

Não existe homologação da finalidade, minimização, retenção e política de acesso aos valores pessoais N2 copiados na auditoria. A estratégia de não apagar nada enquanto a instituição decide é aceitável para protótipo sintético, não como retenção indefinida em produção. O selo encadeado e os gatilhos não configuram WORM institucional por si sós. Exigir classificação por campo e decisão do controlador.

### N-05 — NÃO BLOQUEANTE P0; alta prioridade P2 — Incorporação de pessoa pode criar operações grandes e conflitos

**Fonte:** DP-26, ARQUITETURA.md regra R5, INTEGRIDADE_E_CONCORRENCIA.md §3.1.

Reapontar todas as referências de estado atual num batch, por reações de diversos módulos, é coerente para preservar unicidades, mas carece de limite operacional medido, matriz de referência e procedimento para conflito entre dados de duas pessoas. Definir pré-visualização, estratégia de resolução, invariantes históricos e teste com número máximo sintético de processos antes de implementar. Confirmar CPU e volume no D1.

### N-06 — NÃO BLOQUEANTE P0; prioridade P4 — Reação pós-batch da colação requer garantia de recuperação

**Fonte:** DP-19 e INTEGRIDADE_E_CONCORRENCIA.md §§3.1 e 8.

A proposta considera executar o encaminhamento automático depois do batch original, até por ctx.waitUntil, e prevê reprocessamento ao abrir a página administrativa. Uma requisição não é fila durável; falhas ou ausência de abertura da página podem atrasar silenciosamente o processo. Especificar outbox/job persistente ou reconciliação agendada com verificação de pendências, idempotência e prazo de atendimento antes de ativar a reação automática.

### N-07 — NÃO BLOQUEANTE P0; decisão P4 — Grade pública durante preenchimento

**Fonte:** DP-29 e GH-R12.

Preservar a leitura ao vivo replica comportamento legado, mas uma prévia de preenchimento não equivale a grade oficialmente ratificada. Exigir definição de status e rotulagem, publicação, histórico e autoridade pela secretaria/CG antes do módulo funcional. Os snapshots do frontend não são evidência de homologação acadêmica.

### N-08 — NÃO BLOQUEANTE P0; decisões P5/P6 — Migração, jurisdição e backup ainda sem prova

**Fonte:** DP-11, DP-16, DP-17, DP-18, DP-25, MIGRACOES.md, ESTRATEGIA_MIGRACAO_LEGADO.md.

Apenas desenho e plano: não houve carga acadêmica real, medição de pico, Time Travel/restauração, exportação íntegra, ensaio de perda do provedor, nem validação institucional de transferência/retencão. Não inferir que D1 Free ou Paid já está aprovado. Backups no Drive exigem procedimento que realmente restaure os vínculos e a auditoria.

## 3. Conferência dos critérios de reprovação citados pelo autor em §H

| Critério do mandato | Resultado independente |
| --- | --- |
| Núcleo limitado aos módulos atuais / extensão obriga redesenho | Sem sinal de bloqueio conceitual: simulação APR e nova extensão OFI no papel. Não foi executado SQL de OFI. |
| Cadastros duplicados, relação crítica só texto | 205 REFERENCES nos 18 DDLs e seis referências polimórficas controladas; sem duplicidade evidente na inspeção. Não prova todas as invariantes semânticas. |
| Regras sem origem | 161 linhas com IDs, classe, confiança e fonte. Na amostra, duas ressalvas de força da prova (N-01); não é cobertura universal confirmada. |
| Tabelas sem documentação, relações sem cardinalidade | Anotações e dicionário presentes; a conferência da ferramenta não foi reexecutada. |
| Documentação contradiz esquema | Contagens conferidas; equivalência semântica e regras de autorização exigem ajuste B-01. |
| Migrations/compatibilidade/impacto | Há planos e contratos, inclusive C9 documentando falha da reconstrução ingênua. Prova D1 e migrations em ambiente local ficam para P1. |
| Dependência informal/ausência de guia | GUIA_NOVO_MODULO, ADRs e documentação por domínio existem; avaliação positiva. |
| Histórico / concorrência / idempotência | Há desenho e testes SQLite do autor. A guarda transacional omite autorização vigente (B-01). |
| Regras institucionais inventadas | Em geral distinguem proposta/legado/decisão. DP-22/23/26 precisam de decisão humana antes de congelar constraints. |
| JSON/EAV/motor genérico excessivo | Boa contenção declarada: JSON delimitado, domínios próprios e catálogo de solicitação. |
| Procedimento de novo módulo | Bem documentado, inclusive distinção de fluxo interno sem solicitante; teste OFI no papel viável. |

**Juízo:** a afirmação do §H de que nenhum critério de reprovação se aplica deve ser **qualificada**, não aceita sem revisão: o principal problema é a semântica de segurança da unidade de trabalho, além do gate independente de execução ainda faltante.

## 4. Sorteio e confronto de dez regras com fontes do legado

Amostra reprodutível: regras com fonte Fxx, não-IP, da tabela §5, 142 candidatas; embaralhamento Fisher-Yates com xorshift32, semente decimal 20261115; dez primeiras. A leitura foi focada nas fontes pertinentes, não uma execução de todo Apps Script.

| Regra | Fonte independente consultada | Juízo |
| --- | --- | --- |
| PES-R05 | busca-alunos/src/Codigo.gs: TAMANHO_MAXIMO_CAMPO=500 e normalização | Sustenta limite geral de campo; obrigatoriedade do nome requer leitura de validador específico; PARCIAL |
| EC-R06 | estrutura-curricular/src/BaseDisciplinas.gs e EnvioGrade.gs: precedência Psicólogo/Bacharelado/Licenciatura | CONFIRMADA no código/documentação |
| EC-R12 | estrutura-curricular/REGRAS.md: currículo de 12 dígitos e partes 5+4+3 | DOCUMENTADA, conforme classe da regra |
| GH-R06 | estrutura-curricular/src/EnvioGrade.gs: formato grade-horaria-envio/1 e hash da representação canônica | CONFIRMADA |
| TRP-R06 | trancamento-parcial/README.md e Codigo.gs: gerenciador ausente do Git; formulário cria pendente | CORRETAMENTE DESCONHECIDA; lacuna L-01 |
| EXC-R07 | exclusao-disciplinas/formulario/src/Codigo.gs: histórico de vários pedidos e novo envio | INDICIÁRIA, não prova positiva universal de inexistência de limite (N-01) |
| EC-R10 | estrutura-curricular/src/Importacao.gs: preparar/confirmar, recálculo e assinatura | CONFIRMADA |
| COL-R06 | pedido-colacao-grau/src/ColacaoPedidos.gs: procuração SIM exige nome e RG/CIN | CONFIRMADA |
| AUD-R04 | shared/auditoria/Auditoria.gs, abertura-habilitacoes/AUDITORIA.md | PARCIAL: separar alteração de busca/navegação (N-01) |
| MIG-R05 | docs/arquitetura/GUIA_DE_MIGRACAO_TECNOLOGICA.md: duas variantes de ingresso e descrição de disciplina | DOCUMENTADA |

**Amostra adicional de coerência:** DIP-R05 (emissao-diplomas/src/HistoricoMotor.gs: APTO/NAO_APTO/CONFERIR, null não equivale a zero); GH-R01 (estrutura-curricular/planilha-grade/Validacoes.gs: Prática → Horário Variável). Ambas com evidência positiva.

## 5. Teste de extensibilidade no papel: Ofícios internos (OFI)

Escolha distinta da simulação de Aproveitamento de Estudos (APR). Ofício é processo interno da equipe, sem aluno solicitante, sem janela de formulário e sem protocolo de solicitação acadêmica.

Modelo conceitual de domínio novo:
- **ofi_processos**: id, unidade_emissora_id → ins_unidades, responsável_pessoa_id → pes_pessoas, documento_principal_id → doc_documentos, status, versão, data.
- **ofi_destinatarios**: processo_id → ofi_processos, unidade_destino_id → ins_unidades ou destinatário externo explicitamente validado; política de destinatário.
- **ofi_tramites**: processo_id → ofi_processos, sequência, operação, ator_pessoa_id → pes_pessoas, instante, status e eventual documento vinculado.

Registros novos: sis_modulos(OFI), ace_operacoes/perfis/concessões, tipos de int_tarefas (se houver envio), cadastro documental e contrato de API. Auditoria usa aud_eventos com objeto OFI; não é exigido adicionar linha em sol_tipos ou sol_solicitacoes. GUIA_NOVO_MODULO.md §1 reconhece explicitamente trabalhos internos sem solicitante como ofícios.

**Resultado no papel:** nenhum ajuste estrutural obrigatório no núcleo para este serviço; três tabelas e catálogo de operações do domínio bastam para o cenário descrito. Não foi feito DDL executável para OFI nem teste de migrations/ACL; a extensão não prova custo ou comportamento real. Recomenda-se testar com um processo sem documento, dois destinatários e uma falha na expedição, com trilha auditável.

## 6. Condições objetivas para nova avaliação P0

**C1 — Arquitetura:** corrigir B-01 formalmente, inclusive a decisão sobre revogação concorrente, e atualizar exemplos/contratos. Teste negativo que mostre mudança zero após revogação deve ser incluído.

**C2 — Execução independente:** checkout limpo do SHA auditado, ambos os comandos do plano §3, logs completos, versões e exit code; depois reexecutar sobre o commit corretivo. Não usar relatório do autor como substituto.

**C3 — Rastreabilidade:** ajustar confiança/escopo de EXC-R07 e AUD-R04 e vincular as diferenças do legado às DP e testes.

**C4 — Governança:** responsável deve decidir DP-01 em detalhe, manter os ADRs como PROPOSTOS até avaliação/aceite e definir ordem de módulos P4. A matriz das outras 28 DP é aconselhamento, não decisão.

**C5 — Limite de aceite:** conclusão de P0 libera, no máximo, o planejamento de P1. P1 D1 local e eventual D1 remoto descartável têm gates e autorizações distintos; nada neste parecer permite banco de homologação, aplicação de migrations ou dados reais.

## 7. Fontes

- PR auditado: https://github.com/caiolunardi/GRADIP_Plataforma/pull/13
- Roteiro e parecer de origem: https://github.com/caiolunardi/GRADIP_Plataforma/tree/0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9/docs/banco
- Legado examinado: https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/tree/a08959c557bce551907e75f1db3e1183c5647064
- Matriz de decisões e prova sintética: arquivos vizinhos nesta branch independente.

**Autorização:** esta revisão não altera PR #13, a main, nenhum Worker, Apps Script ou banco remoto. Veredito técnico de agente não substitui aprovação humana.
