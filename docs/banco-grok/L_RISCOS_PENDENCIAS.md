# L — Riscos, lacunas formais e decisões pendentes

> Fase 9. Nenhuma decisão abaixo foi tomada por este trabalho: cada uma tem **recomendação** e **quem decide**. "Bloqueia" indica a etapa do plano M que não pode começar sem a decisão.

## 1. Decisões pendentes do responsável

| ID | Decisão | Origem | Recomendação | Quem decide | Bloqueia |
|---|---|---|---|---|---|
| P-01 | Perfil desconhecido nas abas de permissão (hoje vira LEITOR em Painel/Estrutura) | ACE-06 (DEF) | **negar** (fail closed); migrar só perfis mapeados | responsável | M-3 (carga de acesso) |
| P-02 | Estados de Exclusão, Parcial, BUSP e Intercambistas (gerenciadores fora do Git) | SOL-22, LAC-01..04 | estados mínimos `PENDENTE`→`CONCLUIDO`/`INDEFERIDO` como dado, revistos com a equipe | responsável + equipe | M-4 desses tipos |
| P-03 | Provedor de banco | Fase 7 | **D1 no Workers Free** para homologação/piloto; Workers Paid (US$ 5) se pico > ~60% da cota, CPU OIDC > 10 ms ou 30 dias de Time Travel (I §5) | responsável + instituição | M-1 |
| P-04 | E-mail secundário como login (aceito no Trancamento, recusado na Colação) | PES-05 | só e-mail institucional e `sub` Google; secundário apenas para contato | responsável | M-3 |
| P-05 | Finalidade de gênero/tratamento de docentes | PES-07 | campo de tratamento opcional, nível 2, só para documentos | responsável + instituição | M-4 (Ofícios/Grade) |
| P-06 | Janela de retificação da Exclusão | PER-05 | `per_janela.finalidade = 'RETIFICACAO'` | Serviço de Graduação | M-4 (Exclusão) |
| P-07 | Pedido pendente do mesmo aluno: permitir, confirmar ou bloquear | SOL-04 | `CONFIRMAR` por padrão, configurável por tipo | responsável | M-4 |
| P-08 | Escopo departamental e ratificação da grade | ACE-13, GRD-07 | escopo por unidade na atribuição; ratificação gera versão imutável | responsável + departamentos | M-4 (Grade) |
| P-09 | Data de conclusão ao reabrir (Habilitações mantém; Trancamento Total limpa) | SOL-09 | `concluido_em` = último estado terminal; histórico guarda todas | responsável + Serviço de Graduação | M-4 |
| P-10 | Limite de disciplinas por pedido (1–6) | SOL-12 | dado por tipo (`sol_tipo.max_itens_disciplina`, conferido por gatilho), alterável sem migração | Serviço de Graduação | M-4 |
| P-11 | Justificativa do Trancamento Total (Res. CoG 3761/1990 citada) | SOL-18 | opcional até validação normativa; nível 3 | instituição | M-4 (TT) |
| P-12 | Prioridade de habilitação na grade (Psicólogo > Bach. > Lic.) | ACA-06 | parâmetro | Comissão/coordenação | M-4 (Grade) |
| P-13 | Conflito de grade: bloquear ou alertar | GRD-01 | pendência visível, não bloqueio silencioso | Comissão/coordenação | M-4 (Grade) |
| P-14 | Retenção da auditoria e dos pedidos | AUD-06, LAC-11 | nada é apagado até decisão; preparar **expurgo auditado** de valores (padrão do Claude) | instituição | M-6 |
| P-15 | Credencial do executor Apps Script | Fase 5 | OIDC de conta de serviço institucional; papel único `EXECUTOR_INTEGRACAO`; **nada criado** | responsável + TI | M-3 |
| P-16 | Âncora externa do selo de auditoria | Fase 7 | publicar diariamente `(seq, hash)` fora do banco | responsável | M-3 |
| P-17 | **Jurisdição/local dos dados no D1** (só `eu`, `fedramp` ou `us`, definida na criação; não há América do Sul — levantado pelo Claude, DP-17) | Fase 8 | validar com a instituição (LGPD e política USP) **antes** de criar o banco de produção | instituição | M-6 |
| P-18 | **Cópia de segurança fora da Cloudflare** (Claude DP-25) | Fase 8 | exportação diária paginada pelo Worker, entregue ao adaptador para o Drive institucional | responsável + instituição | M-6 |

## 2. Lacunas formais (não resolvíveis sem acesso autorizado)

| ID | Lacuna | Consequência | Como fechar |
|---|---|---|---|
| LAC-01..04 | Gerenciadores de Exclusão, Parcial, BUSP, Intercambistas fora do Git | estados e tratamento desconhecidos | entrevista com a equipe + código, se existir (P-02) |
| LAC-05 | Formulário de Colação legado privado | migração sem inventário próprio | inventário autorizado antes da onda 6 |
| LAC-06/07 | Habilitação v1.0 e Trancamento Total v1.0 fora do Git | linhas antigas de origem não auditável | importar com `origem` marcada |
| LAC-08 | Painel 1.3 com IDs literais fora do Git | — | não afeta o modelo |
| LAC-09 | Ofícios: só ideia | — | módulo futuro pelo roteiro J |
| LAC-10 | Análise de histórico da Licenciatura não implementada | regra ausente | marcar `CONFERIR` |
| LAC-11 | Retenção/base legal | P-14 | decisão institucional |
| LAC-12 | Valores reais das colunas de situação | mapeamento de estados incompleto | levantamento autorizado → `mig_mapa_valor` aprovado |
| LAC-13 | Volumes reais | cota e armazenamento só paramétricos | contagem autorizada por planilha e por janela |
| LAC-14 | **Não medido em ambiente real**: latência/fila do D1 remoto, CPU OIDC no Worker Free, custo da selagem | dimensionamento definitivo | homologação autorizada (M-2) |
| LAC-15 | **Evolução de esquema não provada** (reconstrução de tabela referenciada com gatilhos; Claude C9) | primeira migração destrutiva pode falhar | prova obrigatória em M-1 |

## 3. Principais riscos

| ID | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R-01 | Pico de janela ultrapassa 100 mil escritas/dia no Free (≈ 1.000 pedidos completos) e consultas falham até 00:00 UTC | média (volume desconhecido) | alto | medir LAC-13; alerta a 60%; Workers Paid antes da primeira janela de produção se o pico projetado > 60% |
| R-02 | Jurisdição incompatível com a política institucional (P-17) | média | alto (bloqueia produção) | decisão antes de criar o banco |
| R-03 | Worker real diverge da ordem de asserções/batches validada | média | alto | o Worker gera os mesmos batches; `G_verificacao` portado para teste do Worker contra Miniflare em CI |
| R-04 | Lógica dividida entre gatilhos (156) e código dificulta manutenção e reconstrução de tabelas | média | médio | prova C9-like em M-1; gatilhos gerados por script; comportamento das transições no código |
| R-05 | Agrupamento errado de pedidos sem ID (Exclusão antiga, Parcial) na migração | alta | médio | divergência bloqueante; revisão humana; espelho |
| R-06 | Efeito externo duplicado (e-mail/Drive) após lease expirado | baixa | médio | chave do job no efeito + busca antes de refazer; `ENVIO_INCERTO` nunca reenviado sozinho (ideia do Claude) |
| R-07 | Credencial do executor vazada | baixa | alto | OIDC sem segredo compartilhado; escopo `/int/*`; rotação |
| R-08 | Auditoria imutável conflita com futura obrigação de expurgo (P-14) | média | médio | expurgo de valores auditado, mantendo hash da linha |
| R-09 | Restauração por Time Travel apaga dados legítimos posteriores (restauração é destrutiva) | baixa | alto | procedimento com bookmark; cópia externa (P-18); âncoras para detectar |
| R-10 | Exposição prévia a prefixos do Claude via `main` reduz a independência da comparação | — | baixo | declarada em K |
| R-11 | Cotas/preços mudarem | média | médio | fontes datadas (13/11/2026); reconferir em M-1 |
