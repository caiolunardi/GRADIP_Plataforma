# Fidelidade ao legado: Trancamento Total

O Trancamento Total é o caso comum de escrita deste confronto. Aqui estão as doze regras sondadas nas três propostas, a fonte de cada resultado, as diferenças deliberadas, as decisões acadêmicas e de serviço ainda em aberto e o tratamento de `EXC-R07` e `AUD-R04` pedido pelo mandato (N-01 e C3 do parecer da P0).

## 1. Fontes e método

**Legado.** `caiolunardi/Sistemas_IPUSP_GoogleScript` no commit `a08959c557bce551907e75f1db3e1183c5647064`, só leitura:

| Sigla | Arquivo | Observação |
|---|---|---|
| F | `sistemas/trancamento-total/formulario/src/Codigo.gs` | formulário dos alunos, v1.3 |
| G | `sistemas/trancamento-total/gerenciador/src/Codigo.gs` | gerenciador da equipe, v1.1 no repositório; segundo o README dele, a 1.0 em uso fica fora do Git |
| D | `docs/sistemas/trancamento-total/DADOS_E_SEGURANCA_GERENCIADOR.md` | dados e segurança do gerenciador |

**Propostas.** Claude `fb9d607` (PR #13), Grok `1e6297b` (PR #1) e GPT `c0b6e15` (PR #11). Os caminhos das fontes são relativos à pasta de cada autor: `docs/banco/` não precisa de prefixo no Claude porque ele cita a partir da raiz; no Grok, a base é `docs/banco-grok/`; no GPT, `docs/banco-chatgpt/`.

**Método.** As regras estão em `evidencias/roteiros/f1_regras.json`, lido pelos três roteiros (`f1_claude.mjs`, `f1_grok.py`, `f1_gpt.mjs`). Cada roteiro chama a ferramenta ou o serviço do autor e grava uma linha por regra em `evidencias/logs/f1-*.jsonl`, com a sondagem, o que se observou, a classe e a fonte. Todas as células são reexecução própria (RE). Ambiente e comando em [EVIDENCIAS.md](EVIDENCIAS.md).

**Classes.**

| Classe | Quando se aplica |
|---|---|
| FIEL | a proposta impõe a regra e a sondagem confirma |
| PREVISTO | a regra está registrada para uma camada ou operação ainda não implementada, e a sondagem mostra que o DDL ou o serviço atual não a impõe |
| DIFERENÇA DELIBERADA | comportamento diferente, com motivo registrado |
| DIVERGENTE | comportamento diferente, sem decisão ligada à regra do legado |
| LACUNA | não modelada |

PREVISTO não é FIEL. Quer dizer que a proposta assumiu a obrigação e indicou o pacote, mas a prova só existe quando o pacote entregar o teste.

## 2. Regras, resultado e fonte

| Regra | Enunciado | Legado | Claude | Grok | GPT |
|---|---|---|---|---|---|
| FL-01 | Estados Pendente e Concluído | G L449–452, L756–765 | FIEL: catálogo `sol_estados` e chave estrangeira composta; estado fora do catálogo é recusado. `docs/banco/ddl/proposta/22_trt.sql` L15–17 | DIVERGENTE: acrescenta INDEFERIDO e CANCELADO, com transições em `sol_transicao` conferidas no batch. `F_DDL/30_catalogo_base.sql` L129–132, L152–156; `L_RISCOS_PENDENCIAS.md` L10 (P-02 não cobre o TT) | DIVERGENTE: estados genéricos (PENDING, IN_REVIEW, COMPLETED, REOPENED, REJECTED, CANCELLED); voltar a PENDING é recusado. `historico/pacote-2026-11-14/sql/001_baseline.sql` L97; `revisao/sql/006_integridade.sql` L109–115 |
| FL-02 | Voltar para Pendente limpa a Data de Conclusão | G L19, L761–764 | PREVISTO: `TRT.PEDIDO.REABRIR` registrada, sem roteiro na ferramenta; um UPDATE direto mantém `encerrado_em`. `docs/banco/REGRAS_DE_NEGOCIO.md` L349 (TRT-R02); `22_trt.sql` L51 | FIEL: a reabertura limpa `concluido_em`. `G_verificacao/servico.py` L110–112; `B_CATALOGO_REGRAS.md` L77 (SOL-09) | FIEL: REOPENED com `completed_at` nulo. `revisao/lab/service.mjs` L167; `006_integridade.sql` L107 |
| FL-03 | Ciência e confirmação "Sim" obrigatórias | F L554–563 | FIEL: CHECK `confirmou_trancamento = 1`. `22_trt.sql` L34; REGRAS L352 (TRT-R05) | PREVISTO: SOL-19 registrada; o envio sem declaração é aceito. `B_CATALOGO_REGRAS.md` L87; `F_DDL/06_per_sol.sql` L160; `servico.py` L61 | FIEL: DOMAIN_INPUT_INVALID no serviço e CHECK no DDL. `service.mjs` L54–57; `006_integridade.sql` L124–126 |
| FL-04 | Pedido pendente do mesmo e-mail exige confirmação, conferida dentro da trava | F L578, L608–615 | PREVISTO: TRT-R01 no P2; o DDL só guarda `ciente_pedido_pendente` e aceita o segundo pedido. REGRAS L348; `22_trt.sql` L35, L45 | FIEL: DUPLICIDADE sem confirmação e aceito com ela, conferido no batch. `servico.py` L47–54; `30_catalogo_base.sql` L117; `B_CATALOGO_REGRAS.md` L72 (SOL-04) | FIEL: DUPLICATE_CONFIRMATION_REQUIRED, conferido no batch. `service.mjs` L129–131; `MATRIZ_RASTREABILIDADE.md` L21 (TRT-01) |
| FL-05 | Ano de ingresso de 2000 até o ano atual | F L463–474 | PREVISTO: TRT-R04 no P2; o DDL aceita de 1900 a 2200, e 1950 passa. REGRAS L351; `22_trt.sql` L32 | DIVERGENTE: o CHECK aceita de 1950 a 2100, e 1990 passa; o serviço não valida. `06_per_sol.sql` L217 | FIEL: 1990 e o ano seguinte recusados no serviço. `service.mjs` L60–63; `006_integridade.sql` L129 |
| FL-06 | E-mail de contato obrigatório (até 200 caracteres, formato de e-mail) | F L476–486 | PREVISTO: TRT-R08 no P2; o DDL aceita NULL, que o comentário reserva à linha migrada. REGRAS L355; `22_trt.sql` L33 | LACUNA: `email_contato_id` opcional, sem regra. `06_per_sol.sql` L218; `A_INVENTARIO_LEGADO.md` L169 | LACUNA, registrada pelo autor. `MATRIZ_RASTREABILIDADE.md` L21 |
| FL-07 | Recibo depois da gravação; a falha do recibo mantém o pedido | F L643–653 | PREVISTO: P4, com mensagem e tarefa no batch do envio. REGRAS L356 (TRT-R09); `05_int.sql` L140, L171 | FIEL: EMAIL_RECIBO no batch do envio. `servico.py` L75–77; `I_INTEGRACOES_MIGRACAO.md` L16 | FIEL: RECEIPT no batch do envio. `service.mjs` L155 |
| FL-08 | Aviso opcional ("Avisar aluno"), com reserva ENVIANDO…; aviso já feito ou reserva interrompida exige confirmação de reenvio | G L710, L726–740, L775–806 | PREVISTO: aviso em operação própria (`TRT.ALUNO.AVISAR`); a pré-condição recusa qualquer segundo aviso, e a confirmação de reenvio é do P4. REGRAS L354 (TRT-R07); `docs/banco/ferramentas/ddl.mjs` L439–445 | DIVERGENTE: aviso automático em todo estado terminal; a segunda conclusão gera outro. `servico.py` L113–116 | DIVERGENTE: aviso opcional, mas o segundo e o terceiro avisos entram sem confirmação; o autor liga a confirmação à reconciliação do executor. `service.mjs` L170–173; `MATRIZ_RASTREABILIDADE.md` L22 |
| FL-09 | Versão conferida e incrementada na gravação | G L722, L767–769 | FIEL: CONFLITO na segunda conclusão com a versão 1. REGRAS L350 (TRT-R03); `ddl.mjs` L378–397 | FIEL: CONFLITO_VERSAO. `B_CATALOGO_REGRAS.md` L76 (SOL-08) | FIEL: VERSION_CONFLICT. `service.mjs` L166–168 |
| FL-10 | Sem janela de período no envio | F, busca sem ocorrência (evidência por ausência) | FIEL: serviço contínuo, `janela_id` nulo. `08_sol.sql` L140 | DIVERGENTE: `modo_abertura` JANELA; sem janela aberta, JANELA_FECHADA. `30_catalogo_base.sql` L117; `servico.py` L44–46 | FIEL: TOTAL_LEAVE dispensa janela. `service.mjs` L59; `006_integridade.sql` L85–95 |
| FL-11 | Sem autorização no servidor; a fronteira é o acesso "Somente eu" | D L30–43 | DIFERENÇA DELIBERADA: autorização no instante da decisão (ACE-R09); o perfil do TT registra o achado do legado. `22_trt.sql` L42; REGRAS L204, L263 | DIFERENÇA DELIBERADA: `SQL_AUTORIZADO` no batch. `B_CATALOGO_REGRAS.md` L31 (ACE-10) | DIFERENÇA DELIBERADA: `current_grant` no batch; o autor não liga a diferença ao achado do legado. `service.mjs` L165–166; `006_integridade.sql` L98–101 |
| FL-12 | Sem histórico de estados: a planilha guarda a situação atual, a última data de conclusão e o carimbo do aviso | G L83–97 | DIFERENÇA DELIBERADA: `sol_eventos` no mesmo batch. `08_sol.sql` L177; `22_trt.sql` L6–9 | DIFERENÇA DELIBERADA: histórico gravado por gatilho. `06_per_sol.sql` L141–151 | DIFERENÇA DELIBERADA: histórico gravado por gatilho. `001_baseline.sql` L229, L271–284 |

**Contagem.**

| Proposta | FIEL | PREVISTO | DIVERGENTE | LACUNA | DIFERENÇA DELIBERADA |
|---|---|---|---|---|---|
| Claude | 4 | 6 | 0 | 0 | 2 |
| Grok | 4 | 1 | 4 | 1 | 2 |
| GPT | 7 | 0 | 2 | 1 | 2 |

O GPT é o mais fiel hoje porque já tem o envio validado no serviço do laboratório. O Claude não diverge em nenhuma regra, mas seis delas só viram prova quando o P2 e o P4 entregarem o envio e o aviso. O Grok diverge em quatro regras: os estados e a janela vêm do catálogo dele, a faixa do ano vem de um CHECK e o aviso automático vem do serviço.

## 3. Diferenças deliberadas

As três propostas mudam o legado nos mesmos dois pontos, pelo mesmo motivo de segurança e rastreabilidade.

- **Autorização no servidor (FL-11).** No legado, quem abre o gerenciador consegue gravar: a única fronteira é o compartilhamento "Somente eu" (D L30–43). As três conferem a autorização no batch de escrita. O Claude e o Grok registram o motivo; o GPT impõe a regra sem ligá-la ao achado do legado. A régua de vigência, porém, não é a mesma. Só o Claude confere no batch, pelo relógio do banco, o prazo da atribuição e a sessão. O GPT confere o prazo do grant pelo relógio do banco, mas não a sessão. O Grok compara o prazo com a hora do Worker e também não confere a sessão (CC-A2 e CC-A3 na [MATRIZ.md](MATRIZ.md)).
- **Histórico de estados (FL-12).** O legado guarda só a situação atual, a última data de conclusão e o carimbo do aviso (G L83–97). O Claude grava `sol_eventos` no mesmo batch; o Grok e o GPT gravam o histórico por gatilho. Nos três, a migração precisa dizer o que fazer com o histórico que o legado não tem: o caso CC-D1-carga mostra que só o GPT grava o histórico dos migrados com a data da carga em vez da data da fonte.

## 4. Decisões acadêmicas e de serviço em aberto

Nenhuma delas cabe ao banco. Cada uma muda um teste, um catálogo ou a migração, e por isso precisa estar decidida antes do pacote indicado. As propostas que já escolheram um caminho estão citadas para mostrar o efeito, não como recomendação.

| Decisão | O que o legado faz | O que muda conforme a escolha | Quem decide | Antes de |
|---|---|---|---|---|
| Estados do TT | só Pendente e Concluído (FL-01) | Indeferimento e cancelamento pelo aluno (Grok) ou estados genéricos com REOPENED (GPT) criam estados que a migração não tem de onde tirar e que os relatórios da equipe passam a mostrar | responsável e Serviço de Graduação | P4 (TT) |
| Reabertura | volta para Pendente e limpa a data de conclusão (FL-02) | Com um estado REOPENED (GPT), a fila de pendentes tem de olhar dois estados. A DP-15 já faz a mesma pergunta para Habilitações: mostrar a conclusão vigente e guardar todas | responsável e Serviço de Graduação | P4 (TT) |
| Aviso ao aluno | opcional, com confirmação de reenvio (FL-08) | Aviso automático em todo estado terminal (Grok) dobra as mensagens numa reabertura seguida de nova conclusão. Reenvio sem confirmação (GPT) perde a proteção que o legado tem contra aviso duplicado | responsável e Serviço de Graduação | P4 (TT) |
| Faixa do ano de ingresso | de 2000 até o ano atual (FL-05) | Manter o limite inferior recusa alunos antigos no envio novo; na migração, uma linha fora da faixa vira divergência, não pedido | responsável e Serviço de Graduação | P2 (regra TRT-R04) |
| E-mail de contato | obrigatório (FL-06) | Sem a regra (Grok, GPT), o aviso fica sem o endereço que o aluno informou para isso | responsável | P2 (regra TRT-R08) |
| Janela de período | não há (FL-10, evidência por ausência) | Uma janela (Grok) recusa pedidos fora dela. O legado aceita o ano todo | responsável e Serviço de Graduação | P4 (TT) |
| Chave do pedido em duplicidade | o e-mail do formulário (FL-04) | As três conferem pela pessoa. Isso pega o mesmo aluno com dois e-mails, mas exige que a migração ligue e-mails a pessoas (DP-23) | responsável | P2 (DP-23) |

## 5. Força da evidência e escopo: `EXC-R07` e `AUD-R04`

O parecer da P0 ([PARECER_P0.md](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a6e369af07920bdac0a0bdb8c8e1c6241f57107e/docs/auditorias/banco-claude-p0-20261115/PARECER_P0.md) @ `a6e369a`, N-01 e condição C3) pediu para ajustar a confiança de `EXC-R07` e o escopo de `AUD-R04`. Em `fb9d607`, as duas linhas continuam como estavam: `docs/banco/REGRAS_DE_NEGOCIO.md` L326 (`EXC-R07`, CI, Confirmado) e L272 (`AUD-R04`, CI, Confirmado, "todas de alteração"). O ajuste não foi aplicado nesta rodada porque o PR #13 está congelado como fonte do confronto. Ele entra no PR #13 junto com as correções da seção 3 do [PARECER.md](PARECER.md).

### `EXC-R07`: sem limite de pedidos por aluno

- **O que o legado mostra.** O formulário de exclusão monta o histórico de vários pedidos do mesmo aluno e permite um novo envio: `sistemas/exclusao-disciplinas/formulario/src/Codigo.gs` @ `a08959c`, L567 (um pedido fica pendente enquanto alguma disciplina estiver pendente), L613–624 (agrupamento das linhas em pedidos), L632 (`buscarHistorico_`) e L698 (o histórico volta à página).
- **O que não mostra.** Nenhum trecho examinado proíbe um novo pedido, e nenhum impõe um limite. Isso é evidência por ausência de condição, não prova positiva de que não existe limite em nenhuma camada (por exemplo, numa orientação dada à equipe fora do código).
- **Classificação proposta.** Confiança INDICIÁRIA, com a nota "evidência por ausência no formulário em `a08959c`". O teste do P4 do módulo Exclusão confere o comportamento da plataforma, e a confirmação do Serviço de Graduação fecha a regra.
- **Mesmo cuidado neste confronto.** FL-10 (sem janela no TT) também é evidência por ausência e está marcada assim na seção 2.

### `AUD-R04`: nome, Nº USP e e-mail do aluno fora da auditoria

- **O que o legado mostra.** `docs/sistemas/abertura-habilitacoes/AUDITORIA.md` @ `a08959c`, L28: o pedido é identificado pelo Registro ID, e nome, Nº USP e e-mail não são copiados, com duas exceções confirmadas pelo responsável. A primeira é o texto das observações antes e depois, em `ALTERACOES`. A segunda são os termos de busca, que podem ser um nome ou um Nº USP. L55–64 lista as quatro escolhas confirmadas em 22/10/2026: (1) os termos de busca são gravados; (2) o texto das observações vai para `ALTERACOES`; (3) abrir as listas gera um evento por carregamento; (4) o e-mail do aluno avisado não é gravado.
- **O que isso muda.** A regra vale para os campos estruturados de identificação em `aud_alteracoes`, e a escolha 4 do legado é equivalente. As escolhas 1 e 3 são navegação e busca, e a proposta as muda pela DP-10 (navegação curta e sem termos de busca). A escolha 2 é texto livre dentro da auditoria de alterações, e a proposta a trata pela DP-21 (valores pessoais na auditoria de alterações). Nos três casos, a proposta muda o comportamento do legado; não é equivalência integral.
- **Classificação proposta.** PARCIAL, com o escopo "campos de identificação do aluno em `aud_alteracoes`". As escolhas 1 e 3 ficam ligadas à DP-10 e a escolha 2 à DP-21, cada uma com o teste do P3 que confere a decisão tomada.
- **Ordem das decisões.** DP-10 e DP-21 são do P3 e dependem também da instituição. Até lá, a descrição correta é "diferença deliberada, pendente de decisão", e não "Confirmado".

## 6. O que a base recomendada precisa provar

Se a base for a do Claude, como recomenda o [PARECER.md](PARECER.md), as seis regras PREVISTO viram testes com o ID da regra no nome, no pacote indicado:

| Regra do legado | Regra da proposta | Pacote | Teste de aceite |
|---|---|---|---|
| FL-02 | TRT-R02 | P4 | reabrir limpa `encerrado_em` e grava o evento; o UPDATE direto continua fora da unidade de trabalho |
| FL-04 | TRT-R01 | P2 | sem confirmação, recusa tipada; com confirmação, aceito; a condição é conferida dentro do batch do envio, como a trava do legado (F L608–615) |
| FL-05 | TRT-R04 | P2 | 1999 e o ano seguinte ao atual recusados; a migração registra divergência para a linha fora da faixa |
| FL-06 | TRT-R08 | P2 | envio sem e-mail de contato recusado; linha migrada sem e-mail aceita só com `origem = 'MIGRACAO'` |
| FL-07 | TRT-R09 | P4 | recibo na mesma unidade de trabalho do envio; falha da tarefa não desfaz o pedido |
| FL-08 | TRT-R07 | P4 | segundo aviso só com confirmação; reserva interrompida exige confirmação, como G L775–806 |

O roteiro `f1_claude.mjs` desta rodada serve de ponto de partida: cada linha PREVISTO deve passar a FIEL contra o serviço do P2 e do P4 sem mudar a sondagem.
