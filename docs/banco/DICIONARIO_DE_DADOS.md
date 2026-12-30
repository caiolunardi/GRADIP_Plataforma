# Dicionário de dados — proposta da rodada 1

> **Estado: PROPOSTO, não aplicado em nenhum banco.** Arquivo gerado por `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` a partir das anotações de `docs/banco/ddl/proposta/*.sql` e do esquema que o SQLite monta com elas. Não edite à mão: mude o DDL e gere de novo. `ddl.mjs dicionario --conferir` acusa dicionário desatualizado (GOVERNANCA.md, seção 5).

Convenções de nomes, tipos, datas e chaves: [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2. Classes de dados N0 a N4: [PRINCIPIOS.md](PRINCIPIOS.md), seção 4. Regras citadas (XXX-Rnn): [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md). Cardinalidade das chaves estrangeiras: lado da tabela descrita → tabela referenciada; "0..1" quando a coluna aceita NULL; "1:1" quando a coluna também é única.

## Resumo por arquivo

| Arquivo | Futura migration | Tabelas | Visões | Gatilhos |
|---|---|---|---|---|
| [01_sis.sql](ddl/proposta/01_sis.sql) | 0001_sis_registro.sql | 3 | 0 | 0 |
| [02_ins.sql](ddl/proposta/02_ins.sql) | 0002_ins_estrutura_institucional.sql | 7 | 0 | 0 |
| [03_pes.sql](ddl/proposta/03_pes.sql) | 0003_pes_cadastro_unico.sql | 6 | 0 | 0 |
| [04_ace.sql](ddl/proposta/04_ace.sql) | 0004_ace_identidade_e_permissoes.sql | 6 | 0 | 0 |
| [05_int.sql](ddl/proposta/05_int.sql) | 0005_int_fila_de_tarefas.sql | 8 | 0 | 0 |
| [06_aud.sql](ddl/proposta/06_aud.sql) | 0006_aud_auditoria.sql | 5 | 0 | 6 |
| [07_doc.sql](ddl/proposta/07_doc.sql) | 0007_doc_documentos.sql | 6 | 0 | 0 |
| [08_sol.sql](ddl/proposta/08_sol.sql) | 0008_sol_nucleo_solicitacoes.sql | 12 | 1 | 0 |
| [09_ec_catalogo_disciplinas.sql](ddl/proposta/09_ec_catalogo_disciplinas.sql) | 0053_ec_catalogo_disciplinas.sql | 4 | 0 | 0 |
| [09_ec_disciplinas_completas.sql](ddl/proposta/09_ec_disciplinas_completas.sql) | 0055_ec_disciplinas_completas.sql | 3 | 0 | 0 |
| [10_ec.sql](ddl/proposta/10_ec.sql) | — | 0 | 0 | 0 |
| [11_rc.sql](ddl/proposta/11_rc.sql) | 0058_rc_regras_curriculares.sql | 6 | 0 | 0 |
| [20_exc.sql](ddl/proposta/20_exc.sql) | 0056_exc_exclusao_disciplinas.sql | 3 | 0 | 0 |
| [21_trp.sql](ddl/proposta/21_trp.sql) | 0057_trp_trancamento_parcial.sql | 2 | 0 | 0 |
| [22_trt.sql](ddl/proposta/22_trt.sql) | 0047_trt_trancamento_total.sql | 1 | 0 | 0 |
| [23_hab.sql](ddl/proposta/23_hab.sql) | 0052_hab_abertura_habilitacoes.sql | 3 | 0 | 0 |
| [24_col.sql](ddl/proposta/24_col.sql) | — | 0 | 0 | 0 |
| [25_dip.sql](ddl/proposta/25_dip.sql) | — | 0 | 0 | 0 |
| [30_gh.sql](ddl/proposta/30_gh.sql) | 0030_gh_grade_horaria.sql | 6 | 0 | 0 |
| [40_mig.sql](ddl/proposta/40_mig.sql) | 0040_mig_migracao_legado.sql | 5 | 0 | 2 |
| [41_ace.sql](ddl/proposta/41_ace.sql) | 0041_ace_sessoes_e_entradas.sql | 1 | 0 | 0 |
| [42_int.sql](ddl/proposta/42_int.sql) | 0042_int_reserva_por_tentativa.sql | 0 | 0 | 0 |
| [43_aud.sql](ddl/proposta/43_aud.sql) | 0043_aud_expurgo_da_navegacao.sql | 0 | 0 | 0 |
| [44_doc.sql](ddl/proposta/44_doc.sql) | 0044_doc_bilhetes_de_envio.sql | 1 | 0 | 0 |
| [45_doc.sql](ddl/proposta/45_doc.sql) | 0045_doc_transferencia_do_bilhete.sql | 0 | 0 | 0 |
| [46_ace.sql](ddl/proposta/46_ace.sql) | 0046_ace_admissoes_gmail.sql | 1 | 0 | 0 |
| [48_pes_gerenciador.sql](ddl/proposta/48_pes_gerenciador.sql) | 0048_pes_gerenciador.sql | 2 | 0 | 0 |
| [49_ace_portal_real.sql](ddl/proposta/49_ace_portal_real.sql) | 0049_ace_portal_real.sql | 4 | 0 | 0 |
| [50_ins_formularios.sql](ddl/proposta/50_ins_formularios.sql) | 0050_ins_formularios.sql | 0 | 0 | 0 |
| [51_trt_indeferimento.sql](ddl/proposta/51_trt_indeferimento.sql) | 0051_trt_indeferimento.sql | 0 | 0 | 0 |
| [54_pes_exportacao.sql](ddl/proposta/54_pes_exportacao.sql) | 0054_pes_exportacao.sql | 0 | 0 | 0 |
| [59_doc.sql](ddl/proposta/59_doc.sql) | 0059_doc_anexos_na_pasta_do_aluno.sql | 1 | 0 | 0 |
| [60_doc.sql](ddl/proposta/60_doc.sql) | 0060_doc_anexos_dos_formularios.sql | 0 | 0 | 0 |
| [61_col.sql](ddl/proposta/61_col.sql) | 0061_col_pedidos_colacao.sql | 5 | 0 | 0 |
| [62_dip.sql](ddl/proposta/62_dip.sql) | 0062_dip_processos_diplomas.sql | 12 | 0 | 0 |
| [63_doc.sql](ddl/proposta/63_doc.sql) | 0063_doc_provisorios_e_leituras.sql | 2 | 0 | 0 |
| [64_ec.sql](ddl/proposta/64_ec.sql) | 0064_ec_estrutura_curricular.sql | 8 | 1 | 21 |
| [65_busp.sql](ddl/proposta/65_busp.sql) | 0065_busp_segunda_via.sql | 2 | 0 | 0 |
| [66_pes_telefones.sql](ddl/proposta/66_pes_telefones.sql) | 0066_pes_telefones.sql | 0 | 0 | 0 |
| [67_busp_cancelamento.sql](ddl/proposta/67_busp_cancelamento.sql) | 0067_busp_cancelamento.sql | 0 | 0 | 0 |
| [68_mix.sql](ddl/proposta/68_mix.sql) | 0068_mix_matricula_intercambistas.sql | 2 | 0 | 0 |
| [69_ins_unidades_setores.sql](ddl/proposta/69_ins_unidades_setores.sql) | 0069_ins_unidades_setores.sql | 0 | 0 | 1 |
| [70_gh.sql](ddl/proposta/70_gh.sql) | 0070_gh_grade_horaria.sql | 5 | 0 | 12 |
| [71_gh_historico.sql](ddl/proposta/71_gh_historico.sql) | 0071_gh_historico.sql | 0 | 0 | 0 |
| [72_aud_imutabilidade.sql](ddl/proposta/72_aud_imutabilidade.sql) | 0072_aud_imutabilidade.sql | 0 | 0 | 29 |
| [73_doc_aluno_abre_anexo.sql](ddl/proposta/73_doc_aluno_abre_anexo.sql) | 0073_doc_aluno_abre_anexo.sql | 0 | 0 | 0 |
| [74_busp_equipe_abre_anexo.sql](ddl/proposta/74_busp_equipe_abre_anexo.sql) | 0074_busp_equipe_abre_anexo.sql | 0 | 0 | 0 |
| [75_doc_conferencia_no_uso.sql](ddl/proposta/75_doc_conferencia_no_uso.sql) | 0075_doc_conferencia_no_uso.sql | 0 | 0 | 0 |
| [76_ins_setores_gerenciador.sql](ddl/proposta/76_ins_setores_gerenciador.sql) | 0076_ins_setores_gerenciador.sql | 0 | 0 | 1 |
| [77_ace_areas_permissao.sql](ddl/proposta/77_ace_areas_permissao.sql) | 0077_ace_areas_permissao.sql | 2 | 0 | 0 |
| [78_ace_menu_subsistemas.sql](ddl/proposta/78_ace_menu_subsistemas.sql) | 0078_ace_menu_subsistemas.sql | 0 | 0 | 0 |
| [79_gh_grade_publicada.sql](ddl/proposta/79_gh_grade_publicada.sql) | 0079_gh_grade_publicada.sql | 1 | 0 | 0 |
| [80_gh_edicao_no_semestre.sql](ddl/proposta/80_gh_edicao_no_semestre.sql) | 0080_gh_edicao_no_semestre.sql | 0 | 0 | 0 |
| [81_ate.sql](ddl/proposta/81_ate.sql) | 0081_ate_cargos_e_configuracao.sql | 14 | 1 | 5 |
| [82_ate_responsabilidade.sql](ddl/proposta/82_ate_responsabilidade.sql) | 0082_ate_responsabilidade.sql | 8 | 2 | 10 |
| [83_cha.sql](ddl/proposta/83_cha.sql) | 0083_cha_chamados.sql | 36 | 2 | 47 |

Total: 193 tabelas, 337 índices criados explicitamente, 7 visões e 134 gatilhos.

## Dependências entre módulos

Chaves estrangeiras de uma tabela de um módulo para uma tabela de outro módulo. A regra R1 de [ARQUITETURA.md](ARQUITETURA.md), seção 4, só admite dependência para a mesma camada ou para baixo (DOMINIO → TRANSVERSAL → NUCLEO), com a exceção de `sis_modulos`, que todo módulo pode citar. `ddl.mjs conferir` recusa dependência para cima e ciclo entre módulos. Diagramas: [diagramas/](diagramas/README.md).

| De | Para | Chaves estrangeiras |
|---|---|---|
| ace (NUCLEO) | ins (NUCLEO) | ace_admissoes (unidade_id) → ins_unidades; ace_atribuicoes (escopo_unidade_id) → ins_unidades; ace_atribuicoes (unidade_id) → ins_unidades; ace_identidades (unidade_id) → ins_unidades; ace_portal_acessos (unidade_id) → ins_unidades |
| ace (NUCLEO) | pes (NUCLEO) | ace_admissoes (revogada_por_pessoa_id) → pes_pessoas; ace_admissoes (admitida_por_pessoa_id) → pes_pessoas; ace_admissoes (pessoa_id) → pes_pessoas; ace_atribuicoes (revogada_por_pessoa_id) → pes_pessoas; ace_atribuicoes (concedida_por_pessoa_id) → pes_pessoas; ace_atribuicoes (pessoa_id) → pes_pessoas; ace_identidades (pessoa_id) → pes_pessoas; ace_mestres (pessoa_id) → pes_pessoas; ace_portal_acessos (atualizada_por_pessoa_id) → pes_pessoas; ace_portal_acessos (pessoa_id) → pes_pessoas |
| ace (NUCLEO) | sis (TRANSVERSAL) | ace_operacoes (modulo_codigo) → sis_modulos; ace_perfis (modulo_codigo) → sis_modulos |
| ate (DOMINIO) | ace (NUCLEO) | ate_observacoes (operacao_codigo) → ace_operacoes |
| ate (DOMINIO) | aud (TRANSVERSAL) | ate_movimentos (evento_seq) → aud_eventos |
| ate (DOMINIO) | ins (NUCLEO) | ate_afastamentos (unidade_id) → ins_unidades; ate_alcances_em_curso (unidade_id) → ins_unidades; ate_avisos_setor (unidade_id) → ins_unidades; ate_chefias (unidade_id) → ins_unidades; ate_destinos (unidade_id) → ins_unidades; ate_historico (unidade_id) → ins_unidades; ate_itens (unidade_id) → ins_unidades; ate_lotes (unidade_id) → ins_unidades; ate_movimentos (unidade_destino_id) → ins_unidades; ate_movimentos (unidade_origem_id) → ins_unidades; ate_parametros (unidade_id) → ins_unidades; ate_prazos (unidade_id) → ins_unidades; ate_resumos (unidade_id) → ins_unidades; ate_servico_setores (unidade_id) → ins_unidades |
| ate (DOMINIO) | int (TRANSVERSAL) | ate_avisos (mensagem_id) → int_mensagens |
| ate (DOMINIO) | pes (NUCLEO) | ate_afastamentos (registrado_por_pessoa_id) → pes_pessoas; ate_afastamentos (encerrado_por_pessoa_id) → pes_pessoas; ate_afastamentos (cobertura_pessoa_id) → pes_pessoas; ate_afastamentos (pessoa_id) → pes_pessoas; ate_alcances_em_curso (pessoa_id) → pes_pessoas; ate_autorizacoes (concedida_por_pessoa_id) → pes_pessoas; ate_autorizacoes (encerrada_por_pessoa_id) → pes_pessoas; ate_autorizacoes (pessoa_id) → pes_pessoas; ate_avisos (pessoa_id) → pes_pessoas; ate_avisos_setor (definido_por_pessoa_id) → pes_pessoas; ate_chefias (concedida_por_pessoa_id) → pes_pessoas; ate_chefias (encerrada_por_pessoa_id) → pes_pessoas; ate_chefias (pessoa_id) → pes_pessoas; ate_consultas (encerrada_por_pessoa_id) → pes_pessoas; ate_consultas (liberada_por_pessoa_id) → pes_pessoas; ate_consultas (pessoa_id) → pes_pessoas; ate_destinos (definido_por_pessoa_id) → pes_pessoas; ate_destinos (pessoa_id) → pes_pessoas; ate_historico (pessoa_id) → pes_pessoas; ate_historico (autor_pessoa_id) → pes_pessoas; ate_itens (responsavel_pessoa_id) → pes_pessoas; ate_lotes (autor_pessoa_id) → pes_pessoas; ate_movimentos (autor_pessoa_id) → pes_pessoas; ate_movimentos (para_pessoa_id) → pes_pessoas; ate_movimentos (de_pessoa_id) → pes_pessoas; ate_parametros (definido_por_pessoa_id) → pes_pessoas; ate_pareceristas (cadastrada_por_pessoa_id) → pes_pessoas; ate_pareceristas (encerrada_por_pessoa_id) → pes_pessoas; ate_pareceristas (pessoa_id) → pes_pessoas; ate_prazos (definido_por_pessoa_id) → pes_pessoas; ate_previsoes (autor_pessoa_id) → pes_pessoas; ate_servico_setores (definido_por_pessoa_id) → pes_pessoas; ate_viradas (autor_pessoa_id) → pes_pessoas |
| aud (TRANSVERSAL) | ace (NUCLEO) | aud_eventos (sessao_id) → ace_sessoes; aud_eventos (ator_identidade_id) → ace_identidades; aud_eventos (operacao_codigo) → ace_operacoes; aud_navegacao (sessao_id) → ace_sessoes |
| aud (TRANSVERSAL) | int (TRANSVERSAL) | aud_ancoras (tarefa_id) → int_tarefas |
| aud (TRANSVERSAL) | pes (NUCLEO) | aud_eventos (ator_pessoa_id) → pes_pessoas |
| aud (TRANSVERSAL) | sis (TRANSVERSAL) | aud_navegacao (modulo_codigo) → sis_modulos |
| busp (DOMINIO) | pes (NUCLEO) | busp_configuracao (atualizada_por_pessoa_id) → pes_pessoas; busp_pedidos (confirmado_por_pessoa_id) → pes_pessoas; busp_pedidos (cancelado_por_pessoa_id) → pes_pessoas; busp_pedidos (aviso_retirada_por_pessoa_id) → pes_pessoas; busp_pedidos (emitido_por_pessoa_id) → pes_pessoas |
| busp (DOMINIO) | sol (TRANSVERSAL) | busp_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes |
| cha (DOMINIO) | ace (NUCLEO) | cha_chamados (identidade_id) → ace_identidades |
| cha (DOMINIO) | ate (DOMINIO) | cha_assunto_formularios (servico_codigo) → ate_servicos; cha_assuntos (codigo) → ate_servicos |
| cha (DOMINIO) | aud (TRANSVERSAL) | cha_classificacoes (evento_seq) → aud_eventos; cha_eventos (evento_seq) → aud_eventos |
| cha (DOMINIO) | doc (TRANSVERSAL) | cha_internos_documentos (documento_id) → doc_documentos; cha_mensagem_documentos (documento_id) → doc_documentos; cha_pastas (pasta_id) → doc_pastas |
| cha (DOMINIO) | ins (NUCLEO) | cha_prontas (unidade_id) → ins_unidades |
| cha (DOMINIO) | int (TRANSVERSAL) | cha_notificacoes (mensagem_id) → int_mensagens |
| cha (DOMINIO) | pes (NUCLEO) | cha_assunto_pessoas (retirada_por_pessoa_id) → pes_pessoas; cha_assunto_pessoas (incluida_por_pessoa_id) → pes_pessoas; cha_assunto_pessoas (pessoa_id) → pes_pessoas; cha_chamados (registrado_por_pessoa_id) → pes_pessoas; cha_chamados (solicitante_pessoa_id) → pes_pessoas; cha_classificacoes (autor_pessoa_id) → pes_pessoas; cha_entradas (autor_pessoa_id) → pes_pessoas; cha_eventos (ator_pessoa_id) → pes_pessoas; cha_internos_documentos (anexado_por_pessoa_id) → pes_pessoas; cha_mensagens (autor_pessoa_id) → pes_pessoas; cha_notas_internas (autor_pessoa_id) → pes_pessoas |
| col (DOMINIO) | ace (NUCLEO) | col_versoes (identidade_id) → ace_identidades |
| col (DOMINIO) | doc (TRANSVERSAL) | col_documentos (documento_id) → doc_documentos; col_documentos (tipo_codigo) → doc_tipos; col_pedidos (pasta_id) → doc_pastas |
| col (DOMINIO) | ins (NUCLEO) | col_configuracao (periodo_letivo_id) → ins_periodos_letivos; col_pedidos (colacao_periodo_id) → ins_periodos_letivos; col_versao_habilitacoes (habilitacao_id) → ins_habilitacoes |
| col (DOMINIO) | sol (TRANSVERSAL) | col_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes |
| dip (DOMINIO) | aud (TRANSVERSAL) | dip_encaminhamentos (execucao_id) → aud_eventos |
| dip (DOMINIO) | col (DOMINIO) | dip_encaminhamentos (solicitacao_id, versao) → col_versoes; dip_processos (solicitacao_id) → col_pedidos |
| dip (DOMINIO) | doc (TRANSVERSAL) | dip_analises_historico (documento_id) → doc_documentos; dip_processo_documentos (documento_id) → doc_documentos |
| dip (DOMINIO) | ins (NUCLEO) | dip_analises_historico (habilitacao_id) → ins_habilitacoes; dip_cerimonias (periodo_id) → ins_periodos_letivos; dip_habilitacoes (habilitacao_id) → ins_habilitacoes; dip_processos (colacao_periodo_id) → ins_periodos_letivos |
| dip (DOMINIO) | int (TRANSVERSAL) | dip_comunicacoes (mensagem_id) → int_mensagens |
| dip (DOMINIO) | pes (NUCLEO) | dip_analises_historico (confirmado_por_pessoa_id) → pes_pessoas; dip_analises_historico (pessoa_id) → pes_pessoas; dip_notas (autor_pessoa_id) → pes_pessoas; dip_processo_documentos (vinculado_por_pessoa_id) → pes_pessoas; dip_processo_etapas (atualizada_por_pessoa_id) → pes_pessoas; dip_processos (criado_por_pessoa_id) → pes_pessoas; dip_processos (pessoa_id) → pes_pessoas; dip_signatarios (registrado_por_pessoa_id) → pes_pessoas; dip_signatarios (genero_gramatical) → pes_generos_gramaticais |
| dip (DOMINIO) | rc (DOMINIO) | dip_analises_historico (conjunto_id) → rc_conjuntos |
| doc (TRANSVERSAL) | ace (NUCLEO) | doc_leituras (sessao_id) → ace_sessoes; doc_leituras (identidade_id) → ace_identidades; doc_leituras (operacao_codigo) → ace_operacoes |
| doc (TRANSVERSAL) | pes (NUCLEO) | doc_documentos (conferido_por_pessoa_id) → pes_pessoas; doc_documentos (pessoa_id) → pes_pessoas; doc_pastas (pessoa_id) → pes_pessoas; doc_pastas_importadas (pessoa_id) → pes_pessoas |
| doc (TRANSVERSAL) | sis (TRANSVERSAL) | doc_finalidades_pasta (modulo_codigo) → sis_modulos |
| doc (TRANSVERSAL) | sol (TRANSVERSAL) | doc_pastas_solicitacoes (solicitacao_id) → sol_solicitacoes; doc_solicitacao_documentos (solicitacao_id) → sol_solicitacoes |
| ec (DOMINIO) | ace (NUCLEO) | ec_revisao_paginas (identidade_id) → ace_identidades |
| ec (DOMINIO) | ins (NUCLEO) | ec_ajustes_disciplina (departamento_id) → ins_unidades; ec_curriculos (habilitacao_id) → ins_habilitacoes; ec_curriculos (curso_id) → ins_cursos; ec_disciplinas (departamento_id) → ins_unidades; ec_disciplinas (unidade_id) → ins_unidades; ec_disciplinas (unidade_atendida_id) → ins_unidades; ec_estado (periodo_grade) → ins_periodos_letivos |
| ec (DOMINIO) | pes (NUCLEO) | ec_ajustes_disciplina (alterado_por_pessoa_id) → pes_pessoas; ec_ajustes_oferta (alterado_por_pessoa_id) → pes_pessoas; ec_disciplinas (atualizada_por_pessoa_id) → pes_pessoas; ec_disciplinas (criada_por_pessoa_id) → pes_pessoas; ec_historico (pessoa_id) → pes_pessoas; ec_importacoes (realizada_por_pessoa_id) → pes_pessoas |
| exc (DOMINIO) | ec (DOMINIO) | exc_itens (disciplina_id) → ec_disciplinas |
| exc (DOMINIO) | ins (NUCLEO) | exc_pedido_habilitacoes (habilitacao_id) → ins_habilitacoes |
| exc (DOMINIO) | pes (NUCLEO) | exc_itens (decidida_por_pessoa_id) → pes_pessoas |
| exc (DOMINIO) | sol (TRANSVERSAL) | exc_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes |
| gh (DOMINIO) | ace (NUCLEO) | gh_escopos_edicao (atribuicao_id) → ace_atribuicoes |
| gh (DOMINIO) | aud (TRANSVERSAL) | gh_envios (execucao_id) → aud_eventos |
| gh (DOMINIO) | ec (DOMINIO) | gh_linhas (disciplina_id) → ec_disciplinas; gh_turmas (disciplina_id) → ec_disciplinas |
| gh (DOMINIO) | ins (NUCLEO) | gh_avais (departamento_id) → ins_unidades; gh_ciclos (periodo_letivo_id) → ins_periodos_letivos; gh_entregas (departamento_id) → ins_unidades; gh_envios (periodo_letivo_id) → ins_periodos_letivos; gh_grades (periodo_letivo_id) → ins_periodos_letivos; gh_grupos (departamento_id) → ins_unidades; gh_ministrantes (departamento_id) → ins_unidades; gh_turmas (departamento_id) → ins_unidades |
| gh (DOMINIO) | pes (NUCLEO) | gh_avais (registrado_por_pessoa_id) → pes_pessoas; gh_ciclos (criado_por_pessoa_id) → pes_pessoas; gh_ciclos (liberado_por_pessoa_id) → pes_pessoas; gh_entregas (enviada_por_pessoa_id) → pes_pessoas; gh_envios (aplicado_por_pessoa_id) → pes_pessoas; gh_escopos_edicao (definido_por_pessoa_id) → pes_pessoas; gh_linha_docentes (pessoa_id) → pes_pessoas; gh_linhas (atualizada_por_pessoa_id) → pes_pessoas; gh_ministrantes (retirado_por_pessoa_id) → pes_pessoas; gh_ministrantes (declarado_por_pessoa_id) → pes_pessoas; gh_ministrantes (pessoa_id) → pes_pessoas; gh_publicacoes (retirada_por_pessoa_id) → pes_pessoas; gh_publicacoes (publicada_por_pessoa_id) → pes_pessoas; gh_turmas (fechada_por_pessoa_id) → pes_pessoas; gh_turmas (alterada_por_pessoa_id) → pes_pessoas; gh_turmas (turma_aberta_por_pessoa_id) → pes_pessoas; gh_turmas (vagas_registradas_por_pessoa_id) → pes_pessoas |
| hab (DOMINIO) | ins (NUCLEO) | hab_programas (habilitacao_id) → ins_habilitacoes |
| hab (DOMINIO) | sol (TRANSVERSAL) | hab_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes |
| ins (NUCLEO) | sis (TRANSVERSAL) | ins_servicos (modulo_codigo) → sis_modulos |
| int (TRANSVERSAL) | pes (NUCLEO) | int_divergencias (resolvida_por_pessoa_id) → pes_pessoas; int_mensagem_destinatarios (pessoa_id) → pes_pessoas |
| int (TRANSVERSAL) | sis (TRANSVERSAL) | int_divergencias (modulo_codigo) → sis_modulos; int_mensagens (modulo_codigo) → sis_modulos; int_tarefas (modulo_codigo) → sis_modulos |
| mig (TRANSVERSAL) | pes (NUCLEO) | mig_divergencias (resolvida_por_pessoa_id) → pes_pessoas; mig_equivalencias (definida_por_pessoa_id) → pes_pessoas; mig_lotes (executado_por_pessoa_id) → pes_pessoas |
| mig (TRANSVERSAL) | sis (TRANSVERSAL) | mig_fontes (modulo_destino_codigo) → sis_modulos |
| mix (DOMINIO) | ins (NUCLEO) | mix_pedidos (servico_codigo) → ins_servicos |
| mix (DOMINIO) | pes (NUCLEO) | mix_itens (decidida_por_pessoa_id) → pes_pessoas |
| mix (DOMINIO) | sol (TRANSVERSAL) | mix_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes |
| pes (NUCLEO) | ins (NUCLEO) | pes_vinculos (unidade_id) → ins_unidades; pes_vinculos_aluno (curso_id) → ins_cursos |
| rc (DOMINIO) | aud (TRANSVERSAL) | rc_revisoes (execucao_id) → aud_eventos |
| rc (DOMINIO) | ec (DOMINIO) | rc_conjuntos (curriculo_codigo) → ec_curriculos; rc_disciplinas_regra (disciplina_id) → ec_disciplinas |
| rc (DOMINIO) | ins (NUCLEO) | rc_conjuntos (habilitacao_id) → ins_habilitacoes |
| rc (DOMINIO) | pes (NUCLEO) | rc_conjuntos (ultima_revisao_por_pessoa_id) → pes_pessoas; rc_conjuntos (criado_por_pessoa_id) → pes_pessoas; rc_revisoes (registrada_por_pessoa_id) → pes_pessoas |
| sol (TRANSVERSAL) | ace (NUCLEO) | sol_solicitacoes (identidade_id) → ace_identidades |
| sol (TRANSVERSAL) | aud (TRANSVERSAL) | sol_eventos (execucao_id) → aud_eventos |
| sol (TRANSVERSAL) | ins (NUCLEO) | sol_solicitacoes (janela_id) → ins_janelas; sol_solicitacoes (periodo_letivo_id) → ins_periodos_letivos |
| sol (TRANSVERSAL) | int (TRANSVERSAL) | sol_notificacoes (mensagem_id) → int_mensagens |
| sol (TRANSVERSAL) | pes (NUCLEO) | sol_decisoes_identificacao (decidida_por_pessoa_id) → pes_pessoas; sol_decisoes_identificacao (pessoa_id) → pes_pessoas; sol_eventos (ator_pessoa_id) → pes_pessoas; sol_notas (autor_pessoa_id) → pes_pessoas; sol_solicitacoes (pessoa_provavel_id) → pes_pessoas; sol_solicitacoes (solicitante_pessoa_id) → pes_pessoas |
| sol (TRANSVERSAL) | sis (TRANSVERSAL) | sol_tipos (modulo_codigo) → sis_modulos |
| trp (DOMINIO) | ec (DOMINIO) | trp_itens (disciplina_id) → ec_disciplinas |
| trp (DOMINIO) | pes (NUCLEO) | trp_itens (decidida_por_pessoa_id) → pes_pessoas |
| trp (DOMINIO) | sol (TRANSVERSAL) | trp_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes |
| trt (DOMINIO) | sol (TRANSVERSAL) | trt_pedidos (solicitacao_id, tipo_codigo) → sol_solicitacoes |

## 01_sis.sql

Futura migration: `0001_sis_registro.sql`. Linhas de referência semeadas: sis_modulos (18).

### sis_modulos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Sistema |
| Módulo | sis |
| Finalidade | Registro dos módulos da plataforma: prefixo de tabelas, camada, estado e documentação. Torna o banco autodescritivo e permite conferir que toda tabela pertence a um módulo registrado. |
| Classe | N0 |
| Retenção | Permanente (metadado técnico, sem dado pessoal). |
| Origem | Novo. Equivale ao catálogo de sistemas (docs/SISTEMAS.md e chave SISTEMAS do ID_INDEX do legado), sem copiar IDs. |
| Consumidores | Todos os módulos (consulta), conferência de divergência entre esquema e documentação. |
| Atualização | Só por migration. Estado e versão do contrato mudam junto com a documentação do módulo. |
| Exclusão | Nunca. Módulo encerrado passa a DESCONTINUADO. |
| Migration | 0001_sis_registro.sql (proposta) |
| Referenciada por | ace_operacoes (modulo_codigo), ace_perfis (modulo_codigo), aud_navegacao (modulo_codigo), doc_finalidades_pasta (modulo_codigo), ins_servicos (modulo_codigo), int_divergencias (modulo_codigo), int_mensagens (modulo_codigo), int_tarefas (modulo_codigo), mig_fontes (modulo_destino_codigo), sis_migracoes_registro (modulo_codigo), sol_tipos (modulo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Prefixo do módulo, em minúsculas (ex.: pes, sol, exc). Toda tabela do módulo começa por "<codigo>_". |
| `nome` | TEXT | não |  |  | N0 | Nome do módulo por extenso. |
| `dominio` | TEXT | não |  |  | N0 | Domínio de negócio a que o módulo pertence (ARQUITETURA.md, seção 3). |
| `camada` | TEXT | não |  |  | N0 | NUCLEO: identidade e dados institucionais; TRANSVERSAL: infraestrutura comum; DOMINIO: processo de negócio. |
| `descricao` | TEXT | não |  |  | N0 | O que o módulo faz e o que não faz. |
| `estado` | TEXT | não |  |  | N0 | Ciclo de vida do módulo na plataforma. |
| `versao_contrato` | TEXT | não |  |  | N0 | Versão semântica do contrato de dados do módulo (contratos/README.md). |
| `documentacao` | TEXT | não |  |  | N0 | Caminho da documentação do módulo no repositório. |
| `registrado_em` | TEXT | não |  |  | N0 | Instante do registro (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 4 AND codigo NOT GLOB '*[^a-z]*'`
- `nome`: `length(nome) BETWEEN 3 AND 120`
- `dominio`: `length(dominio) BETWEEN 3 AND 120`
- `camada`: `camada IN ('NUCLEO', 'TRANSVERSAL', 'DOMINIO')`
- `descricao`: `length(descricao) BETWEEN 10 AND 1000`
- `estado`: `estado IN ('PLANEJADO', 'EM_DESENVOLVIMENTO', 'EM_HOMOLOGACAO', 'EM_PRODUCAO', 'DESCONTINUADO')`
- `versao_contrato`: `versao_contrato GLOB '[0-9]*.[0-9]*.[0-9]*'`
- `documentacao`: `documentacao GLOB 'docs/*'`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`

### sis_execucoes_em_curso

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Sistema |
| Módulo | sis |
| Finalidade | Marca da unidade de trabalho em curso. A primeira instrução do batch insere a marca com o instante da decisão, lido do relógio do banco; a segunda (a guarda) a admite só se a autorização, a pré-condição de negócio e a execução nova valem nesse instante, no estado da transação; as escritas só agem com a marca admitida; a última instrução a apaga. Fora de um batch a tabela fica vazia. Sem ela, repetir uma execução já concluída (mesmo execucao_id) reaplicaria as instruções guardadas, e a classificação de uma recusa não teria o instante da decisão (INTEGRIDADE_E_CONCORRENCIA.md, seção 3). |
| Classe | N1 |
| Retenção | Nenhuma: a linha só existe dentro do batch. |
| Origem | Novo. No legado, a trava do LockService e a releitura antes de gravar fazem esse papel. |
| Consumidores | Todas as operações de alteração do Worker. |
| Atualização | Inclusão na primeira instrução do batch; admissão pela guarda, na segunda. |
| Exclusão | Pela última instrução do mesmo batch, admitida ou não; se uma instrução falha, o rollback a desfaz. Marca que sobrar indica batch interrompido sem desfazer e é alerta do portão G-D1-01. |
| Migration | 0001_sis_registro.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `execucao_id` | TEXT | não |  | PK; única | N1 | UUID da execução, o mesmo gravado em aud_eventos. |
| `operacao_codigo` | TEXT | não |  |  | N0 | Operação em curso (diagnóstico de marca que sobrar). |
| `iniciada_em` | TEXT | não |  |  | N1 | Instante da decisão (UTC, milissegundos), lido do relógio do banco pela primeira instrução do batch; a guarda, a classificação e as datas que o batch grava usam este valor. |
| `admitida` | INTEGER | não | 0 |  | N0 | 1 quando a guarda admitiu a escrita no instante da decisão; as instruções de escrita só agem com 1. |
| `impressao` | TEXT | sim |  |  | N1 | Impressão digital do conteúdo pedido (HMAC-SHA-256 do conteúdo canônico, I-1), calculada pelo Worker; o evento de auditoria a guarda, e uma repetição com a mesma chave só devolve o resultado registrado se a impressão for a mesma (INTEGRIDADE_E_CONCORRENCIA.md, seção 3). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- `operacao_codigo`: `length(operacao_codigo) BETWEEN 5 AND 80`
- `iniciada_em`: `iniciada_em GLOB '????-??-??T??:??:??.???Z'`
- `admitida`: `admitida IN (0, 1)`
- `impressao`: `impressao IS NULL OR (length(impressao) = 64 AND impressao NOT GLOB '*[^0-9a-f]*')`

### sis_migracoes_registro

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Sistema |
| Módulo | sis |
| Finalidade | Metadados de governança de cada migration aplicada: módulo, natureza da mudança, reversibilidade e ADR. Complementa a tabela d1_migrations do Wrangler, que guarda só nome e data. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (MIGRACOES.md, seção 3). |
| Consumidores | Revisão de mudanças, auditoria do esquema, conferência de divergência. |
| Atualização | Só inserção, pela última instrução de cada migration, com o checksum do próprio arquivo (I-3). |
| Exclusão | Nunca. |
| Migration | 0001_sis_registro.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `nome` | TEXT | não |  | PK; única | N0 | Nome do arquivo da migration, igual ao registrado em d1_migrations. |
| `modulo_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo dono das tabelas alteradas. |
| `natureza` | TEXT | não |  |  | N0 | Classe da mudança (MIGRACOES.md, seção 4). CONTRACAO e RECONSTRUCAO seguem o procedimento de mudança destrutiva. |
| `reversivel` | INTEGER | não |  |  | N0 | 1 quando existe migration compensatória testada; 0 exige restauração por Time Travel ou cópia. |
| `descricao` | TEXT | não |  |  | N0 | O que muda e por quê. |
| `adr` | TEXT | sim |  |  | N0 | ADR que justifica a mudança, quando houver. |
| `regras` | TEXT | sim |  |  | N0 | IDs das regras atendidas, separados por vírgula (REGRAS_DE_NEGOCIO.md). |
| `aplicada_em` | TEXT | não |  |  | N0 | Instante da aplicação (UTC), informado pela própria migration. |
| `checksum_sha256` | TEXT | não |  |  | N0 | SHA-256 do arquivo da migration (I-3), com fins de linha normalizados para LF e este valor trocado por 64 zeros (MIGRACOES.md, seção 3.1). A ferramenta recalcula e compara: arquivo alterado depois de aplicado é detectado. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `nome`: `nome GLOB '[0-9][0-9][0-9][0-9]_*.sql'`
- `natureza`: `natureza IN ('CRIACAO', 'EXPANSAO', 'CONTRACAO', 'RECONSTRUCAO', 'DADOS_REFERENCIA', 'TRANSFORMACAO_DADOS')`
- `reversivel`: `reversivel IN (0, 1)`
- `descricao`: `length(descricao) BETWEEN 10 AND 2000`
- `adr`: `adr IS NULL OR adr GLOB 'ADR-B[0-9][0-9][0-9]*'`
- `regras`: `regras IS NULL OR length(regras) <= 500`
- `aplicada_em`: `aplicada_em GLOB '????-??-??T??:??:??.???Z'`
- `checksum_sha256`: `length(checksum_sha256) = 64 AND checksum_sha256 NOT GLOB '*[^0-9a-f]*'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sis_migracoes_registro_modulo` | não | modulo_codigo | — | Histórico de mudanças por módulo. |

## 02_ins.sql

Futura migration: `0002_ins_estrutura_institucional.sql`. Linhas de referência semeadas: nenhuma.

### ins_tipos_unidade

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Tipos de unidade organizacional (por exemplo departamento, serviço, órgão colegiado, órgão externo). Domínio aberto: novo tipo entra por linha, sem mudar o esquema. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo. O legado não tem cadastro de unidades; as siglas aparecem soltas (abas PSA/PSC/PSE/PST da planilha das secretarias, coluna departamento de DISCIPLINAS, Setor de SERVIDORES, órgãos dos ofícios). |
| Consumidores | ins_unidades. |
| Atualização | Inclusão e desativação pela operação INS.TIPO_UNIDADE.SALVAR. |
| Exclusão | Nunca; tipo em desuso fica com ativo = 0. |
| Migration | 0002_ins_estrutura_institucional.sql (proposta) |
| Referenciada por | ins_unidades (tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código estável do tipo, em maiúsculas. |
| `nome` | TEXT | não |  |  | N0 | Nome do tipo. |
| `descricao` | TEXT | sim |  |  | N0 | Quando usar o tipo. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceita novas unidades deste tipo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome`: `length(nome) BETWEEN 2 AND 120`
- `descricao`: `descricao IS NULL OR length(descricao) <= 500`
- `ativo`: `ativo IN (0, 1)`

### ins_unidades

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Unidades organizacionais: departamentos e serviços do IPUSP, outras unidades da USP e órgãos externos que aparecem como destino ou origem. Substitui siglas digitadas em vários lugares por uma referência. |
| Classe | N0 |
| Retenção | Permanente; unidade extinta recebe encerrada_em. |
| Origem | Novo. Siglas do legado: PSA, PSC, PSE, PST (abas da planilha das secretarias), unidade_sigla e departamento de DISCIPLINAS, Setor de SERVIDORES. Nome por extenso nem sempre existe no legado (nome NULL até ser completado). |
| Consumidores | pes_vinculos, ace_identidades (contas de setor), ace_atribuicoes, ec_disciplinas, gh_grupos, módulos futuros (ofícios). |
| Atualização | Operação INS.UNIDADE.SALVAR, auditada. Mudança de sigla é alteração da mesma linha (o id não muda). |
| Exclusão | Nunca; encerramento por encerrada_em. |
| Migration | 0002_ins_estrutura_institucional.sql (proposta) |
| Referenciada por | ace_admissoes (unidade_id), ace_atribuicoes (escopo_unidade_id), ace_atribuicoes (unidade_id), ace_identidades (unidade_id), ace_portal_acessos (unidade_id), ate_afastamentos (unidade_id), ate_alcances_em_curso (unidade_id), ate_avisos_setor (unidade_id), ate_chefias (unidade_id), ate_destinos (unidade_id), ate_historico (unidade_id), ate_itens (unidade_id), ate_lotes (unidade_id), ate_movimentos (unidade_destino_id), ate_movimentos (unidade_origem_id), ate_parametros (unidade_id), ate_prazos (unidade_id), ate_resumos (unidade_id), ate_servico_setores (unidade_id), cha_prontas (unidade_id), ec_ajustes_disciplina (departamento_id), ec_disciplinas (departamento_id), ec_disciplinas (unidade_id), ec_disciplinas (unidade_atendida_id), gh_avais (departamento_id), gh_entregas (departamento_id), gh_grupos (departamento_id), gh_ministrantes (departamento_id), gh_turmas (departamento_id), ins_contatos_setor (unidade_id), ins_cursos (unidade_id), ins_unidades (unidade_superior_id), pes_vinculos (unidade_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `sigla` | TEXT | não |  |  | N0 | Sigla usada nos sistemas (ex.: PSA). |
| `nome` | TEXT | sim |  |  | N0 | Nome por extenso; NULL enquanto não confirmado. |
| `ambito` | TEXT | não |  |  | N0 | IPUSP: unidade do Instituto; USP: outra unidade da USP; EXTERNO: órgão fora da USP. |
| `tipo_codigo` | TEXT | não |  | FK → ins_tipos_unidade.codigo | N0 | Tipo da unidade. |
| `unidade_superior_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Unidade a que esta pertence (ex.: departamento → Instituto). |
| `encerrada_em` | TEXT | sim |  |  | N0 | Data de extinção ou de fim do uso. |
| `criada_em` | TEXT | não |  |  | N0 | Instante do cadastro (UTC). |
| `atualizada_em` | TEXT | não |  |  | N0 | Instante da última alteração (UTC). |
| `versao` | INTEGER | não | 1 |  | N0 | Controle de concorrência otimista. |
| `localizacao` | TEXT | sim |  |  | N0 acrescida em 0076_ins_setores_gerenciador.sql | Onde o setor fica (bloco, sala, andar). Opcional. |
| `telefone` | TEXT | sim |  |  | N0 acrescida em 0076_ins_setores_gerenciador.sql | Telefone do setor (ramal ou número externo). Opcional. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `sigla`: `length(sigla) BETWEEN 1 AND 40 AND sigla = trim(sigla)`
- `nome`: `nome IS NULL OR length(nome) BETWEEN 2 AND 200`
- `ambito`: `ambito IN ('IPUSP', 'USP', 'EXTERNO')`
- `unidade_superior_id`: `unidade_superior_id IS NULL OR unidade_superior_id <> id`
- `encerrada_em`: `encerrada_em IS NULL OR encerrada_em GLOB '????-??-??'`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `localizacao`: `localizacao IS NULL OR length(localizacao) BETWEEN 2 AND 200`
- `telefone`: `telefone IS NULL OR length(telefone) BETWEEN 8 AND 40`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (unidade_superior_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (tipo_codigo) | ins_tipos_unidade (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ins_unidades_sigla` | sim | ambito, sigla | — | Uma sigla por âmbito; impede duas grafias da mesma unidade. |
| `ins_unidades_superior` | não | unidade_superior_id | — | Chave estrangeira; hierarquia. |
| `ins_unidades_tipo` | não | tipo_codigo | — | Chave estrangeira. |

### ins_cursos

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Cursos de graduação atendidos pelo Serviço de Graduação. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | REGRAS_CURRICULARES (curso_codigo), Estrutura Curricular (aba Currículos, coluna Curso; código do currículo começa pelos 5 dígitos do curso). |
| Consumidores | ins_habilitacoes, pes_vinculos_aluno, ec_curriculos, rc_conjuntos. |
| Atualização | Operação INS.CURSO.SALVAR, auditada. |
| Exclusão | Nunca. |
| Migration | 0002_ins_estrutura_institucional.sql (proposta) |
| Referenciada por | ec_curriculos (curso_id), ins_habilitacoes (curso_id), pes_vinculos_aluno (curso_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `codigo_jupiter` | TEXT | sim |  | única | N0 | Código do curso no Júpiter (5 dígitos no código de currículo da Estrutura). |
| `nome` | TEXT | não |  |  | N0 | Nome do curso. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Unidade responsável pelo curso. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = curso sem novos ingressos nem pedidos. |
| `criado_em` | TEXT | não |  |  | N0 | Instante do cadastro (UTC). |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `codigo_jupiter`: `codigo_jupiter IS NULL OR (length(codigo_jupiter) BETWEEN 1 AND 10 AND codigo_jupiter NOT GLOB '*[^0-9]*')`
- `nome`: `length(nome) BETWEEN 2 AND 200`
- `ativo`: `ativo IN (0, 1)`
- `criado_em`: `criado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ins_cursos_unidade` | não | unidade_id | — | Chave estrangeira. |

### ins_habilitacoes

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Habilitações de cada curso (Formação de Psicólogo(a), Bacharelado, Licenciatura). Referência única para pedidos, diplomas, regras curriculares e grade. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | HistoricoConfig.gs do Gerenciador de Diplomas (códigos "0", "100", "200"), Estrutura Curricular (código de habilitação de 4 dígitos dentro do currículo, ex.: 0100), aba Diplomas (grupos de colunas por habilitação), formulário de abertura de habilitação (Bacharelado em Psicologia, Licenciatura em Psicologia). Divergência de formato do código registrada em RISCOS_E_LACUNAS.md (L-07). |
| Consumidores | pes (curso do aluno, indiretamente), exc, hab, col, dip, ec, rc, gh. |
| Atualização | Operação INS.HABILITACAO.SALVAR, auditada. |
| Exclusão | Nunca. |
| Migration | 0002_ins_estrutura_institucional.sql (proposta) |
| Referenciada por | col_versao_habilitacoes (habilitacao_id), dip_analises_historico (habilitacao_id), dip_habilitacoes (habilitacao_id), ec_curriculos (habilitacao_id), exc_pedido_habilitacoes (habilitacao_id), hab_programas (habilitacao_id), rc_conjuntos (habilitacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `curso_id` | TEXT | não |  | FK → ins_cursos.id | N0 | Curso a que a habilitação pertence. |
| `codigo_jupiter` | TEXT | sim |  |  | N0 | Código da habilitação no Júpiter, sempre com 4 dígitos e os zeros à esquerda (DP-07, decidida pela D-041). As formas do legado (0, 100, 200) entram como equivalência na migração de dados, nunca nesta coluna. |
| `nome` | TEXT | não |  |  | N0 | Nome oficial (ex.: Bacharelado em Psicologia). |
| `nome_curto` | TEXT | não |  |  | N0 | Rótulo curto usado nas telas e documentos (ex.: Bacharelado). |
| `ordem_principal` | INTEGER | sim |  |  | N0 | Precedência para "tipo e semestre ideal principais" da disciplina: 1 = Psicólogo(a), 2 = Bacharelado, 3 = Licenciatura (regra EC-R06). |
| `ativa` | INTEGER | não | 1 |  | N0 | 0 = não aceita novos pedidos. |
| `criada_em` | TEXT | não |  |  | N0 | Instante do cadastro (UTC). |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `codigo_jupiter`: `codigo_jupiter IS NULL OR (length(codigo_jupiter) = 4 AND codigo_jupiter NOT GLOB '*[^0-9]*')`
- `nome`: `length(nome) BETWEEN 2 AND 200`
- `nome_curto`: `length(nome_curto) BETWEEN 2 AND 60`
- `ordem_principal`: `ordem_principal IS NULL OR (typeof(ordem_principal) = 'integer' AND ordem_principal >= 1)`
- `ativa`: `ativa IN (0, 1)`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (curso_id) | ins_cursos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ins_habilitacoes_codigo` | sim | curso_id, codigo_jupiter | codigo_jupiter IS NOT NULL | Um código por curso. Índice parcial: suporte no D1 a confirmar no pacote P1 (alternativa em MODELO_LOGICO.md, seção 2.6). |
| `ins_habilitacoes_ordem` | sim | curso_id, ordem_principal | ordem_principal IS NOT NULL | A precedência não pode empatar. |

Regras citadas: EC-R06. Decisões pendentes e lacunas citadas: DP-07, L-07.

### ins_periodos_letivos

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Semestres letivos, usados como referência por janelas de serviço, colações, grades e pedidos. O identificador é o próprio semestre no formato AAAAS, que o legado já usa (Colação (AAAAS), PCG-AAAAS-NNNNN). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | PERIODOS (colunas M e N–Q), aba Diplomas (Colação AAAAS), nome do arquivo da planilha das secretarias, índice de grades anteriores (Semestre AAAA/S). |
| Consumidores | ins_janelas, sol_solicitacoes, col_pedidos, dip_processos, gh_grades. |
| Atualização | Inclusão pela operação INS.PERIODO.SALVAR; as datas de retificação podem ser corrigidas. |
| Exclusão | Nunca. |
| Migration | 0002_ins_estrutura_institucional.sql (proposta) |
| Referenciada por | col_configuracao (periodo_letivo_id), col_pedidos (colacao_periodo_id), dip_cerimonias (periodo_id), dip_processos (colacao_periodo_id), ec_estado (periodo_grade), gh_ciclos (periodo_letivo_id), gh_envios (periodo_letivo_id), gh_grades (periodo_letivo_id), ins_janelas (periodo_letivo_id), sol_solicitacoes (periodo_letivo_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Semestre no formato AAAAS (ex.: 20262 = 2º semestre de 2026). |
| `ano` | INTEGER | não |  |  | N0 | Ano do semestre. |
| `semestre` | INTEGER | não |  |  | N0 | 1 ou 2. |
| `retificacao_inicio` | TEXT | sim |  |  | N0 | Início do período de retificação de matrícula (PERIODOS, colunas N/P da linha da Exclusão). |
| `retificacao_fim` | TEXT | sim |  |  | N0 | Fim do período de retificação (PERIODOS, colunas O/Q). |
| `criado_em` | TEXT | não |  |  | N0 | Instante do cadastro (UTC). |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 5 AND id NOT GLOB '*[^0-9]*' AND substr(id, 5, 1) IN ('1', '2')`
- `ano`: `typeof(ano) = 'integer' AND ano BETWEEN 1900 AND 2200`
- `semestre`: `semestre IN (1, 2)`
- `retificacao_inicio`: `retificacao_inicio IS NULL OR retificacao_inicio GLOB '????-??-??'`
- `retificacao_fim`: `retificacao_fim IS NULL OR retificacao_fim GLOB '????-??-??'`
- `criado_em`: `criado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (id = CAST(ano AS TEXT) \|\| CAST(semestre AS TEXT))`
- tabela: `CHECK (retificacao_inicio IS NULL OR retificacao_fim IS NULL OR retificacao_inicio <= retificacao_fim)`

### ins_servicos

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Serviços oferecidos a alunos com período de abertura (cada linha da planilha PERIODOS): regime sazonal ou contínuo, módulo que atende e, enquanto o serviço não estiver na plataforma, o endereço externo. |
| Classe | N0 |
| Retenção | Permanente; serviço encerrado fica com ativo = 0. |
| Origem | PERIODOS, colunas A (Indicador), B (Link) e C (Tipo). O indicador textual do legado vira nome_legado, usado só para a migração. |
| Consumidores | ins_janelas, envio de pedidos (o tipo acha o serviço pelo seu módulo, INS-R06), painel do aluno (cards), painel da equipe. |
| Atualização | Operação INS.SERVICO.SALVAR, auditada. Dado de cada ambiente: nenhuma migration do esquema grava serviço (ADR-B009); na produção, a migração do legado os cria a partir da PERIODOS. A virada de um serviço para a plataforma é trocar o endereço externo pelo módulo. |
| Exclusão | Nunca. |
| Migration | 0002_ins_estrutura_institucional.sql (proposta) |
| Referenciada por | ins_janelas (servico_codigo), mix_pedidos (servico_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código estável do serviço. |
| `nome` | TEXT | não |  |  | N0 | Nome mostrado ao aluno. |
| `nome_legado` | TEXT | sim |  | única | N0 | Texto da coluna Indicador de PERIODOS (chave de correspondência na migração). |
| `regime` | TEXT | não |  |  | N0 | SAZONAL: só dentro de uma janela; CONTINUO: aberto enquanto ativo. |
| `modulo_codigo` | TEXT | sim |  | FK → sis_modulos.codigo | N0 | Módulo da plataforma que atende o serviço (no máximo um serviço por módulo); NULL enquanto atendido fora dela. |
| `endereco_externo` | TEXT | sim |  |  | N0 | Endereço do formulário ainda fora da plataforma (dado operacional; nunca no Git). |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = card oculto e pedidos recusados. |
| `criado_em` | TEXT | não |  |  | N0 | Instante do cadastro (UTC). |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome`: `length(nome) BETWEEN 3 AND 200`
- `nome_legado`: `nome_legado IS NULL OR length(nome_legado) BETWEEN 3 AND 200`
- `regime`: `regime IN ('SAZONAL', 'CONTINUO')`
- `endereco_externo`: `endereco_externo IS NULL OR (endereco_externo GLOB 'https://*' AND length(endereco_externo) <= 500)`
- `ativo`: `ativo IN (0, 1)`
- `criado_em`: `criado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (modulo_codigo IS NULL OR endereco_externo IS NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo) | sis_modulos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ins_servicos_modulo` | sim | modulo_codigo | modulo_codigo IS NOT NULL | Um serviço por módulo: é por ele que o envio de um pedido acha a janela do tipo (INS-R06). |

Regras citadas: INS-R06. Decisões pendentes e lacunas citadas: —.

### ins_janelas

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Janelas de abertura de um serviço sazonal em um semestre. Uma linha por serviço e semestre, preservando o histórico que a planilha PERIODOS perde ao ser regravada. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | PERIODOS, colunas D–K (data e hora de abertura e fechamento por semestre) e M (semestre da colação). Comparação inclusiva nas duas pontas no legado (agora >= abertura e agora <= fechamento), regra INS-R02. |
| Consumidores | sol_solicitacoes (prazo conferido no recebimento), painel do aluno, painel da equipe. |
| Atualização | Operação INS.JANELA.SALVAR (perfil ADMINISTRADOR de ins), auditada com antes e depois. |
| Exclusão | Permitida só antes de qualquer pedido referenciar a janela (a chave estrangeira impede depois). |
| Migration | 0002_ins_estrutura_institucional.sql (proposta) |
| Referenciada por | sol_solicitacoes (janela_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `servico_codigo` | TEXT | não |  | FK → ins_servicos.codigo | N0 | Serviço aberto. |
| `periodo_letivo_id` | TEXT | não |  | FK → ins_periodos_letivos.id | N0 | Semestre de referência (na colação, o semestre da colação, que pode diferir do semestre em que a janela abre). |
| `abre_em` | TEXT | não |  |  | N0 | Abertura (UTC); vale a partir deste instante, inclusive. |
| `fecha_em` | TEXT | não |  |  | N0 | Fechamento (UTC); vale até este instante, inclusive. |
| `criada_em` | TEXT | não |  |  | N0 | Instante do cadastro (UTC). |
| `atualizada_em` | TEXT | não |  |  | N0 | Instante da última alteração (UTC). |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `abre_em`: `abre_em GLOB '????-??-??T??:??:??.???Z'`
- `fecha_em`: `fecha_em GLOB '????-??-??T??:??:??.???Z'`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (abre_em < fecha_em)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (periodo_letivo_id) | ins_periodos_letivos (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ins_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ins_janelas_servico_periodo` | sim | servico_codigo, periodo_letivo_id | — | Uma janela por serviço e semestre (invariante INS-R03). |
| `ins_janelas_periodo` | não | periodo_letivo_id | — | Chave estrangeira. |

Regras citadas: INS-R02. Decisões pendentes e lacunas citadas: —.

## 03_pes.sql

Futura migration: `0003_pes_cadastro_unico.sql`. Linhas de referência semeadas: pes_generos_gramaticais (2), pes_tipos_vinculo (3).

### pes_tipos_vinculo

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Gestão de Pessoas |
| Módulo | pes |
| Finalidade | Tipos de vínculo de uma pessoa com o Instituto. Domínio aberto: um vínculo novo (por exemplo, monitor ou estagiário) entra por linha. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Os três cadastros do legado (alunos, docentes, servidores). |
| Consumidores | pes_vinculos, ace (decisão de quem pode receber perfil), módulos de domínio. |
| Atualização | Só por migration de dados de referência (natureza DADOS_REFERENCIA). |
| Exclusão | Nunca. |
| Migration | 0003_pes_cadastro_unico.sql (proposta) |
| Referenciada por | pes_vinculos (tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código estável do vínculo. |
| `nome` | TEXT | não |  |  | N0 | Nome do vínculo. |
| `descricao` | TEXT | sim |  |  | N0 | O que o vínculo significa. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceita novos vínculos deste tipo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome`: `length(nome) BETWEEN 2 AND 120`
- `descricao`: `descricao IS NULL OR length(descricao) <= 500`
- `ativo`: `ativo IN (0, 1)`

### pes_generos_gramaticais

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Gestão de Pessoas |
| Módulo | pes |
| Finalidade | Formas de concordância de gênero usadas nos documentos gerados (ofício, certificado). Tabela de referência para que a decisão DP-04 (forma neutra) entre por linha nova, sem reconstruir pes_pessoas. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Coluna M / F de PLANILHA_DOCENTES e da aba Diplomas; gênero do(a) Secretário(a) Geral na aba INFOS. |
| Consumidores | pes_pessoas, dip_signatarios, geração de documentos. |
| Atualização | Migration de dados de referência, junto com o código que gera o texto na forma nova. |
| Exclusão | Nunca; forma em desuso fica com ativo = 0. |
| Migration | 0003_pes_cadastro_unico.sql (proposta) |
| Referenciada por | dip_signatarios (genero_gramatical), pes_pessoas (genero_gramatical) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código (M, F). |
| `descricao` | TEXT | não |  |  | N0 | Como a concordância sai no texto. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não é atribuído a registro novo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 1 AND 10 AND codigo NOT GLOB '*[^A-Z]*'`
- `descricao`: `length(descricao) BETWEEN 3 AND 200`
- `ativo`: `ativo IN (0, 1)`

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-04.

### pes_pessoas

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Gestão de Pessoas |
| Módulo | pes |
| Finalidade | Cadastro único de pessoas físicas (alunos, docentes, servidores). Todo módulo que precisa de uma pessoa guarda pessoa_id; nenhum módulo guarda nome, Nº USP ou e-mail como chave. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). Registro de pessoa referenciado por processo acadêmico não é apagado; incorporação de duplicidade preserva a linha. |
| Origem | PLANILHA_ALUNOS (Número USP, Nome do Aluno), PLANILHA_DOCENTES (N. USP, NOME, M / F), SERVIDORES (N.USP, NOME, linhas TIPO = SERVIDOR). "Mesma pessoa" no legado: Nº USP + nome (alunos), nome + e-mail (docentes) — vira conferência de duplicidade na migração, não chave. |
| Consumidores | Todos os módulos (por pessoa_id). |
| Atualização | Só o módulo pes grava (regra PES-R08, um escritor por recurso), pelas operações PES.PESSOA.SALVAR e PES.PESSOA.INCORPORAR, e a decisão de identificação de solicitações (SOL.IDENTIFICACAO.DECIDIR) pode criar pessoa chamando o serviço de pes. |
| Exclusão | Não. Duplicidade resolvida por incorporação (incorporada_por_id), regra PES-R04. |
| Migration | 0003_pes_cadastro_unico.sql (proposta) |
| Referenciada por | ace_admissoes (revogada_por_pessoa_id), ace_admissoes (admitida_por_pessoa_id), ace_admissoes (pessoa_id), ace_atribuicoes (revogada_por_pessoa_id), ace_atribuicoes (concedida_por_pessoa_id), ace_atribuicoes (pessoa_id), ace_identidades (pessoa_id), ace_mestres (pessoa_id), ace_portal_acessos (atualizada_por_pessoa_id), ace_portal_acessos (pessoa_id), ate_afastamentos (registrado_por_pessoa_id), ate_afastamentos (encerrado_por_pessoa_id), ate_afastamentos (cobertura_pessoa_id), ate_afastamentos (pessoa_id), ate_alcances_em_curso (pessoa_id), ate_autorizacoes (concedida_por_pessoa_id), ate_autorizacoes (encerrada_por_pessoa_id), ate_autorizacoes (pessoa_id), ate_avisos (pessoa_id), ate_avisos_setor (definido_por_pessoa_id), ate_chefias (concedida_por_pessoa_id), ate_chefias (encerrada_por_pessoa_id), ate_chefias (pessoa_id), ate_consultas (encerrada_por_pessoa_id), ate_consultas (liberada_por_pessoa_id), ate_consultas (pessoa_id), ate_destinos (definido_por_pessoa_id), ate_destinos (pessoa_id), ate_historico (pessoa_id), ate_historico (autor_pessoa_id), ate_itens (responsavel_pessoa_id), ate_lotes (autor_pessoa_id), ate_movimentos (autor_pessoa_id), ate_movimentos (para_pessoa_id), ate_movimentos (de_pessoa_id), ate_parametros (definido_por_pessoa_id), ate_pareceristas (cadastrada_por_pessoa_id), ate_pareceristas (encerrada_por_pessoa_id), ate_pareceristas (pessoa_id), ate_prazos (definido_por_pessoa_id), ate_previsoes (autor_pessoa_id), ate_servico_setores (definido_por_pessoa_id), ate_viradas (autor_pessoa_id), aud_eventos (ator_pessoa_id), busp_configuracao (atualizada_por_pessoa_id), busp_pedidos (confirmado_por_pessoa_id), busp_pedidos (cancelado_por_pessoa_id), busp_pedidos (aviso_retirada_por_pessoa_id), busp_pedidos (emitido_por_pessoa_id), cha_assunto_pessoas (retirada_por_pessoa_id), cha_assunto_pessoas (incluida_por_pessoa_id), cha_assunto_pessoas (pessoa_id), cha_chamados (registrado_por_pessoa_id), cha_chamados (solicitante_pessoa_id), cha_classificacoes (autor_pessoa_id), cha_entradas (autor_pessoa_id), cha_eventos (ator_pessoa_id), cha_internos_documentos (anexado_por_pessoa_id), cha_mensagens (autor_pessoa_id), cha_notas_internas (autor_pessoa_id), dip_analises_historico (confirmado_por_pessoa_id), dip_analises_historico (pessoa_id), dip_notas (autor_pessoa_id), dip_processo_documentos (vinculado_por_pessoa_id), dip_processo_etapas (atualizada_por_pessoa_id), dip_processos (criado_por_pessoa_id), dip_processos (pessoa_id), dip_signatarios (registrado_por_pessoa_id), doc_documentos (conferido_por_pessoa_id), doc_documentos (pessoa_id), doc_pastas (pessoa_id), doc_pastas_importadas (pessoa_id), ec_ajustes_disciplina (alterado_por_pessoa_id), ec_ajustes_oferta (alterado_por_pessoa_id), ec_disciplinas (atualizada_por_pessoa_id), ec_disciplinas (criada_por_pessoa_id), ec_historico (pessoa_id), ec_importacoes (realizada_por_pessoa_id), exc_itens (decidida_por_pessoa_id), gh_avais (registrado_por_pessoa_id), gh_ciclos (criado_por_pessoa_id), gh_ciclos (liberado_por_pessoa_id), gh_entregas (enviada_por_pessoa_id), gh_envios (aplicado_por_pessoa_id), gh_escopos_edicao (definido_por_pessoa_id), gh_linha_docentes (pessoa_id), gh_linhas (atualizada_por_pessoa_id), gh_ministrantes (retirado_por_pessoa_id), gh_ministrantes (declarado_por_pessoa_id), gh_ministrantes (pessoa_id), gh_publicacoes (retirada_por_pessoa_id), gh_publicacoes (publicada_por_pessoa_id), gh_turmas (fechada_por_pessoa_id), gh_turmas (alterada_por_pessoa_id), gh_turmas (turma_aberta_por_pessoa_id), gh_turmas (vagas_registradas_por_pessoa_id), int_divergencias (resolvida_por_pessoa_id), int_mensagem_destinatarios (pessoa_id), mig_divergencias (resolvida_por_pessoa_id), mig_equivalencias (definida_por_pessoa_id), mig_lotes (executado_por_pessoa_id), mix_itens (decidida_por_pessoa_id), pes_contatos (pessoa_id), pes_emails (pessoa_id), pes_importacoes (responsavel_pessoa_id), pes_pessoas (incorporada_por_id), pes_vinculos (pessoa_id), rc_conjuntos (ultima_revisao_por_pessoa_id), rc_conjuntos (criado_por_pessoa_id), rc_revisoes (registrada_por_pessoa_id), sol_decisoes_identificacao (decidida_por_pessoa_id), sol_decisoes_identificacao (pessoa_id), sol_eventos (ator_pessoa_id), sol_notas (autor_pessoa_id), sol_solicitacoes (pessoa_provavel_id), sol_solicitacoes (solicitante_pessoa_id), trp_itens (decidida_por_pessoa_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID); sozinho não identifica ninguém. |
| `nome` | TEXT | não |  |  | N2 | Nome civil completo, como no cadastro. Limite de 500 caracteres do Gerenciador de Pessoas (PES-R05). |
| `nome_normalizado` | TEXT | não |  |  | N2 | Nome em minúsculas e sem acentos, mantido pela API, para busca e para conferência de duplicidade. |
| `numero_usp` | TEXT | sim |  | única | N2 | Nº USP, só dígitos, até 15 (PES-R01). Único entre pessoas; NULL quando a pessoa não tem. |
| `genero_gramatical` | TEXT | sim |  | FK → pes_generos_gramaticais.codigo | N2 | Concordância de gênero em documentos (coluna M/F do legado). Forma neutra: decisão pendente DP-04. |
| `origem` | TEXT | não |  |  | N1 | Como o registro nasceu. |
| `incorporada_por_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Preenchido quando a linha era duplicata: aponta para o registro que permanece. |
| `incorporada_em` | TEXT | sim |  |  | N1 | Instante da incorporação (UTC). |
| `criada_em` | TEXT | não |  |  | N1 | Instante do cadastro (UTC). |
| `atualizada_em` | TEXT | não |  |  | N1 | Instante da última alteração (UTC). |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |
| `arquivada_em` | TEXT | sim |  |  | N1 acrescida em 0049_ace_portal_real.sql | Arquivo técnico de persona fictícia referenciada por auditoria imutável. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `nome`: `length(trim(nome)) >= 1 AND length(nome) <= 500`
- `nome_normalizado`: `length(nome_normalizado) <= 500 AND nome_normalizado = lower(nome_normalizado)`
- `numero_usp`: `numero_usp IS NULL OR (length(numero_usp) BETWEEN 1 AND 15 AND numero_usp NOT GLOB '*[^0-9]*')`
- `origem`: `origem IN ('MIGRACAO', 'EQUIPE', 'DECISAO_IDENTIFICACAO')`
- `incorporada_por_id`: `incorporada_por_id IS NULL OR incorporada_por_id <> id`
- `incorporada_em`: `incorporada_em IS NULL OR incorporada_em GLOB '????-??-??T??:??:??.???Z'`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK ((incorporada_por_id IS NULL) = (incorporada_em IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (incorporada_por_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (genero_gramatical) | pes_generos_gramaticais (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `pes_pessoas_nome` | não | nome_normalizado | — | Busca por prefixo do nome e conferência de duplicidade. Busca por trecho varre a tabela (ver MODELO_LOGICO.md, seção 6). |
| `pes_pessoas_incorporada` | não | incorporada_por_id | incorporada_por_id IS NOT NULL | Chave estrangeira; localizar duplicatas incorporadas. |
| `pes_pessoas_genero` | não | genero_gramatical | genero_gramatical IS NOT NULL | Chave estrangeira. |

Regras citadas: PES-R01, PES-R04, PES-R05, PES-R08. Decisões pendentes e lacunas citadas: DP-04, DP-11.

### pes_emails

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Gestão de Pessoas |
| Módulo | pes |
| Finalidade | Endereços de e-mail de cada pessoa. Um endereço pertence a uma única pessoa, o que elimina o caso "e-mail repetido no cadastro" do legado e permite vincular o login Google à pessoa. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). |
| Origem | PLANILHA_ALUNOS (eMail, eMail Secundario), PLANILHA_DOCENTES (E-mail, eMail Secundario), SERVIDORES (E-MAIL, eMail Secundario). O legado procura o login também no e-mail secundário (formulários de trancamento e exclusão). |
| Consumidores | ace (vinculação automática da identidade Google), int (destinatário de avisos), módulos de domínio. |
| Atualização | Operações PES.EMAIL.SALVAR e PES.EMAIL.REMOVER, auditadas; a troca de e-mail na decisão de identificação (D7 do plano da colação) também passa por aqui. |
| Exclusão | Permitida pela operação PES.EMAIL.REMOVER; o valor anterior fica na auditoria. |
| Migration | 0003_pes_cadastro_unico.sql (proposta) |
| Referenciada por | pes_contatos (email_alternativo, pessoa_id), pes_contatos (email_usp, pessoa_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `endereco` | TEXT | não |  | PK; única | N2 | Endereço normalizado (minúsculas, sem espaços). Chave: o mesmo endereço não pode estar em duas pessoas. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Pessoa dona do endereço. |
| `tipo` | TEXT | não |  |  | N1 | INSTITUCIONAL: domínio da USP (definido na configuração da API); OUTRO: qualquer outro. |
| `principal` | INTEGER | não | 0 |  | N1 | 1 = endereço usado por padrão nos avisos (o "eMail" do legado). |
| `verificado_em` | TEXT | sim |  |  | N1 | Primeiro login Google com este endereço (prova de posse). |
| `origem` | TEXT | não |  |  | N1 | Como o endereço entrou. |
| `registrado_em` | TEXT | não |  |  | N1 | Instante do registro (UTC). |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `endereco`: `length(endereco) BETWEEN 6 AND 254 AND endereco = lower(trim(endereco)) AND endereco GLOB '?*@?*.?*' AND endereco NOT GLOB '* *'`
- `tipo`: `tipo IN ('INSTITUCIONAL', 'OUTRO')`
- `principal`: `principal IN (0, 1)`
- `verificado_em`: `verificado_em IS NULL OR verificado_em GLOB '????-??-??T??:??:??.???Z'`
- `origem`: `origem IN ('MIGRACAO', 'EQUIPE', 'LOGIN_GOOGLE', 'DECISAO_IDENTIFICACAO')`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `pes_emails_pessoa` | não | pessoa_id | — | Chave estrangeira; e-mails de uma pessoa. |
| `pes_emails_principal` | sim | pessoa_id | principal = 1 | No máximo um endereço principal por pessoa. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

### pes_vinculos

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Gestão de Pessoas |
| Módulo | pes |
| Finalidade | Vínculos de uma pessoa com o Instituto ao longo do tempo (aluno, docente, servidor), com unidade e período. Uma pessoa pode ter mais de um vínculo (por exemplo, servidor que também é aluno). |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). Vínculo encerrado não é apagado. |
| Origem | Pertencer a PLANILHA_ALUNOS, PLANILHA_DOCENTES ou SERVIDORES; coluna Setor de SERVIDORES (unidade). O legado não registra início nem fim de vínculo (NULL na migração). |
| Consumidores | ace (quem pode receber perfil), sol (conferência do solicitante), gh (docentes da grade), módulos de domínio. |
| Atualização | Operações PES.VINCULO.SALVAR e PES.VINCULO.ENCERRAR, auditadas. |
| Exclusão | Não; encerramento por encerrado_em. |
| Migration | 0003_pes_cadastro_unico.sql (proposta) |
| Referenciada por | pes_vinculos_aluno (vinculo_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Pessoa vinculada. |
| `tipo_codigo` | TEXT | não |  | FK → pes_tipos_vinculo.codigo | N1 | Tipo do vínculo. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N1 | Departamento ou setor (Setor de SERVIDORES); NULL quando não se aplica ou não é conhecido. |
| `inicio` | TEXT | sim |  |  | N2 | Início do vínculo, quando conhecido. |
| `encerrado_em` | TEXT | sim |  |  | N2 | Fim do vínculo; NULL = ativo. |
| `motivo_encerramento` | TEXT | sim |  |  | N2 | Motivo informado pela equipe. |
| `origem` | TEXT | não |  |  | N1 | Como o vínculo nasceu. |
| `registrado_em` | TEXT | não |  |  | N1 | Instante do registro (UTC). |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |
| `cargo` | TEXT | sim |  |  | N2 texto livre acrescida em 0048_pes_gerenciador.sql | Cargo ou função no vínculo; sem efeito automático nas permissões. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `inicio`: `inicio IS NULL OR inicio GLOB '????-??-??'`
- `encerrado_em`: `encerrado_em IS NULL OR encerrado_em GLOB '????-??-??'`
- `motivo_encerramento`: `motivo_encerramento IS NULL OR length(motivo_encerramento) <= 300`
- `origem`: `origem IN ('MIGRACAO', 'EQUIPE', 'DECISAO_IDENTIFICACAO')`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `cargo`: `cargo IS NULL OR length(cargo) BETWEEN 1 AND 200`
- tabela: `CHECK (inicio IS NULL OR encerrado_em IS NULL OR inicio <= encerrado_em)`
- tabela: `CHECK ((encerrado_em IS NULL) OR (motivo_encerramento IS NOT NULL) OR (origem = 'MIGRACAO'))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (tipo_codigo) | pes_tipos_vinculo (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `pes_vinculos_pessoa` | não | pessoa_id | — | Chave estrangeira; vínculos de uma pessoa. |
| `pes_vinculos_unidade` | não | unidade_id | unidade_id IS NOT NULL | Chave estrangeira; pessoas de uma unidade. |
| `pes_vinculos_ativo` | sim | pessoa_id, tipo_codigo | encerrado_em IS NULL | Um vínculo ativo por pessoa e tipo (o legado guarda um ingresso por aluno). Decidido pela D-041 (DP-22). |
| `pes_vinculos_tipo` | não | tipo_codigo | — | Chave estrangeira; contagens por tipo. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

### pes_vinculos_aluno

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Gestão de Pessoas |
| Módulo | pes |
| Finalidade | Dados próprios do vínculo de aluno (subtipo de pes_vinculos): curso e ingresso. |
| Classe | N2 |
| Retenção | A mesma do vínculo. |
| Origem | PLANILHA_ALUNOS, coluna Ingresso (AAAA/1 ou AAAA/2). No autocadastro do legado, ingresso vazio virava "ano/1" (lacuna L-17): a migração não trata o semestre desses casos como confirmado. |
| Consumidores | sol (dados declarados x cadastro), exc, trt, hab, col, dip, rc (contagem de créditos). |
| Atualização | Junto com o vínculo (PES.VINCULO.SALVAR). |
| Exclusão | Junto com o vínculo (nunca, na prática). |
| Migration | 0003_pes_cadastro_unico.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `vinculo_id` | TEXT | não |  | PK; FK → pes_vinculos.id; única | N1 | Vínculo de aluno (subtipo). |
| `curso_id` | TEXT | sim |  | FK → ins_cursos.id | N2 | Curso do aluno; NULL quando o legado não informa (o legado presume o curso de Psicologia). |
| `ingresso_ano` | INTEGER | sim |  |  | N2 | Ano de ingresso. Os limites de cada formulário (1950, 2000, ano atual) ficam na API. |
| `ingresso_semestre` | INTEGER | sim |  |  | N2 | Semestre de ingresso (PES-R06). |
| `ingresso_semestre_confirmado` | INTEGER | não | 1 |  | N1 | 0 = semestre herdado de autocadastro do legado, possivelmente presumido (L-17). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ingresso_ano`: `ingresso_ano IS NULL OR (typeof(ingresso_ano) = 'integer' AND ingresso_ano BETWEEN 1900 AND 2200)`
- `ingresso_semestre`: `ingresso_semestre IS NULL OR ingresso_semestre IN (1, 2)`
- `ingresso_semestre_confirmado`: `ingresso_semestre_confirmado IN (0, 1)`
- tabela: `CHECK (ingresso_semestre IS NULL OR ingresso_ano IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (curso_id) | ins_cursos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (vinculo_id) | pes_vinculos (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `pes_vinculos_aluno_curso` | não | curso_id | curso_id IS NOT NULL | Chave estrangeira; alunos por curso. |

Regras citadas: PES-R06. Decisões pendentes e lacunas citadas: L-17.

## 04_ace.sql

Futura migration: `0004_ace_identidade_e_permissoes.sql`. Linhas de referência semeadas: ace_operacoes (26), ace_perfil_operacoes (25), ace_perfis (6).

### ace_identidades

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Contas Google que já entraram na plataforma, identificadas pelo sujeito do token (claim sub), com o vínculo a uma pessoa ou, no caso das contas de setor, a uma unidade. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). Identidade referenciada pela auditoria não é apagada. |
| Origem | Novo. No legado a identidade é Session.getActiveUser().getEmail(); as contas de setor são as linhas TIPO = SETOR de SERVIDORES. |
| Consumidores | ace_sessoes, aud_eventos (ator), sol_solicitacoes (quem enviou). |
| Atualização | Criada no primeiro login (ACE.SESSAO.INICIAR); vínculo manual e bloqueio pelas operações ACE.IDENTIDADE.VINCULAR e ACE.IDENTIDADE.BLOQUEAR. |
| Exclusão | Não. |
| Migration | 0004_ace_identidade_e_permissoes.sql (proposta) |
| Referenciada por | ace_admissoes (identidade_id), ace_mestres (identidade_id), ace_sessoes (identidade_id), aud_eventos (ator_identidade_id), cha_chamados (identidade_id), col_versoes (identidade_id), doc_leituras (identidade_id), ec_revisao_paginas (identidade_id), sol_solicitacoes (identidade_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador interno (UUID). |
| `provedor` | TEXT | não |  |  | N0 | Provedor de identidade. Só Google nesta proposta (decisão D-013 da plataforma). |
| `sujeito` | TEXT | não |  |  | N2 | Claim sub do token: identificador estável da conta, que não muda se o e-mail mudar. |
| `email_login` | TEXT | não |  |  | N2 | E-mail verificado do último login. |
| `dominio_hospedado` | TEXT | sim |  |  | N1 | Claim hd (domínio Google Workspace) do último login. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa dona da conta. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N1 | Unidade dona da conta de setor (não é pessoa). |
| `vinculacao` | TEXT | não |  |  | N1 | PENDENTE: sem pessoa nem unidade; AUTOMATICA: e-mail verificado igual a um único pes_emails; MANUAL: decidido pela equipe. |
| `primeiro_acesso_em` | TEXT | não |  |  | N1 | Primeiro login (UTC). |
| `ultimo_acesso_em` | TEXT | não |  |  | N1 | Último login (UTC); gravado no login, não a cada requisição. |
| `bloqueada_em` | TEXT | sim |  |  | N1 | Bloqueio da conta na plataforma (não afeta a conta Google). |
| `bloqueio_motivo` | TEXT | sim |  |  | N1 | Motivo do bloqueio. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `provedor`: `provedor IN ('GOOGLE')`
- `sujeito`: `length(sujeito) BETWEEN 1 AND 255`
- `email_login`: `length(email_login) BETWEEN 6 AND 254 AND email_login = lower(email_login)`
- `dominio_hospedado`: `dominio_hospedado IS NULL OR length(dominio_hospedado) <= 253`
- `vinculacao`: `vinculacao IN ('PENDENTE', 'AUTOMATICA', 'MANUAL')`
- `primeiro_acesso_em`: `primeiro_acesso_em GLOB '????-??-??T??:??:??.???Z'`
- `ultimo_acesso_em`: `ultimo_acesso_em GLOB '????-??-??T??:??:??.???Z'`
- `bloqueada_em`: `bloqueada_em IS NULL OR bloqueada_em GLOB '????-??-??T??:??:??.???Z'`
- `bloqueio_motivo`: `bloqueio_motivo IS NULL OR length(bloqueio_motivo) <= 300`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (pessoa_id IS NULL OR unidade_id IS NULL)`
- tabela: `CHECK ((vinculacao = 'PENDENTE') = (pessoa_id IS NULL AND unidade_id IS NULL))`
- tabela: `CHECK ((bloqueada_em IS NULL) = (bloqueio_motivo IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_identidades_sujeito` | sim | provedor, sujeito | — | Uma linha por conta Google. |
| `ace_identidades_pessoa` | não | pessoa_id | pessoa_id IS NOT NULL | Chave estrangeira; contas de uma pessoa. |
| `ace_identidades_unidade` | não | unidade_id | unidade_id IS NOT NULL | Chave estrangeira. |
| `ace_identidades_email` | não | email_login | — | Localizar a conta pelo e-mail (atendimento, revogação). |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

### ace_sessoes

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Sessões abertas pelo Worker depois de validar o token Google. O navegador guarda só um token aleatório em cookie HttpOnly; o banco guarda o resumo SHA-256 dele. |
| Classe | N4 |
| Retenção | Técnica: sessões encerradas ou expiradas podem ser apagadas depois do prazo de guarda (A VALIDAR INSTITUCIONALMENTE, DP-11); a auditoria guarda o essencial. |
| Origem | Novo (no Apps Script a sessão é do Google). |
| Consumidores | Worker (toda requisição autenticada), aud_eventos (sessão do evento). |
| Atualização | Criada no login; encerrada na saída, na expiração, na revogação de perfil ou no bloqueio da identidade. |
| Exclusão | Permitida pela rotina de limpeza, só para sessões encerradas há mais do que o prazo de guarda e não referenciadas pela auditoria. |
| Migration | 0004_ace_identidade_e_permissoes.sql (proposta) |
| Referenciada por | aud_eventos (sessao_id), aud_navegacao (sessao_id), doc_leituras (sessao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador da sessão (UUID), citado na auditoria. |
| `identidade_id` | TEXT | não |  | FK → ace_identidades.id | N1 | Conta dona da sessão. |
| `token_hash` | TEXT | não |  | única | N4 | SHA-256 do token do cookie. O token nunca é gravado. |
| `criada_em` | TEXT | não |  |  | N1 | Abertura (UTC). |
| `expira_em` | TEXT | não |  |  | N1 | Expiração absoluta (UTC). |
| `ultimo_uso_em` | TEXT | não |  |  | N1 | Último uso, gravado no máximo uma vez a cada poucos minutos para poupar escritas. |
| `encerrada_em` | TEXT | sim |  |  | N1 | Encerramento (UTC); NULL = ativa até expirar. |
| `motivo_encerramento` | TEXT | sim |  |  | N1 | Por que acabou. |
| `portal` | TEXT | sim |  |  | N1 acrescida em 0041_ace_sessoes_e_entradas.sql | Portal da sessão; o Worker recusa a sessão apresentada no outro portal. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `token_hash`: `length(token_hash) = 64 AND token_hash NOT GLOB '*[^0-9a-f]*'`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `expira_em`: `expira_em GLOB '????-??-??T??:??:??.???Z'`
- `ultimo_uso_em`: `ultimo_uso_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrada_em`: `encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo_encerramento`: `motivo_encerramento IS NULL OR motivo_encerramento IN ('SAIDA', 'EXPIRACAO', 'REVOGACAO', 'BLOQUEIO')`
- `portal`: `portal IS NULL OR portal IN ('ALUNO', 'EQUIPE')`
- tabela: `CHECK (criada_em < expira_em)`
- tabela: `CHECK ((encerrada_em IS NULL) = (motivo_encerramento IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (identidade_id) | ace_identidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_sessoes_identidade` | não | identidade_id | — | Chave estrangeira; encerrar todas as sessões de uma conta. |
| `ace_sessoes_expira` | não | expira_em | encerrada_em IS NULL | Limpeza de sessões vencidas. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

### ace_operacoes

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Catálogo das operações da API (MODULO.OBJETO.ACAO). Cada operação diz o que exige (público, conta institucional, perfil ou sistema), a natureza e a criticidade. O mesmo código identifica o evento na auditoria. |
| Classe | N0 |
| Retenção | Permanente; operação descontinuada fica com ativa = 0 e nunca tem o código reaproveitado (regra AUD-R08, herdada do legado). |
| Origem | Códigos OBJETO.ACAO do dicionário da auditoria do legado (docs/auditoria/MODELO.md, seção 4), acrescidos do prefixo do módulo. |
| Consumidores | Worker (autorização), aud_eventos, ace_perfil_operacoes, documentação dos módulos. |
| Atualização | Só por migration, junto com o código que implementa a operação. |
| Exclusão | Nunca. |
| Migration | 0004_ace_identidade_e_permissoes.sql (proposta) |
| Referenciada por | ace_perfil_operacoes (operacao_codigo), ate_observacoes (operacao_codigo), aud_eventos (operacao_codigo), doc_leituras (operacao_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | MODULO.OBJETO.ACAO, em maiúsculas. |
| `modulo_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo dono da operação. |
| `natureza` | TEXT | não |  |  | N0 | Classe da operação (a auditoria do legado separa Acesso, Leitura, Alteração e Manutenção). |
| `exige` | TEXT | não |  |  | N0 | PUBLICO: sem login; CONTA_INSTITUCIONAL: qualquer conta do domínio, sobre os próprios dados; PERFIL: atribuição ativa com a operação; SISTEMA: só rotinas internas e o adaptador. |
| `criticidade` | TEXT | não |  |  | N0 | Como no legado: alteração e recusa de acesso são altas. |
| `le_dado_restrito` | INTEGER | não | 0 |  | N0 | 1 = a leitura mostra dado N2/N3 de outra pessoa e sempre gera evento de auditoria. |
| `descricao` | TEXT | não |  |  | N0 | O que a operação faz. |
| `desde` | TEXT | não |  |  | N0 | Versão do contrato do módulo em que surgiu. |
| `ativa` | INTEGER | não | 1 |  | N0 | 0 = descontinuada (o código continua reservado). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 5 AND 80 AND codigo GLOB '?*.?*.?*' AND codigo NOT GLOB '*[^A-Z0-9_.]*'`
- `natureza`: `natureza IN ('LEITURA', 'ALTERACAO', 'ACESSO', 'MANUTENCAO', 'INTEGRACAO')`
- `exige`: `exige IN ('PUBLICO', 'CONTA_INSTITUCIONAL', 'PERFIL', 'SISTEMA')`
- `criticidade`: `criticidade IN ('BAIXA', 'MEDIA', 'ALTA')`
- `le_dado_restrito`: `le_dado_restrito IN (0, 1)`
- `descricao`: `length(descricao) BETWEEN 10 AND 500`
- `desde`: `desde GLOB '[0-9]*.[0-9]*.[0-9]*'`
- `ativa`: `ativa IN (0, 1)`
- tabela: `CHECK (codigo GLOB upper(modulo_codigo) \|\| '.*')`
- tabela: `CHECK (exige <> 'PUBLICO' OR natureza IN ('LEITURA', 'ACESSO'))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_operacoes_modulo` | não | modulo_codigo | — | Chave estrangeira; operações de um módulo. |

Regras citadas: AUD-R08. Decisões pendentes e lacunas citadas: —.

### ace_perfis

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Perfis de acesso de cada módulo. Mantém o par LEITOR/ADMINISTRADOR do legado e permite perfis próprios de um módulo. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Abas de permissão do legado (PERMISSOES_DE_ACESSO: PESSOAS_IPUSP, GERENCIADOR_HABILITACOES, EMISSAO_DIPLOMAS, ESTRUTURA_CURRICULAR; PAINEL_SERVIDORES), coluna Perfil (LEITOR ou ADMINISTRADOR). |
| Consumidores | ace_perfil_operacoes, ace_atribuicoes. |
| Atualização | Só por migration (natureza DADOS_REFERENCIA). |
| Exclusão | Nunca; perfil em desuso fica com ativo = 0. |
| Migration | 0004_ace_identidade_e_permissoes.sql (proposta) |
| Referenciada por | ace_atribuicoes (modulo_codigo, perfil_codigo), ace_perfil_operacoes (modulo_codigo, perfil_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `modulo_codigo` | TEXT | não |  | PK; FK → sis_modulos.codigo | N0 | Módulo a que o perfil pertence. |
| `codigo` | TEXT | não |  | PK | N0 | Código do perfil (ex.: LEITOR, ADMINISTRADOR). |
| `nome` | TEXT | não |  |  | N0 | Nome do perfil. |
| `descricao` | TEXT | não |  |  | N0 | O que o perfil permite. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceita novas atribuições. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome`: `length(nome) BETWEEN 3 AND 120`
- `descricao`: `length(descricao) BETWEEN 10 AND 500`
- `ativo`: `ativo IN (0, 1)`
- tabela: `PRIMARY KEY (modulo_codigo, codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

### ace_perfil_operacoes

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Operações permitidas a cada perfil. Um perfil pode incluir operação de outro módulo quando a tela de um módulo executa operação de outro (ex.: fila de identificação do módulo Pessoas, que decide solicitações). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo; no legado a regra está no código (LEITOR vê, ADMINISTRADOR grava). |
| Consumidores | Worker (autorização). |
| Atualização | Só por migration. |
| Exclusão | Por migration, quando o perfil deixa de ter a operação (fica na auditoria do esquema). |
| Migration | 0004_ace_identidade_e_permissoes.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `modulo_codigo` | TEXT | não |  | PK; FK → ace_perfis.modulo_codigo | N0 | Módulo do perfil. |
| `perfil_codigo` | TEXT | não |  | PK; FK → ace_perfis.codigo | N0 | Perfil. |
| `operacao_codigo` | TEXT | não |  | PK; FK → ace_operacoes.codigo | N0 | Operação permitida. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY (modulo_codigo, perfil_codigo, operacao_codigo)`
- tabela: `FOREIGN KEY (modulo_codigo, perfil_codigo) REFERENCES ace_perfis (modulo_codigo, codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo, perfil_codigo) | ace_perfis (modulo_codigo, codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (operacao_codigo) | ace_operacoes (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_perfil_operacoes_operacao` | não | operacao_codigo | — | Chave estrangeira; quem pode executar uma operação. |

### ace_atribuicoes

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Quem tem qual perfil em qual módulo, desde quando e até quando. Atribuição é dada a uma pessoa (nunca a um e-mail solto) ou, se a decisão DP-02 permitir, a uma conta de setor. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). Atribuição revogada não é apagada: é a prova de quem podia fazer o quê. |
| Origem | Abas de permissão do legado: N. USP, Nome, e-mail, Observação, Perfil. No legado, e-mail repetido fica com o menor perfil e coringa ou grupo não dá acesso (regras ACE-R03 e ACE-R04). |
| Consumidores | Worker (autorização), saudação da equipe (observação), auditoria. |
| Atualização | ACE.ATRIBUICAO.CONCEDER e ACE.ATRIBUICAO.REVOGAR, auditadas. A revogação encerra as sessões da pessoa na mesma transação (ACE-R06). |
| Exclusão | Não. |
| Migration | 0004_ace_identidade_e_permissoes.sql (proposta) |
| Referenciada por | gh_escopos_edicao (atribuicao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa que recebe o perfil. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N1 | Conta de setor que recebe o perfil (só se DP-02 permitir). |
| `modulo_codigo` | TEXT | não |  | FK → ace_perfis.modulo_codigo | N0 | Módulo. |
| `perfil_codigo` | TEXT | não |  | FK → ace_perfis.codigo | N0 | Perfil no módulo. |
| `observacao` | TEXT | sim |  |  | N1 | Função ou cargo exibido na saudação (coluna Observação do legado). |
| `inicio_em` | TEXT | não |  |  | N1 | Início da validade (UTC). |
| `fim_em` | TEXT | sim |  |  | N1 | Fim planejado (UTC); NULL = sem prazo. |
| `concedida_em` | TEXT | não |  |  | N1 | Instante da concessão (UTC). |
| `concedida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem concedeu; NULL apenas na migração. |
| `revogada_em` | TEXT | sim |  |  | N1 | Revogação (UTC); NULL = vigente. |
| `revogada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem revogou. |
| `motivo_revogacao` | TEXT | sim |  |  | N1 | Motivo da revogação. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |
| `escopo_unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N1 acrescida em 0048_pes_gerenciador.sql | Setor que limita o acesso individual; distinto da unidade destinatária da atribuição. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `observacao`: `observacao IS NULL OR length(observacao) <= 200`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- `concedida_em`: `concedida_em GLOB '????-??-??T??:??:??.???Z'`
- `revogada_em`: `revogada_em IS NULL OR revogada_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo_revogacao`: `motivo_revogacao IS NULL OR length(motivo_revogacao) <= 300`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `FOREIGN KEY (modulo_codigo, perfil_codigo) REFERENCES ace_perfis (modulo_codigo, codigo)`
- tabela: `CHECK ((pessoa_id IS NULL) <> (unidade_id IS NULL))`
- tabela: `CHECK (fim_em IS NULL OR inicio_em < fim_em)`
- tabela: `CHECK ((revogada_em IS NULL) = (revogada_por_pessoa_id IS NULL))`
- tabela: `CHECK (revogada_em IS NULL OR motivo_revogacao IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo, perfil_codigo) | ace_perfis (modulo_codigo, codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (escopo_unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (revogada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (concedida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_atribuicoes_vigente_pessoa` | sim | pessoa_id, modulo_codigo | revogada_em IS NULL AND pessoa_id IS NOT NULL | Um perfil vigente por pessoa e módulo: acaba com a repetição que o legado resolvia pelo menor perfil. |
| `ace_atribuicoes_vigente_unidade` | sim | unidade_id, modulo_codigo | revogada_em IS NULL AND unidade_id IS NOT NULL | Idem para conta de setor. |
| `ace_atribuicoes_perfil` | não | modulo_codigo, perfil_codigo | — | Chave estrangeira; quem tem um perfil. |
| `ace_atribuicoes_concedida_por` | não | concedida_por_pessoa_id | concedida_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `ace_atribuicoes_revogada_por` | não | revogada_por_pessoa_id | revogada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: ACE-R03, ACE-R04, ACE-R06. Decisões pendentes e lacunas citadas: DP-02, DP-11.

## 05_int.sql

Futura migration: `0005_int_fila_de_tarefas.sql`. Linhas de referência semeadas: ace_operacoes (8), ace_perfil_operacoes (6), ace_perfis (2), int_tipos_tarefa (7).

### int_clientes

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Clientes autorizados a buscar e concluir tarefas (o adaptador Apps Script de cada ambiente). A conta de execução esperada é conferida no token de identidade que o adaptador apresenta. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo. |
| Consumidores | Worker (autenticação do adaptador), int_tarefas, int_tentativas. |
| Atualização | O cliente (código e descrição) entra por migration; a conta de execução de cada ambiente é preenchida pela operação INT.CLIENTE.SALVAR, auditada, porque o valor real nunca vai para o Git (como serviços e janelas, ADR-B009). |
| Exclusão | Nunca; cliente retirado fica com ativo = 0. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | int_cliente_tipos (cliente_codigo), int_tarefas (reservada_por), int_tentativas (cliente_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do cliente (ex.: ADAPTADOR_WORKSPACE). |
| `descricao` | TEXT | não |  |  | N0 | O que o cliente é. |
| `conta_execucao` | TEXT | sim |  |  | N1 | E-mail da conta institucional que executa o adaptador; preenchido na configuração do ambiente. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = recusado. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `descricao`: `length(descricao) BETWEEN 10 AND 300`
- `conta_execucao`: `conta_execucao IS NULL OR (length(conta_execucao) BETWEEN 6 AND 254 AND conta_execucao = lower(conta_execucao))`
- `ativo`: `ativo IN (0, 1)`

### int_tipos_tarefa

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Tipos de tarefa que o adaptador sabe executar, com limites de tentativa e de reserva e a forma de garantir que repetir a tarefa não duplica o efeito. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo. Operações hoje feitas direto pelo Apps Script: criar pasta, salvar arquivo, mover arquivo (moveTo), enviar e-mail, gerar documento por modelo. |
| Consumidores | int_tarefas, adaptador. |
| Atualização | Só por migration (natureza DADOS_REFERENCIA), junto com a versão do adaptador. |
| Exclusão | Nunca. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | int_cliente_tipos (tipo_codigo), int_tarefas (tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | SERVICO.OBJETO.ACAO (ex.: DRIVE.ARQUIVO.MOVER). |
| `descricao` | TEXT | não |  |  | N0 | O que a tarefa faz. |
| `idempotencia` | TEXT | não |  |  | N0 | Como o adaptador evita efeito duplicado ao repetir a tarefa. |
| `max_tentativas` | INTEGER | não |  |  | N0 | Tentativas antes de FALHA_DEFINITIVA. |
| `reserva_segundos` | INTEGER | não |  |  | N0 | Tempo da reserva; vencida, a tarefa volta para a fila. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceita tarefa nova. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 5 AND 60 AND codigo GLOB '?*.?*.?*' AND codigo NOT GLOB '*[^A-Z0-9_.]*'`
- `descricao`: `length(descricao) BETWEEN 10 AND 500`
- `idempotencia`: `length(idempotencia) BETWEEN 10 AND 500`
- `max_tentativas`: `typeof(max_tentativas) = 'integer' AND max_tentativas BETWEEN 1 AND 20`
- `reserva_segundos`: `typeof(reserva_segundos) = 'integer' AND reserva_segundos BETWEEN 30 AND 3600`
- `ativo`: `ativo IN (0, 1)`

### int_cliente_tipos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Quais tipos de tarefa cada cliente pode executar (menor privilégio também para o adaptador). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo. |
| Consumidores | Worker (reserva de tarefas). |
| Atualização | Só por migration. |
| Exclusão | Por migration. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `cliente_codigo` | TEXT | não |  | PK; FK → int_clientes.codigo | N0 | Cliente. |
| `tipo_codigo` | TEXT | não |  | PK; FK → int_tipos_tarefa.codigo | N0 | Tipo de tarefa permitido. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY (cliente_codigo, tipo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (tipo_codigo) | int_tipos_tarefa (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (cliente_codigo) | int_clientes (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `int_cliente_tipos_tipo` | não | tipo_codigo | — | Chave estrangeira. |

### int_tarefas

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Caixa de saída transacional para o Google Workspace. A tarefa nasce no mesmo batch do fato que a exige; o adaptador reserva, executa e conclui. A referência à entidade de origem é polimórfica por ser infraestrutura (exceção registrada em MODELO_LOGICO.md, seção 2.9). |
| Classe | N1 |
| Retenção | Técnica: tarefas concluídas podem ter payload_json apagado depois do prazo de guarda (A VALIDAR INSTITUCIONALMENTE, DP-11); a linha fica. |
| Origem | Novo. Substitui as gravações diretas e fracionadas do Apps Script (lições A2, A3a e A3b do Gerenciador de Diplomas). |
| Consumidores | Adaptador Apps Script, módulos que acompanham o resultado (doc, sol, col, dip), painel técnico. |
| Atualização | Só o módulo int, pelas operações INT.TAREFA.RESERVAR, INT.TAREFA.CONCLUIR, INT.TAREFA.REPROCESSAR e INT.TAREFA.CANCELAR. Os módulos criam tarefas chamando o serviço de int. |
| Exclusão | Não. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | aud_ancoras (tarefa_id), int_mensagens (tarefa_id), int_tentativas (tarefa_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID); enviado ao adaptador como chave de idempotência. |
| `tipo_codigo` | TEXT | não |  | FK → int_tipos_tarefa.codigo | N0 | O que fazer. |
| `modulo_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo que pediu; a reação dele grava o efeito da conclusão no mesmo batch (ARQUITETURA.md, seção 4, R5). |
| `entidade_tabela` | TEXT | não |  |  | N0 | Tabela da entidade que originou a tarefa. |
| `entidade_id` | TEXT | não |  |  | N1 | Chave da entidade na tabela de origem. |
| `chave_deduplicacao` | TEXT | não |  | única | N1 | Mesma intenção = mesma chave (ex.: tipo + documento + destino); impede tarefa duplicada. |
| `estado` | TEXT | não |  |  | N1 | Ciclo da tarefa (INTEGRACOES_GOOGLE.md, seção 3). |
| `payload_json` | TEXT | sim |  |  | N2 | Parâmetros da tarefa (IDs de Drive, nomes de arquivo). Sem segredo; pode conter dado pessoal (nome do arquivo). |
| `resultado_json` | TEXT | sim |  |  | N1 | Resultado devolvido (ex.: ID do arquivo criado). |
| `tentativas` | INTEGER | não | 0 |  | N1 | Tentativas já feitas. |
| `disponivel_em` | TEXT | não |  |  | N1 | A partir de quando pode ser reservada (espera crescente entre tentativas). |
| `reservada_por` | TEXT | sim |  | FK → int_clientes.codigo | N1 | Cliente que reservou. |
| `reservada_ate` | TEXT | sim |  |  | N1 | Fim da reserva; vencida, outro ciclo pode reservar. |
| `erro_codigo` | TEXT | sim |  |  | N1 | Código do último erro. |
| `erro_mensagem` | TEXT | sim |  |  | N1 | Mensagem do último erro, sem dado pessoal nem ID completo. |
| `criada_em` | TEXT | não |  |  | N1 | Criação (UTC). |
| `concluida_em` | TEXT | sim |  |  | N1 | Fim (UTC), em CONCLUIDA, FALHA_DEFINITIVA ou CANCELADA. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista (reserva e conclusão). |
| `reserva_id` | TEXT | sim |  |  | N1 acrescida em 0042_int_reserva_por_tentativa.sql | Identificador (UUID) da reserva ativa, novo a cada tentativa (I-4); NULL fora de EM_EXECUCAO. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `entidade_tabela`: `length(entidade_tabela) BETWEEN 4 AND 64 AND entidade_tabela GLOB '[a-z]*_*' AND entidade_tabela NOT GLOB '*[^a-z0-9_]*'`
- `entidade_id`: `length(entidade_id) BETWEEN 1 AND 64`
- `chave_deduplicacao`: `length(chave_deduplicacao) BETWEEN 8 AND 200`
- `estado`: `estado IN ('PENDENTE', 'EM_EXECUCAO', 'CONCLUIDA', 'FALHA_REPROCESSAVEL', 'FALHA_DEFINITIVA', 'CANCELADA')`
- `payload_json`: `payload_json IS NULL OR (json_valid(payload_json) AND length(payload_json) <= 20000)`
- `resultado_json`: `resultado_json IS NULL OR (json_valid(resultado_json) AND length(resultado_json) <= 4000)`
- `tentativas`: `typeof(tentativas) = 'integer' AND tentativas >= 0`
- `disponivel_em`: `disponivel_em GLOB '????-??-??T??:??:??.???Z'`
- `reservada_ate`: `reservada_ate IS NULL OR reservada_ate GLOB '????-??-??T??:??:??.???Z'`
- `erro_codigo`: `erro_codigo IS NULL OR (length(erro_codigo) <= 60 AND erro_codigo NOT GLOB '*[^A-Z0-9_]*')`
- `erro_mensagem`: `erro_mensagem IS NULL OR length(erro_mensagem) <= 500`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `concluida_em`: `concluida_em IS NULL OR concluida_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `reserva_id`: `reserva_id IS NULL OR (length(reserva_id) = 36 AND reserva_id NOT GLOB '*[^0-9a-f-]*' AND substr(reserva_id, 9, 1) \|\| substr(reserva_id, 14, 1) \|\| substr(reserva_id, 19, 1) \|\| substr(reserva_id, 24, 1) = '----' AND length(replace(reserva_id, '-', '')) = 32)`
- `reserva_id`: `(estado = 'EM_EXECUCAO') = (reserva_id IS NOT NULL)`
- tabela: `CHECK ((estado = 'EM_EXECUCAO') = (reservada_por IS NOT NULL AND reservada_ate IS NOT NULL))`
- tabela: `CHECK ((estado IN ('CONCLUIDA', 'FALHA_DEFINITIVA', 'CANCELADA')) = (concluida_em IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (reservada_por) | int_clientes (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (tipo_codigo) | int_tipos_tarefa (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `int_tarefas_fila` | não | estado, disponivel_em | — | Reserva: próximas tarefas pendentes ou reprocessáveis. |
| `int_tarefas_entidade` | não | entidade_tabela, entidade_id | — | Tarefas de uma entidade (acompanhamento). |
| `int_tarefas_tipo` | não | tipo_codigo | — | Chave estrangeira. |
| `int_tarefas_modulo` | não | modulo_codigo | — | Chave estrangeira. |
| `int_tarefas_cliente` | não | reservada_por | reservada_por IS NOT NULL | Chave estrangeira. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

### int_tentativas

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Histórico de cada tentativa de execução de uma tarefa, para diagnóstico e reconciliação. |
| Classe | N1 |
| Retenção | Técnica, A VALIDAR INSTITUCIONALMENTE (DP-11). |
| Origem | Novo. |
| Consumidores | Painel técnico, reconciliação. |
| Atualização | Inserção ao reservar; atualização única ao terminar. |
| Exclusão | Pela rotina de limpeza, depois do prazo de guarda. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `tarefa_id` | TEXT | não |  | FK → int_tarefas.id | N1 | Tarefa. |
| `numero` | INTEGER | não |  |  | N1 | Número da tentativa. |
| `cliente_codigo` | TEXT | não |  | FK → int_clientes.codigo | N1 | Quem executou. |
| `iniciada_em` | TEXT | não |  |  | N1 | Reserva (UTC). |
| `terminada_em` | TEXT | sim |  |  | N1 | Resposta do adaptador (UTC). |
| `resultado` | TEXT | sim |  |  | N1 | Desfecho; NULL enquanto em execução. |
| `erro_codigo` | TEXT | sim |  |  | N1 | Código do erro. |
| `erro_mensagem` | TEXT | sim |  |  | N1 | Mensagem, sem dado pessoal. |
| `reserva_id` | TEXT | sim |  |  | N1 acrescida em 0042_int_reserva_por_tentativa.sql | Identificador da reserva que abriu esta tentativa (I-4); NULL só em tentativa anterior à 0042. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `numero`: `typeof(numero) = 'integer' AND numero >= 1`
- `iniciada_em`: `iniciada_em GLOB '????-??-??T??:??:??.???Z'`
- `terminada_em`: `terminada_em IS NULL OR terminada_em GLOB '????-??-??T??:??:??.???Z'`
- `resultado`: `resultado IS NULL OR resultado IN ('SUCESSO', 'FALHA_REPROCESSAVEL', 'FALHA_DEFINITIVA', 'RESERVA_VENCIDA')`
- `erro_codigo`: `erro_codigo IS NULL OR (length(erro_codigo) <= 60 AND erro_codigo NOT GLOB '*[^A-Z0-9_]*')`
- `erro_mensagem`: `erro_mensagem IS NULL OR length(erro_mensagem) <= 500`
- `reserva_id`: `reserva_id IS NULL OR (length(reserva_id) = 36 AND reserva_id NOT GLOB '*[^0-9a-f-]*' AND substr(reserva_id, 9, 1) \|\| substr(reserva_id, 14, 1) \|\| substr(reserva_id, 19, 1) \|\| substr(reserva_id, 24, 1) = '----' AND length(replace(reserva_id, '-', '')) = 32)`
- tabela: `CHECK ((terminada_em IS NULL) = (resultado IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (cliente_codigo) | int_clientes (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (tarefa_id) | int_tarefas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `int_tentativas_tarefa` | sim | tarefa_id, numero | — | Uma linha por tentativa; chave estrangeira. |
| `int_tentativas_cliente` | não | cliente_codigo | — | Chave estrangeira. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

### int_mensagens

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Mensagens de e-mail a enviar pelo Gmail institucional (recibos, avisos de conclusão e de rejeição). O envio é uma tarefa GMAIL.MENSAGEM.ENVIAR; esta tabela guarda o conteúdo e o estado que os módulos mostram. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). Recomendação: apagar corpo e assunto depois do prazo de guarda e manter a linha. |
| Origem | Envios diretos do legado (MailApp/GmailApp): recibos dos formulários da exclusão, dos trancamentos, da habilitação e da colação 2.0; avisos dos gerenciadores de trancamento total e de habilitações (coluna E-mail Enviado e reserva "ENVIANDO…"). Texto N3 do aluno não entra no corpo (DP-28). |
| Consumidores | sol_notificacoes, dip_comunicacoes, adaptador. |
| Atualização | Só o módulo int. RASCUNHO e PRONTA podem ser editadas pelo módulo dono antes do envio; depois só o estado muda. |
| Exclusão | Não. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | ate_avisos (mensagem_id), cha_notificacoes (mensagem_id), dip_comunicacoes (mensagem_id), int_mensagem_destinatarios (mensagem_id), sol_notificacoes (mensagem_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `modulo_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo que pediu a mensagem. |
| `finalidade` | TEXT | não |  |  | N0 | Código da finalidade (ex.: COL.RECIBO, TRT.AVISO_CONCLUSAO). |
| `estado` | TEXT | não |  |  | N1 | ENVIO_INCERTO: o adaptador começou o envio e não confirmou; só a equipe decide reenviar (INT-R05). |
| `assunto` | TEXT | sim |  |  | N2 | Assunto; NULL depois do expurgo. |
| `corpo_texto` | TEXT | sim |  |  | N2 | Corpo em texto; NULL depois do expurgo. |
| `corpo_html` | TEXT | sim |  |  | N2 | Corpo em HTML (opcional). |
| `responder_para` | TEXT | sim |  |  | N1 | Endereço de resposta: NULL nos recibos, que saem como "não responder" (INT-R02); nos avisos da equipe, o endereço institucional do Serviço (INT-R07). |
| `tarefa_id` | TEXT | sim |  | FK → int_tarefas.id; única | N1 | Tarefa de envio. |
| `gmail_mensagem_id` | TEXT | sim |  |  | N1 | Identificador devolvido pelo Gmail, quando houver. |
| `criada_em` | TEXT | não |  |  | N1 | Criação (UTC). |
| `enviada_em` | TEXT | sim |  |  | N1 | Confirmação do envio (UTC). |
| `expurgada_em` | TEXT | sim |  |  | N1 | Quando o conteúdo foi apagado pelo prazo de guarda. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `finalidade`: `length(finalidade) BETWEEN 5 AND 80 AND finalidade NOT GLOB '*[^A-Z0-9_.]*'`
- `estado`: `estado IN ('RASCUNHO', 'PRONTA', 'ENVIADA', 'FALHOU', 'ENVIO_INCERTO', 'CANCELADA')`
- `assunto`: `assunto IS NULL OR length(assunto) <= 300`
- `corpo_texto`: `corpo_texto IS NULL OR length(corpo_texto) <= 20000`
- `corpo_html`: `corpo_html IS NULL OR length(corpo_html) <= 60000`
- `responder_para`: `responder_para IS NULL OR length(responder_para) <= 254`
- `gmail_mensagem_id`: `gmail_mensagem_id IS NULL OR length(gmail_mensagem_id) <= 200`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `enviada_em`: `enviada_em IS NULL OR enviada_em GLOB '????-??-??T??:??:??.???Z'`
- `expurgada_em`: `expurgada_em IS NULL OR expurgada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK ((estado = 'ENVIADA') = (enviada_em IS NOT NULL))`
- tabela: `CHECK (expurgada_em IS NULL OR (assunto IS NULL AND corpo_texto IS NULL AND corpo_html IS NULL))`
- tabela: `CHECK (estado IN ('RASCUNHO', 'CANCELADA') OR expurgada_em IS NOT NULL OR (assunto IS NOT NULL AND corpo_texto IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (tarefa_id) | int_tarefas (id) | 1:1, 0..1 | NO ACTION / NO ACTION |
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `int_mensagens_modulo` | não | modulo_codigo, estado | — | Chave estrangeira; mensagens por estado. |

Regras citadas: INT-R02, INT-R05, INT-R07. Decisões pendentes e lacunas citadas: DP-11, DP-28.

### int_mensagem_destinatarios

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Destinatários de cada mensagem, com o papel (PARA, CC, CCO) e, quando conhecida, a pessoa. |
| Classe | N2 |
| Retenção | A mesma da mensagem. |
| Origem | Novo. |
| Consumidores | Adaptador (montagem do e-mail), atendimento ("o recibo foi para qual endereço?"). |
| Atualização | Só antes do envio. |
| Exclusão | Junto com o expurgo da mensagem, se a decisão DP-11 assim definir. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `mensagem_id` | TEXT | não |  | PK; FK → int_mensagens.id | N1 | Mensagem. |
| `endereco` | TEXT | não |  | PK | N2 | Endereço do destinatário. |
| `papel` | TEXT | não |  | PK | N1 | Papel no envio. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa destinatária, quando conhecida. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `endereco`: `length(endereco) BETWEEN 6 AND 254 AND endereco = lower(endereco)`
- `papel`: `papel IN ('PARA', 'CC', 'CCO')`
- tabela: `PRIMARY KEY (mensagem_id, endereco, papel)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (mensagem_id) | int_mensagens (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `int_mensagem_destinatarios_pessoa` | não | pessoa_id | pessoa_id IS NOT NULL | Chave estrangeira; mensagens enviadas a uma pessoa. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

### int_divergencias

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Integrações |
| Módulo | int |
| Finalidade | Divergências encontradas pela reconciliação entre o banco e o Google (arquivo registrado que sumiu do Drive, pasta movida à mão, e-mail com envio incerto). Não corrige nada sozinha. |
| Classe | N1 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). |
| Origem | Novo; generaliza o diagnóstico do legado (pedidos parados há mais de 15 minutos, conferência depois de gravar). |
| Consumidores | Painel técnico, equipe responsável pelo módulo. |
| Atualização | Inserção pela reconciliação; resolução pela operação INT.DIVERGENCIA.RESOLVER. |
| Exclusão | Não. |
| Migration | 0005_int_fila_de_tarefas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `codigo` | TEXT | não |  |  | N0 | Tipo de divergência (ex.: ARQUIVO_AUSENTE, PASTA_FORA_DO_LUGAR). |
| `modulo_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo afetado. |
| `entidade_tabela` | TEXT | não |  |  | N0 | Tabela da entidade afetada. |
| `entidade_id` | TEXT | não |  |  | N1 | Chave da entidade. |
| `descricao` | TEXT | não |  |  | N1 | O que foi encontrado, sem dado pessoal. |
| `detectada_em` | TEXT | não |  |  | N1 | Detecção (UTC). |
| `estado` | TEXT | não |  |  | N1 | Situação. |
| `resolvida_em` | TEXT | sim |  |  | N1 | Resolução (UTC). |
| `resolvida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem resolveu. |
| `resolucao` | TEXT | sim |  |  | N1 | O que foi feito. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `codigo`: `length(codigo) BETWEEN 3 AND 60 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `entidade_tabela`: `length(entidade_tabela) BETWEEN 4 AND 64 AND entidade_tabela NOT GLOB '*[^a-z0-9_]*'`
- `entidade_id`: `length(entidade_id) BETWEEN 1 AND 64`
- `descricao`: `length(descricao) BETWEEN 10 AND 1000`
- `detectada_em`: `detectada_em GLOB '????-??-??T??:??:??.???Z'`
- `estado`: `estado IN ('ABERTA', 'RESOLVIDA', 'IGNORADA')`
- `resolvida_em`: `resolvida_em IS NULL OR resolvida_em GLOB '????-??-??T??:??:??.???Z'`
- `resolucao`: `resolucao IS NULL OR length(resolucao) <= 1000`
- tabela: `CHECK ((estado = 'ABERTA') = (resolvida_em IS NULL))`
- tabela: `CHECK (estado = 'ABERTA' OR (resolvida_por_pessoa_id IS NOT NULL AND resolucao IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (resolvida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `int_divergencias_abertas` | não | modulo_codigo, estado | — | Fila de divergências; chave estrangeira. |
| `int_divergencias_entidade` | não | entidade_tabela, entidade_id | — | Divergências de uma entidade. |
| `int_divergencias_resolvida_por` | não | resolvida_por_pessoa_id | resolvida_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-11.

## 06_aud.sql

Futura migration: `0006_aud_auditoria.sql`. Linhas de referência semeadas: ace_operacoes (7), ace_perfil_operacoes (4), ace_perfis (2).

### aud_eventos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Auditoria |
| Módulo | aud |
| Finalidade | Quem fez o quê, quando, por qual canal e com que resultado: toda operação de alteração, toda recusa de acesso, toda leitura de dado restrito de outra pessoa e toda manutenção. Uma linha por execução de operação. |
| Classe | N1 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). Nada é apagado automaticamente (AUD-R07). O evento não guarda nome, Nº USP nem e-mail de aluno: o id leva ao registro (ADR-B005); termos de busca só se a DP-10 os mantiver. |
| Origem | Abas EVENTOS_<ANO> das planilhas de auditoria do legado (AUDITORIA_PAINEL_SERVIDORES, AUDITORIA_ABERTURA_HABILITACOES). As planilhas antigas ficam arquivadas no Drive (recomendação de DP-12). |
| Consumidores | Leitores com perfil de aud, conferência do selo, módulos (linha do tempo de uma entidade). |
| Atualização | Só inserção, sempre pelo Worker, no mesmo batch da operação (AUD-R01, AUD-R02). Nenhuma atualização. |
| Exclusão | Nunca (gatilho aud_eventos_sem_exclusao). |
| Migration | 0006_aud_auditoria.sql (proposta) |
| Referenciada por | ate_movimentos (evento_seq), aud_alteracoes (evento_seq), aud_eventos (causa_execucao_id), aud_selos (evento_seq), cha_classificacoes (evento_seq), cha_eventos (evento_seq), dip_encaminhamentos (execucao_id), gh_envios (execucao_id), rc_revisoes (execucao_id), sol_eventos (execucao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `seq` | INTEGER | não |  | PK | N1 | Número sequencial do evento (base do selo encadeado). |
| `execucao_id` | TEXT | não |  | única | N1 | UUID da execução: a chave de repetição enviada pela página e conferida pelo Worker, ou gerada por ele; liga as linhas do batch e torna a execução idempotente (INTEGRIDADE_E_CONCORRENCIA.md, seção 3). |
| `ocorrido_em` | TEXT | não |  |  | N1 | Instante da operação no servidor (UTC). |
| `operacao_codigo` | TEXT | não |  | FK → ace_operacoes.codigo | N0 | Operação executada (MODULO.OBJETO.ACAO). |
| `resultado` | TEXT | não |  |  | N1 | Como no legado: RECUSADO (validação), CONFLITO (alguém mudou antes), NEGADO (sem permissão); FALHA = erro do sistema. |
| `motivo_codigo` | TEXT | sim |  |  | N1 | Código do motivo de recusa ou falha (ex.: VERSAO_DESATUALIZADA, PRAZO_ENCERRADO). |
| `ator_identidade_id` | TEXT | sim |  | FK → ace_identidades.id | N1 | Conta que agiu; NULL = rotina do sistema ou migração. |
| `ator_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa por trás da conta no momento do evento. |
| `perfil_codigo` | TEXT | sim |  |  | N1 | Perfil usado (o legado registra o perfil em cada linha). |
| `sessao_id` | TEXT | sim |  | FK → ace_sessoes.id | N1 | Sessão da requisição. |
| `canal` | TEXT | não |  |  | N1 | Por onde veio. MANUTENCAO = intervenção registrada pelo procedimento de manutenção direta (GOVERNANCA.md, seção 6). REACAO = reação depois do batch de um fato de outro módulo (ARQUITETURA.md, seção 4, R5). |
| `causa_execucao_id` | TEXT | sim |  | FK → aud_eventos.execucao_id | N1 | Execução do fato que provocou esta reação; só no canal REACAO (INTEGRIDADE_E_CONCORRENCIA.md, seção 3.1). |
| `entidade_tabela` | TEXT | sim |  |  | N0 | Tabela da entidade principal afetada ou lida. |
| `entidade_id` | TEXT | sim |  |  | N1 | Chave da entidade. |
| `impressao_conteudo` | TEXT | sim |  |  | N1 | Impressão digital do conteúdo pedido nesta execução (HMAC-SHA-256 do conteúdo canônico, I-1), copiada da marca. Repetir a execução com outra impressão é recusado (CONTEUDO_DIVERGENTE), sem devolver o resultado registrado. |
| `detalhe_json` | TEXT | sim |  |  | N1 | Detalhes estruturados sem dado pessoal (contagens, códigos, versão anterior). Termos de busca só se a decisão DP-10 confirmar. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- `ocorrido_em`: `ocorrido_em GLOB '????-??-??T??:??:??.???Z'`
- `resultado`: `resultado IN ('SUCESSO', 'RECUSADO', 'CONFLITO', 'NEGADO', 'FALHA')`
- `motivo_codigo`: `motivo_codigo IS NULL OR (length(motivo_codigo) <= 60 AND motivo_codigo NOT GLOB '*[^A-Z0-9_]*')`
- `perfil_codigo`: `perfil_codigo IS NULL OR length(perfil_codigo) <= 40`
- `canal`: `canal IN ('API', 'ADAPTADOR', 'ROTINA_AGENDADA', 'MIGRACAO', 'MANUTENCAO', 'REACAO')`
- `entidade_tabela`: `entidade_tabela IS NULL OR (length(entidade_tabela) BETWEEN 4 AND 64 AND entidade_tabela NOT GLOB '*[^a-z0-9_]*')`
- `entidade_id`: `entidade_id IS NULL OR length(entidade_id) BETWEEN 1 AND 64`
- `impressao_conteudo`: `impressao_conteudo IS NULL OR (length(impressao_conteudo) = 64 AND impressao_conteudo NOT GLOB '*[^0-9a-f]*')`
- `detalhe_json`: `detalhe_json IS NULL OR (json_valid(detalhe_json) AND length(detalhe_json) <= 4000)`
- tabela: `CHECK ((entidade_tabela IS NULL) = (entidade_id IS NULL))`
- tabela: `CHECK (ator_identidade_id IS NOT NULL OR canal IN ('ROTINA_AGENDADA', 'MIGRACAO', 'MANUTENCAO', 'ADAPTADOR', 'REACAO'))`
- tabela: `CHECK ((canal = 'REACAO') = (causa_execucao_id IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (causa_execucao_id) | aud_eventos (execucao_id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (sessao_id) | ace_sessoes (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (ator_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (ator_identidade_id) | ace_identidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (operacao_codigo) | ace_operacoes (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `aud_eventos_entidade` | não | entidade_tabela, entidade_id | — | Linha do tempo de um registro. |
| `aud_eventos_ator` | não | ator_pessoa_id, ocorrido_em | — | O que uma pessoa fez; chave estrangeira. |
| `aud_eventos_ocorrido` | não | ocorrido_em | — | Consulta por período e consolidação diária. |
| `aud_eventos_operacao` | não | operacao_codigo, ocorrido_em | — | Chave estrangeira; relatórios por operação (ex.: leituras de dado restrito). |
| `aud_eventos_identidade` | não | ator_identidade_id, seq | ator_identidade_id IS NOT NULL | Chave estrangeira; o que uma conta fez (investigação de conta comprometida). |
| `aud_eventos_sessao` | não | sessao_id | sessao_id IS NOT NULL | Chave estrangeira; eventos de uma sessão. |
| `aud_eventos_causa` | não | causa_execucao_id | causa_execucao_id IS NOT NULL | Chave estrangeira; reações provocadas por uma execução. |

Regras citadas: AUD-R01, AUD-R02, AUD-R07. Decisões pendentes e lacunas citadas: DP-10, DP-11, DP-12.

### aud_alteracoes

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Auditoria |
| Módulo | aud |
| Finalidade | Antes e depois de cada campo alterado por um evento. Valor de campo N3 nunca é copiado; campo estruturado de identificação de aluno (nome, Nº USP, e-mail) também não, como no legado para esses campos (AUD-R04): fica só a marca de que mudou. Texto livre é a DP-21. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). O expurgo apaga os valores e preenche expurgado_em; a linha e o evento ficam. |
| Origem | Abas ALTERACOES_<ANO> do legado (antes e depois de cada campo). Texto de observações antes e depois é gravado por decisão de 22/10/2026 para Habilitações (AUD-R05); a extensão aos demais módulos é a decisão DP-21. |
| Consumidores | Leitores com perfil de aud; histórico de revisões dos módulos. |
| Atualização | Só inserção no mesmo batch do evento; a única atualização permitida é o expurgo de valores. |
| Exclusão | Nunca. |
| Migration | 0006_aud_auditoria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `evento_seq` | INTEGER | não |  | FK → aud_eventos.seq | N1 | Evento a que a alteração pertence. |
| `tabela` | TEXT | não |  |  | N0 | Tabela alterada. |
| `registro_id` | TEXT | não |  |  | N1 | Chave do registro (chave composta serializada com "\|"). |
| `campo` | TEXT | não |  |  | N0 | Coluna alterada. |
| `operacao_registro` | TEXT | não |  |  | N0 | O que aconteceu com o registro. |
| `valor_anterior` | TEXT | sim |  |  | N2 | Valor antes (texto); NULL em inclusão, omitido ou expurgado. |
| `valor_novo` | TEXT | sim |  |  | N2 | Valor depois (texto); NULL em exclusão, omitido ou expurgado. |
| `valor_omitido` | INTEGER | não | 0 |  | N0 | 1 = campo N3 ou de identificação de aluno: só a marca de alteração. |
| `expurgado_em` | TEXT | sim |  |  | N1 | Quando os valores foram apagados pelo prazo de guarda. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tabela`: `length(tabela) BETWEEN 4 AND 64 AND tabela NOT GLOB '*[^a-z0-9_]*'`
- `registro_id`: `length(registro_id) BETWEEN 1 AND 120`
- `campo`: `length(campo) BETWEEN 1 AND 64 AND campo NOT GLOB '*[^a-z0-9_]*'`
- `operacao_registro`: `operacao_registro IN ('INCLUSAO', 'ALTERACAO', 'EXCLUSAO')`
- `valor_anterior`: `valor_anterior IS NULL OR length(valor_anterior) <= 4000`
- `valor_novo`: `valor_novo IS NULL OR length(valor_novo) <= 4000`
- `valor_omitido`: `valor_omitido IN (0, 1)`
- `expurgado_em`: `expurgado_em IS NULL OR expurgado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (valor_omitido = 0 OR (valor_anterior IS NULL AND valor_novo IS NULL))`
- tabela: `CHECK (expurgado_em IS NULL OR (valor_anterior IS NULL AND valor_novo IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (evento_seq) | aud_eventos (seq) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `aud_alteracoes_evento` | não | evento_seq | — | Chave estrangeira; alterações de um evento. |
| `aud_alteracoes_registro` | não | tabela, registro_id | — | Histórico de um registro. |

Regras citadas: AUD-R04, AUD-R05. Decisões pendentes e lacunas citadas: DP-11, DP-21.

### aud_selos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Auditoria |
| Módulo | aud |
| Finalidade | Selo encadeado dos eventos: hash SHA-256 de cada evento (com o resumo das suas alterações) somado ao hash do anterior. Calculado por rotina agendada no Worker, em ordem de seq, para não depender de função criptográfica dentro do SQL. |
| Classe | N1 |
| Retenção | Permanente enquanto existir o evento. |
| Origem | Colunas seq, hash e hash_alteracoes das abas EVENTOS do legado; verificarIntegridadeAuditoria refaz a corrente (AUD-R03). |
| Consumidores | AUD.SELO.CONFERIR, exportação de âncoras. |
| Atualização | Só inserção, pela operação AUD.SELO.GERAR. |
| Exclusão | Nunca. |
| Migration | 0006_aud_auditoria.sql (proposta) |
| Referenciada por | aud_ancoras (evento_seq) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `evento_seq` | INTEGER | não |  | PK; FK → aud_eventos.seq | N1 | Evento selado. |
| `hash_anterior` | TEXT | não |  |  | N1 | Hash do evento anterior; 64 zeros no primeiro. |
| `hash_alteracoes` | TEXT | não |  |  | N1 | Resumo das linhas de aud_alteracoes do evento, calculado antes de qualquer expurgo. |
| `hash` | TEXT | não |  | única | N1 | SHA-256(formato canônico do evento + hash_alteracoes + hash_anterior). |
| `formato` | TEXT | não |  |  | N0 | Versão do formato canônico (aud-selo/1 nesta proposta; INTEGRIDADE_E_CONCORRENCIA.md, seção 7). Formato novo não exige reconstruir a tabela. |
| `selado_em` | TEXT | não |  |  | N1 | Instante do cálculo (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `hash_anterior`: `length(hash_anterior) = 64 AND hash_anterior NOT GLOB '*[^0-9a-f]*'`
- `hash_alteracoes`: `length(hash_alteracoes) = 64 AND hash_alteracoes NOT GLOB '*[^0-9a-f]*'`
- `hash`: `length(hash) = 64 AND hash NOT GLOB '*[^0-9a-f]*'`
- `formato`: `formato GLOB 'aud-selo/[0-9]*' AND length(formato) <= 20`
- `selado_em`: `selado_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (evento_seq) | aud_eventos (seq) | 1:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: AUD-R03. Decisões pendentes e lacunas citadas: —.

### aud_ancoras

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Auditoria |
| Módulo | aud |
| Finalidade | Registro das âncoras: o hash do último evento selado copiado periodicamente para fora do banco, de modo que uma restauração do banco ou uma edição direta não consiga reescrever a corrente sem deixar rastro. Adoção depende de DP-09. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo. |
| Consumidores | AUD.SELO.CONFERIR. |
| Atualização | Inserção ao criar a tarefa de exportação; conclusão pela tarefa. |
| Exclusão | Nunca. |
| Migration | 0006_aud_auditoria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `evento_seq` | INTEGER | não |  | FK → aud_selos.evento_seq; única | N1 | Evento cujo hash foi exportado. |
| `hash` | TEXT | não |  |  | N1 | Cópia do hash exportado. |
| `tarefa_id` | TEXT | não |  | FK → int_tarefas.id; única | N1 | Tarefa AUD.ANCORA.EXPORTAR. |
| `criada_em` | TEXT | não |  |  | N1 | Criação (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `hash`: `length(hash) = 64 AND hash NOT GLOB '*[^0-9a-f]*'`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (tarefa_id) | int_tarefas (id) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (evento_seq) | aud_selos (evento_seq) | 1:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-09.

### aud_navegacao

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Auditoria |
| Módulo | aud |
| Finalidade | Eventos de uso enviados pela página (tela aberta, ajuda consultada, aparência), separados da auditoria administrativa: sem selo, com prazo de guarda próprio. Só existe se a decisão DP-10 mantiver na plataforma o "tudo é registrado" do legado. |
| Classe | N1 |
| Retenção | Curta, A VALIDAR INSTITUCIONALMENTE (DP-10, DP-11). |
| Origem | Eventos de origem "navegador" do legado (Navegação, Ajuda, Sistemas), enviados em lotes de até 50. |
| Consumidores | Consolidação de uso, melhoria da interface, aberturas da tela das secretarias no painel de auditoria da grade (GH.AUDITORIA.CONSULTAR, GH-R14). |
| Atualização | Só inserção, pela operação AUD.NAVEGACAO.REGISTRAR. A identidade vem da sessão, nunca da página (AUD-R09). |
| Exclusão | Pela rotina de limpeza, depois do prazo. |
| Migration | 0006_aud_auditoria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `recebido_em` | TEXT | não |  |  | N1 | Chegada ao servidor (UTC). |
| `ocorrido_em` | TEXT | sim |  |  | N1 | Hora informada pela página (informativa). |
| `sessao_id` | TEXT | não |  | FK → ace_sessoes.id | N1 | Sessão do envio. |
| `modulo_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo da tela. |
| `codigo` | TEXT | não |  |  | N0 | Código do evento de página (ex.: TELA.ABRIR, AJUDA.FAQ). |
| `tela` | TEXT | sim |  |  | N0 | Tela ou seção. |
| `detalhe_json` | TEXT | sim |  |  | N1 | Detalhes sem dado pessoal (largura da tela, aparência). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `recebido_em`: `recebido_em GLOB '????-??-??T??:??:??.???Z'`
- `ocorrido_em`: `ocorrido_em IS NULL OR ocorrido_em GLOB '????-??-??T??:??:??.???Z'`
- `codigo`: `length(codigo) BETWEEN 3 AND 60 AND codigo NOT GLOB '*[^A-Z0-9_.]*'`
- `tela`: `tela IS NULL OR length(tela) <= 80`
- `detalhe_json`: `detalhe_json IS NULL OR (json_valid(detalhe_json) AND length(detalhe_json) <= 1000)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (sessao_id) | ace_sessoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `aud_navegacao_sessao` | não | sessao_id | — | Chave estrangeira; eventos de uma sessão. |
| `aud_navegacao_recebido` | não | recebido_em | — | Consolidação e limpeza por data. |
| `aud_navegacao_modulo` | não | modulo_codigo | — | Chave estrangeira. |

Regras citadas: AUD-R09, GH-R14. Decisões pendentes e lacunas citadas: DP-10, DP-11.

### Gatilho aud_eventos_sem_alteracao

BEFORE UPDATE em `aud_eventos`. Imutabilidade (a confirmar no D1, pacote P1). Sem suporte a gatilhos, a garantia fica no Worker (único escritor) e na conferência do selo.

### Gatilho aud_eventos_sem_exclusao

BEFORE DELETE em `aud_eventos`. Imutabilidade (a confirmar no D1, pacote P1). Sem suporte a gatilhos, a garantia fica no Worker (único escritor) e na conferência do selo.

### Gatilho aud_selos_sem_alteracao

BEFORE UPDATE em `aud_selos`. Imutabilidade (a confirmar no D1, pacote P1). Sem suporte a gatilhos, a garantia fica no Worker (único escritor) e na conferência do selo.

### Gatilho aud_selos_sem_exclusao

BEFORE DELETE em `aud_selos`. Imutabilidade (a confirmar no D1, pacote P1). Sem suporte a gatilhos, a garantia fica no Worker (único escritor) e na conferência do selo.

### Gatilho aud_alteracoes_so_expurgo

BEFORE UPDATE em `aud_alteracoes`. Imutabilidade (a confirmar no D1, pacote P1). Sem suporte a gatilhos, a garantia fica no Worker (único escritor) e na conferência do selo.

### Gatilho aud_alteracoes_sem_exclusao

BEFORE DELETE em `aud_alteracoes`. Imutabilidade (a confirmar no D1, pacote P1). Sem suporte a gatilhos, a garantia fica no Worker (único escritor) e na conferência do selo.

## 07_doc.sql

Futura migration: `0007_doc_documentos.sql`. Linhas de referência semeadas: ace_operacoes (2), ace_perfil_operacoes (1), ace_perfis (1), doc_finalidades_pasta (3), doc_formatos (4), doc_tipo_formatos (7), doc_tipos (3).

### doc_formatos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Formatos de arquivo que a plataforma reconhece, conferidos pelo conteúdo (assinatura do arquivo), não pela extensão. Tabela de referência: módulo novo que precise de outro formato acrescenta uma linha, sem reconstruir doc_documentos. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Colação 2.0 (PDF, JPEG ou PNG conferidos pelo conteúdo); documentos gerados no Google Docs pelo Gerenciador de Diplomas. |
| Consumidores | doc_tipo_formatos, doc_documentos, conferência do envio. |
| Atualização | Migration de dados de referência, junto com o código que confere o formato novo. |
| Exclusão | Nunca; formato em desuso fica com ativo = 0. |
| Migration | 0007_doc_documentos.sql (proposta) |
| Referenciada por | doc_documentos (formato), doc_tipo_formatos (formato_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do formato. |
| `tipo_mime` | TEXT | não |  |  | N0 | Tipo MIME. |
| `descricao` | TEXT | não |  |  | N0 | Descrição. |
| `nativo_google` | INTEGER | não | 0 |  | N0 | 1 = arquivo nativo do Google, só gerado pela plataforma (nunca recebido por envio). |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceito em registro novo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 10 AND codigo NOT GLOB '*[^A-Z0-9]*'`
- `tipo_mime`: `length(tipo_mime) BETWEEN 3 AND 100 AND tipo_mime GLOB '?*/?*'`
- `descricao`: `length(descricao) BETWEEN 3 AND 200`
- `nativo_google`: `nativo_google IN (0, 1)`
- `ativo`: `ativo IN (0, 1)`

### doc_tipos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Tipos de documento aceitos e tamanho máximo (os formatos de cada tipo ficam em doc_tipo_formatos). Domínio aberto: novo tipo entra por linha. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Colação 2.0 (Tipo RG \| CERTIDAO; PDF, JPEG ou PNG pelo conteúdo, 10 MB cada); aba INFOS do Gerenciador de Diplomas, coluna A (tipos de arquivo, valores não vistos: lacuna L-04). |
| Consumidores | doc_documentos, telas de envio, adaptador (nome do arquivo). |
| Atualização | Operação DOC.TIPO.SALVAR, auditada. |
| Exclusão | Nunca; tipo em desuso fica com ativo = 0. |
| Migration | 0007_doc_documentos.sql (proposta) |
| Referenciada por | col_documentos (tipo_codigo), doc_documentos (tipo_codigo), doc_tipo_formatos (tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do tipo. |
| `nome` | TEXT | não |  |  | N0 | Nome mostrado e usado no nome do arquivo. |
| `tamanho_maximo_bytes` | INTEGER | sim |  |  | N0 | Limite por arquivo; NULL = limite geral da API. |
| `classe_conteudo` | TEXT | não |  |  | N0 | Classe do conteúdo do arquivo (documento digitalizado é N3 pela classificação do legado). |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceita envio novo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome`: `length(nome) BETWEEN 2 AND 120`
- `tamanho_maximo_bytes`: `tamanho_maximo_bytes IS NULL OR (typeof(tamanho_maximo_bytes) = 'integer' AND tamanho_maximo_bytes BETWEEN 1 AND 104857600)`
- `classe_conteudo`: `classe_conteudo IN ('N1', 'N2', 'N3')`
- `ativo`: `ativo IN (0, 1)`

Regras citadas: —. Decisões pendentes e lacunas citadas: L-04.

### doc_tipo_formatos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Formatos aceitos para cada tipo de documento (no legado, a lista "PDF, JPEG ou PNG" do formulário da colação). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Colação 2.0 (DOC-R01). |
| Consumidores | Conferência do envio (DOC.ARQUIVO.RECEBER). |
| Atualização | DOC.TIPO.SALVAR. |
| Exclusão | Sim, ao deixar de aceitar o formato para o tipo (documentos já registrados não mudam). |
| Migration | 0007_doc_documentos.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `tipo_codigo` | TEXT | não |  | PK; FK → doc_tipos.codigo | N0 | Tipo de documento. |
| `formato_codigo` | TEXT | não |  | PK; FK → doc_formatos.codigo | N0 | Formato aceito. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY (tipo_codigo, formato_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (formato_codigo) | doc_formatos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (tipo_codigo) | doc_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `doc_tipo_formatos_formato` | não | formato_codigo | — | Chave estrangeira. |

Regras citadas: DOC-R01. Decisões pendentes e lacunas citadas: —.

### doc_finalidades_pasta

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Para que serve cada pasta registrada. Tabela de referência: um módulo novo com estrutura própria de pastas (por exemplo, ofícios por órgão e ano) acrescenta a sua finalidade por linha. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Pastas do legado: pasta da pessoa ("ID da Pasta" dos cadastros), pasta provisória do pedido de colação, pastas raiz do ID_INDEX. |
| Consumidores | doc_pastas. |
| Atualização | Migration de dados de referência do módulo dono. |
| Exclusão | Nunca; finalidade em desuso fica com ativo = 0. |
| Migration | 0007_doc_documentos.sql (proposta) |
| Referenciada por | doc_pastas (finalidade) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código da finalidade. |
| `descricao` | TEXT | não |  |  | N0 | Para que serve. |
| `modulo_codigo` | TEXT | sim |  | FK → sis_modulos.codigo | N0 | Módulo dono das pastas desta finalidade; NULL = uso comum. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não recebe pasta nova. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `descricao`: `length(descricao) BETWEEN 10 AND 300`
- `ativo`: `ativo IN (0, 1)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo) | sis_modulos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `doc_finalidades_pasta_modulo` | não | modulo_codigo | modulo_codigo IS NOT NULL | Chave estrangeira. |

### doc_pastas

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Pastas do Drive conhecidas pela plataforma: a pasta de cada pessoa (o "ID da Pasta" dos cadastros do legado) e as pastas provisórias por pedido. O ID real do Drive é dado operacional (N1), nunca vai ao Git nem ao navegador. |
| Classe | N1 |
| Retenção | A mesma dos documentos que contém. |
| Origem | Coluna "ID da Pasta" de PLANILHA_ALUNOS (preenchida pelo Gerenciador de Diplomas), PLANILHA_DOCENTES e SERVIDORES; subpasta do protocolo da colação 2.0 em PASTA_PROVISORIOS_COLACAO ("<protocolo> · <8 primeiros do Protocolo ID>", decisão de 11/11/2026). |
| Consumidores | doc_documentos, col_pedidos, adaptador (destino das tarefas). |
| Atualização | Criada pelo serviço de doc junto com a tarefa DRIVE.PASTA.CRIAR; o ID do Drive chega na conclusão da tarefa. |
| Exclusão | Não. A plataforma nunca apaga pasta (regra DOC-R04, herdada da 4.0.1 do Gerenciador de Diplomas). |
| Migration | 0007_doc_documentos.sql (proposta) |
| Referenciada por | cha_pastas (pasta_id), col_pedidos (pasta_id), doc_documentos (pasta_id), doc_pastas (pasta_superior_id), doc_pastas_solicitacoes (pasta_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `finalidade` | TEXT | não |  | FK → doc_finalidades_pasta.codigo | N1 | PESSOA: pasta da pessoa; PROVISORIA_PEDIDO: pasta de um pedido ainda sem pessoa confirmada; RAIZ: pasta configurada do ambiente; outras, do módulo dono. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Dona da pasta, quando finalidade = PESSOA. |
| `pasta_superior_id` | TEXT | sim |  | FK → doc_pastas.id | N1 | Pasta onde esta fica. |
| `nome` | TEXT | não |  |  | N2 | Nome da pasta no Drive (pode conter nome e Nº USP, como no legado). |
| `drive_pasta_id` | TEXT | sim |  | única | N1 | ID da pasta no Drive; NULL até a tarefa de criação concluir. |
| `estado` | TEXT | não |  |  | N1 | INDISPONIVEL: a reconciliação não achou a pasta. |
| `criada_em` | TEXT | não |  |  | N1 | Registro (UTC). |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `pasta_superior_id`: `pasta_superior_id IS NULL OR pasta_superior_id <> id`
- `nome`: `length(nome) BETWEEN 1 AND 200`
- `drive_pasta_id`: `drive_pasta_id IS NULL OR length(drive_pasta_id) BETWEEN 10 AND 200`
- `estado`: `estado IN ('AGUARDANDO_CRIACAO', 'NO_DRIVE', 'INDISPONIVEL')`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK ((finalidade = 'PESSOA') = (pessoa_id IS NOT NULL))`
- tabela: `CHECK ((estado = 'AGUARDANDO_CRIACAO') = (drive_pasta_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pasta_superior_id) | doc_pastas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (finalidade) | doc_finalidades_pasta (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `doc_pastas_pessoa` | sim | pessoa_id | finalidade = 'PESSOA' | Uma pasta por pessoa, compartilhada entre colações (DIP-R03). |
| `doc_pastas_superior` | não | pasta_superior_id | — | Chave estrangeira. |
| `doc_pastas_finalidade` | não | finalidade | — | Chave estrangeira. |

Regras citadas: DOC-R04. Decisões pendentes e lacunas citadas: —.

### doc_documentos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Registro de cada arquivo recebido ou gerado: tipo, dono, formato, tamanho, SHA-256, onde está no Drive e em que estado de transferência. Arquivo nunca é sobrescrito, renomeado nem enviado à lixeira pela plataforma; substituição cria registro novo que aponta para o anterior. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11), inclusive a custódia de documentos civis. |
| Origem | Aba DOCUMENTOS de PEDIDOS_COLACAO (Documento ID, Tipo, ID do arquivo, Origem, Documento de origem, SHA-256, Tamanho, Formato, Situação, Registrado em); arquivos da pasta do aluno usados pelo Gerenciador de Diplomas. |
| Consumidores | col_documentos, dip_processo_documentos, dip_analises_historico, adaptador. |
| Atualização | Só o módulo doc: registro no envio, conclusão da transferência, conferência pela equipe, mudança de pasta (tarefa DRIVE.ARQUIVO.MOVER). |
| Exclusão | Não (DOC-R04 e INT-R06). |
| Migration | 0007_doc_documentos.sql (proposta) |
| Referenciada por | cha_internos_documentos (documento_id), cha_mensagem_documentos (documento_id), col_documentos (documento_id), dip_analises_historico (documento_id), dip_processo_documentos (documento_id), doc_bilhetes (documento_id), doc_documentos (substitui_documento_id), doc_leituras (documento_id), doc_solicitacao_documentos (documento_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `tipo_codigo` | TEXT | não |  | FK → doc_tipos.codigo | N0 | Tipo do documento. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Titular; NULL enquanto o pedido de origem não tem pessoa confirmada. |
| `origem` | TEXT | não |  |  | N1 | Quem trouxe o arquivo. |
| `nome_arquivo` | TEXT | não |  |  | N2 | Nome do arquivo no Drive (padrão do módulo; pode conter nome do titular). |
| `formato` | TEXT | não |  | FK → doc_formatos.codigo | N0 | Formato conferido pelo conteúdo (GDOC = documento gerado no Google Docs). |
| `tamanho_bytes` | INTEGER | sim |  |  | N1 | Tamanho; NULL em documento gerado. |
| `sha256` | TEXT | sim |  |  | N1 | Resumo do conteúdo recebido; NULL em documento gerado. |
| `estado` | TEXT | não |  |  | N1 | INDISPONIVEL: a reconciliação não achou o arquivo (nunca apagado pela plataforma). |
| `armazenamento_temporario_ref` | TEXT | sim |  |  | N1 | Onde o arquivo espera a transferência (depende de DP-08); NULL depois da transferência. |
| `drive_arquivo_id` | TEXT | sim |  | única | N1 | ID do arquivo no Drive; o mesmo ID acompanha o arquivo quando ele é movido (moveTo). |
| `pasta_id` | TEXT | sim |  | FK → doc_pastas.id | N1 | Pasta atual (provisória do pedido ou da pessoa). |
| `substitui_documento_id` | TEXT | sim |  | FK → doc_documentos.id | N1 | Documento anterior do mesmo tipo que este substitui (o anterior continua registrado). |
| `recebido_em` | TEXT | não |  |  | N1 | Registro (UTC). |
| `transferido_em` | TEXT | sim |  |  | N1 | Chegada ao Drive (UTC). |
| `conferido_em` | TEXT | sim |  |  | N1 | Conferência pela equipe (UTC). |
| `conferido_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem conferiu. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `origem`: `origem IN ('ENVIO_TITULAR', 'ENVIO_EQUIPE', 'GERADO', 'MIGRACAO')`
- `nome_arquivo`: `length(nome_arquivo) BETWEEN 1 AND 255`
- `tamanho_bytes`: `tamanho_bytes IS NULL OR (typeof(tamanho_bytes) = 'integer' AND tamanho_bytes > 0)`
- `sha256`: `sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')`
- `estado`: `estado IN ('AGUARDANDO_TRANSFERENCIA', 'NO_DRIVE', 'FALHA_TRANSFERENCIA', 'INDISPONIVEL')`
- `armazenamento_temporario_ref`: `armazenamento_temporario_ref IS NULL OR length(armazenamento_temporario_ref) <= 300`
- `drive_arquivo_id`: `drive_arquivo_id IS NULL OR length(drive_arquivo_id) BETWEEN 10 AND 200`
- `substitui_documento_id`: `substitui_documento_id IS NULL OR substitui_documento_id <> id`
- `recebido_em`: `recebido_em GLOB '????-??-??T??:??:??.???Z'`
- `transferido_em`: `transferido_em IS NULL OR transferido_em GLOB '????-??-??T??:??:??.???Z'`
- `conferido_em`: `conferido_em IS NULL OR conferido_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK ((estado = 'NO_DRIVE') = (drive_arquivo_id IS NOT NULL AND transferido_em IS NOT NULL) OR estado = 'INDISPONIVEL')`
- tabela: `CHECK (estado <> 'AGUARDANDO_TRANSFERENCIA' OR armazenamento_temporario_ref IS NOT NULL OR origem IN ('GERADO', 'MIGRACAO'))`
- tabela: `CHECK ((conferido_em IS NULL) = (conferido_por_pessoa_id IS NULL))`
- tabela: `CHECK (origem NOT IN ('ENVIO_TITULAR', 'ENVIO_EQUIPE') OR (sha256 IS NOT NULL AND tamanho_bytes IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (conferido_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (substitui_documento_id) | doc_documentos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pasta_id) | doc_pastas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (formato) | doc_formatos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (tipo_codigo) | doc_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `doc_documentos_pessoa` | não | pessoa_id, tipo_codigo | — | Documentos de uma pessoa por tipo; chave estrangeira. |
| `doc_documentos_tipo` | não | tipo_codigo | — | Chave estrangeira. |
| `doc_documentos_formato` | não | formato | — | Chave estrangeira. |
| `doc_documentos_pasta` | não | pasta_id | — | Chave estrangeira; conteúdo de uma pasta. |
| `doc_documentos_estado` | não | estado | estado <> 'NO_DRIVE' | Fila de transferência e reconciliação. |
| `doc_documentos_substitui` | não | substitui_documento_id | substitui_documento_id IS NOT NULL | Chave estrangeira; cadeia de substituições. |
| `doc_documentos_conferido_por` | não | conferido_por_pessoa_id | conferido_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `doc_documentos_sha256` | não | sha256 | sha256 IS NOT NULL | Mesmo conteúdo enviado de novo (reaproveitamento dentro do pedido). |

Regras citadas: DOC-R04, INT-R06. Decisões pendentes e lacunas citadas: DP-08, DP-11.

## 08_sol.sql

Futura migration: `0008_sol_nucleo_solicitacoes.sql`. Linhas de referência semeadas: ace_operacoes (5), ace_perfil_operacoes (3), ace_perfis (1), sol_campos_texto (3), sol_motivos_identificacao (9), sol_tipos_evento (12).

### sol_tipos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Tipos de solicitação, cada um de um módulo de domínio, com as escolhas que variam por tipo: prefixo de protocolo e se aceita pedido com identificação pendente. O prazo do tipo é o do serviço do seu módulo (ins_servicos.modulo_codigo, INS-R06), que é dado de cada ambiente e por isso não é coluna deste catálogo (ADR-B009). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Formulários do legado (um por tipo). O único protocolo existente é o da colação (PCG). |
| Consumidores | sol_solicitacoes, sol_estados, sol_sequencias_protocolo, painel do aluno, painel da equipe. |
| Atualização | Só por migration do módulo dono do tipo. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | sol_estados (tipo_codigo), sol_sequencias_protocolo (tipo_codigo), sol_solicitacoes (tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do tipo (ex.: EXC, COL). |
| `nome` | TEXT | não |  |  | N0 | Nome do tipo. |
| `modulo_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo dono do subtipo e das transições. |
| `prefixo_protocolo` | TEXT | sim |  | única | N0 | Prefixo do número de protocolo; NULL = tipo sem protocolo (decisão DP-05). |
| `aceita_identificacao_pendente` | INTEGER | não |  |  | N0 | 1 = o pedido é protocolado mesmo sem cadastro confirmado (SOL-R02; para os tipos além da colação, decisão DP-06). |
| `descricao` | TEXT | não |  |  | N0 | O que o tipo de pedido é. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceita pedido novo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 10 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome`: `length(nome) BETWEEN 3 AND 120`
- `prefixo_protocolo`: `prefixo_protocolo IS NULL OR (length(prefixo_protocolo) = 3 AND prefixo_protocolo NOT GLOB '*[^A-Z]*')`
- `aceita_identificacao_pendente`: `aceita_identificacao_pendente IN (0, 1)`
- `descricao`: `length(descricao) BETWEEN 10 AND 1000`
- `ativo`: `ativo IN (0, 1)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sol_tipos_modulo` | não | modulo_codigo | — | Chave estrangeira. |

Regras citadas: INS-R06, SOL-R02. Decisões pendentes e lacunas citadas: DP-05, DP-06.

### sol_estados

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Estados possíveis de cada tipo de solicitação, com rótulo para a equipe, rótulo para o aluno, classe (aberta ou encerrada) e se o estado pede ação da equipe. A coluna requer_acao_equipe é o critério único de pendência (SOL-R07, DP-14), no lugar dos contadores por posição do legado. |
| Classe | N0 |
| Retenção | Permanente; estado em desuso fica com ativo = 0. |
| Origem | Coluna Situação de cada planilha do legado ("pendente", "Concluído", "concluído") e estados da colação 2.0 (Recebimento, Cadastro, Encaminhamento). |
| Consumidores | sol_solicitacoes, sol_eventos, telas, contadores de pendência. |
| Atualização | Só por migration do módulo dono do tipo. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | sol_eventos (tipo_codigo, estado_novo_codigo), sol_eventos (tipo_codigo, estado_anterior_codigo), sol_solicitacoes (tipo_codigo, estado_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `tipo_codigo` | TEXT | não |  | PK; FK → sol_tipos.codigo | N0 | Tipo de solicitação. |
| `codigo` | TEXT | não |  | PK | N0 | Código do estado. |
| `rotulo` | TEXT | não |  |  | N0 | Rótulo para a equipe. |
| `rotulo_publico` | TEXT | não |  |  | N0 | Rótulo para o aluno (o formulário da colação nunca diz "deferido"; SOL-R01). |
| `classe` | TEXT | não |  |  | N0 | ABERTA: pedido ativo; ENCERRADA: ciclo terminado (pode ser reaberto se o módulo permitir). |
| `requer_acao_equipe` | INTEGER | não |  |  | N0 | 1 = conta como pendência da equipe. |
| `inicial` | INTEGER | não | 0 |  | N0 | 1 = estado de um pedido recém-recebido com identificação confirmada; é também o estado para onde a confirmação da identificação leva o pedido. |
| `identificacao_rejeitada` | INTEGER | não | 0 |  | N0 | 1 = estado para onde a rejeição da identificação leva o pedido. O serviço de sol escolhe pelo papel, nunca pelo código (ARQUITETURA.md, seção 4, R5); tipo sem esse estado não aceita a rejeição enquanto a DP-06 não decidir. |
| `ordem` | INTEGER | não |  |  | N0 | Ordem de exibição. |
| `descricao` | TEXT | não |  |  | N0 | Quando o pedido está neste estado. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não é mais atribuído (pode existir em pedido antigo). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `rotulo`: `length(rotulo) BETWEEN 2 AND 80`
- `rotulo_publico`: `length(rotulo_publico) BETWEEN 2 AND 120`
- `classe`: `classe IN ('ABERTA', 'ENCERRADA')`
- `requer_acao_equipe`: `requer_acao_equipe IN (0, 1)`
- `inicial`: `inicial IN (0, 1)`
- `identificacao_rejeitada`: `identificacao_rejeitada IN (0, 1)`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 1`
- `descricao`: `length(descricao) BETWEEN 10 AND 500`
- `ativo`: `ativo IN (0, 1)`
- tabela: `PRIMARY KEY (tipo_codigo, codigo)`
- tabela: `CHECK (classe = 'ABERTA' OR inicial = 0)`
- tabela: `CHECK (classe = 'ENCERRADA' OR identificacao_rejeitada = 0)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (tipo_codigo) | sol_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sol_estados_inicial` | sim | tipo_codigo | inicial = 1 | Um estado inicial por tipo. |
| `sol_estados_identificacao_rejeitada` | sim | tipo_codigo | identificacao_rejeitada = 1 | No máximo um estado de identificação rejeitada por tipo. |

Regras citadas: SOL-R01, SOL-R07. Decisões pendentes e lacunas citadas: DP-06, DP-14.

### sol_tipos_evento

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Tipos de evento da linha do tempo de uma solicitação. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba EVENTOS de PEDIDOS_COLACAO (PROTOCOLO_CRIADO, CORRECAO_INICIADA, RECEBIDO, CORRECAO_RECEBIDA, RECIBO_ENVIADO, RECIBO_FALHOU) e ações dos gerenciadores (concluir, reabrir, avisar). |
| Consumidores | sol_eventos. |
| Atualização | Só por migration. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | sol_eventos (tipo_evento_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do evento. |
| `descricao` | TEXT | não |  |  | N0 | O que aconteceu. |
| `visivel_titular_padrao` | INTEGER | não |  |  | N0 | 1 = aparece em "Meus pedidos" salvo indicação em contrário. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `descricao`: `length(descricao) BETWEEN 10 AND 300`
- `visivel_titular_padrao`: `visivel_titular_padrao IN (0, 1)`

### sol_motivos_identificacao

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Motivos de um pedido entrar com identificação pendente. O motivo nunca vai para a página nem para o recibo (SOL-R06). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Coluna "Motivo do cadastro" de PROTOCOLOS (colação 2.0). Motivos que o cadastro único torna impossíveis ficam com ativo = 0, só para pedidos migrados. |
| Consumidores | sol_solicitacoes, fila de identificação (módulo Pessoas). |
| Atualização | Só por migration. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | sol_solicitacoes (identificacao_motivo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do motivo. |
| `descricao` | TEXT | não |  |  | N0 | O que a equipe precisa conferir. |
| `ativo` | INTEGER | não |  |  | N0 | 0 = só aparece em pedido migrado do legado. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `descricao`: `length(descricao) BETWEEN 10 AND 300`
- `ativo`: `ativo IN (0, 1)`

Regras citadas: SOL-R06. Decisões pendentes e lacunas citadas: —.

### sol_sequencias_protocolo

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Último número de protocolo usado por tipo e semestre. Gera PCG-AAAAS-NNNNN sem depender de RETURNING: o batch incrementa o contador e insere o pedido lendo o contador (INTEGRIDADE_E_CONCORRENCIA.md, seção 5). Número nunca é reaproveitado. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Protocolo da colação 2.0 (COL-R01). |
| Consumidores | Serviço de sol (criação de pedido). |
| Atualização | Só incremento, no mesmo batch da criação do pedido. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `tipo_codigo` | TEXT | não |  | PK; FK → sol_tipos.codigo | N0 | Tipo. |
| `periodo_chave` | TEXT | não |  | PK | N0 | Semestre AAAAS do protocolo (na colação, o semestre da colação). |
| `ultimo_numero` | INTEGER | não |  |  | N0 | Último número emitido; o próximo é este + 1. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `periodo_chave`: `length(periodo_chave) = 5 AND periodo_chave NOT GLOB '*[^0-9]*'`
- `ultimo_numero`: `typeof(ultimo_numero) = 'integer' AND ultimo_numero BETWEEN 0 AND 99999`
- tabela: `PRIMARY KEY (tipo_codigo, periodo_chave)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (tipo_codigo) | sol_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: COL-R01. Decisões pendentes e lacunas citadas: —.

### sol_solicitacoes

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Supertipo de todo pedido: protocolo, chave de envio (idempotência), conta que enviou, pessoa solicitante quando confirmada, dados declarados enquanto a identificação está pendente, semestre, janela, instante de recebimento (usado no prazo) e estado atual. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). |
| Origem | Uma linha por pedido de cada planilha de respostas do legado (Exclusão: uma linha por disciplina com o mesmo Pedido ID, agrupadas na migração); PROTOCOLOS da colação 2.0. |
| Consumidores | Subtipos dos módulos, Meus pedidos, filas da equipe, contadores de pendência, fila de identificação (Pessoas). |
| Atualização | Criação pelo serviço de sol a pedido do módulo; estado mudado só pelo módulo dono do tipo, por operação auditada, com evento em sol_eventos no mesmo batch. Enquanto a identificação está pendente, a correção do módulo do tipo atualiza os dados informados (nome, Nº USP, ano de ingresso) pelo serviço de sol, e a versão sobe. |
| Exclusão | Não. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | busp_pedidos (solicitacao_id, tipo_codigo), col_pedidos (solicitacao_id, tipo_codigo), doc_pastas_solicitacoes (solicitacao_id), doc_solicitacao_documentos (solicitacao_id), exc_pedidos (solicitacao_id, tipo_codigo), hab_pedidos (solicitacao_id, tipo_codigo), mix_pedidos (solicitacao_id, tipo_codigo), sol_decisoes_identificacao (solicitacao_id), sol_eventos (solicitacao_id, tipo_codigo), sol_notas (solicitacao_id), sol_notificacoes (solicitacao_id), sol_textos_restritos (solicitacao_id), trp_pedidos (solicitacao_id, tipo_codigo), trt_pedidos (solicitacao_id, tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). Nos tipos com Registro ID no legado, é o próprio Registro ID. |
| `tipo_codigo` | TEXT | não |  | FK → sol_estados.tipo_codigo, sol_tipos.codigo | N0 | Tipo do pedido. |
| `protocolo` | TEXT | sim |  | única | N2 | Número mostrado ao aluno (PCG-AAAAS-NNNNN); NULL nos tipos sem protocolo. |
| `chave_envio` | TEXT | não |  | única | N1 | Chave sorteada pela página para o envio; a mesma chave devolve o mesmo pedido (SOL-R03). Pedido migrado recebe chave derivada da linha de origem. |
| `envio_impressao` | TEXT | sim |  |  | N1 | Impressão digital do conteúdo enviado com a chave de envio (HMAC-SHA-256, I-1). Reenvio com a mesma chave e a mesma impressão devolve o pedido registrado; com outra, é recusado (CHAVE_ENVIO_DIVERGENTE). NULL nos pedidos migrados do legado. |
| `origem` | TEXT | não |  |  | N1 | PORTAL: enviado na plataforma; MIGRACAO: veio de planilha do legado. |
| `identidade_id` | TEXT | sim |  | FK → ace_identidades.id | N1 | Conta que enviou; NULL só em pedido migrado. |
| `email_envio` | TEXT | não |  |  | N2 | E-mail da sessão no envio (o "Endereço de e-mail" do legado). |
| `solicitante_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa solicitante; NULL enquanto a identificação está pendente. |
| `identificacao_estado` | TEXT | não |  |  | N1 | Situação da identificação (o "Cadastro" da colação 2.0). |
| `identificacao_motivo_codigo` | TEXT | sim |  | FK → sol_motivos_identificacao.codigo | N1 | Por que está pendente; nunca exibido ao aluno. |
| `pessoa_provavel_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa a que a conta está vinculada quando o pedido fica pendente por DIVERGENCIA_APONTADA ou CADASTRO_INCOMPLETO. Nunca vale como solicitante nem é mostrada a outra conta. |
| `nome_informado` | TEXT | sim |  |  | N2 | Nome digitado quando não há cadastro confirmado. |
| `numero_usp_informado` | TEXT | sim |  |  | N2 | Nº USP digitado ou declarado. |
| `ingresso_ano_informado` | INTEGER | sim |  |  | N2 | Ano de ingresso declarado enquanto a identificação não está confirmada, nos tipos que perguntam (colação, COL-R08; habilitação). É dado da identificação, como o nome e o Nº USP informados: a fila do módulo Pessoas o lê daqui, sem ler o módulo do tipo (ARQUITETURA.md, seção 4, R5). |
| `periodo_letivo_id` | TEXT | sim |  | FK → ins_periodos_letivos.id | N0 | Semestre de referência do pedido. |
| `janela_id` | TEXT | sim |  | FK → ins_janelas.id | N0 | Janela em que o pedido foi aceito; NULL em serviço contínuo e em pedido migrado sem janela conhecida. |
| `recebido_em` | TEXT | não |  |  | N1 | Instante do servidor no recebimento (prazo conferido uma vez com ele, SOL-R04); nunca reescrito. |
| `estado_codigo` | TEXT | não |  | FK → sol_estados.codigo | N1 | Estado atual (chave composta com o tipo). |
| `estado_alterado_em` | TEXT | não |  |  | N1 | Última mudança de estado (UTC). |
| `encerrado_em` | TEXT | sim |  |  | N1 | Último encerramento; NULL enquanto aberto. O histórico de encerramentos fica em sol_eventos. |
| `declaracao_versao` | TEXT | sim |  |  | N0 | Versão do texto de ciência aceito (o texto muda por semestre no trancamento parcial). |
| `declaracao_aceita_em` | TEXT | sim |  |  | N1 | Aceite da declaração (UTC). |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `protocolo`: `protocolo IS NULL OR (length(protocolo) = 15 AND protocolo GLOB '???-?????-?????' AND protocolo NOT GLOB '*[^A-Z0-9-]*')`
- `chave_envio`: `length(chave_envio) BETWEEN 8 AND 64`
- `envio_impressao`: `envio_impressao IS NULL OR (length(envio_impressao) = 64 AND envio_impressao NOT GLOB '*[^0-9a-f]*')`
- `origem`: `origem IN ('PORTAL', 'MIGRACAO')`
- `email_envio`: `length(email_envio) BETWEEN 6 AND 254 AND email_envio = lower(email_envio)`
- `identificacao_estado`: `identificacao_estado IN ('CONFIRMADA', 'PENDENTE', 'REJEITADA')`
- `nome_informado`: `nome_informado IS NULL OR length(nome_informado) BETWEEN 1 AND 500`
- `numero_usp_informado`: `numero_usp_informado IS NULL OR (length(numero_usp_informado) BETWEEN 1 AND 15 AND numero_usp_informado NOT GLOB '*[^0-9]*')`
- `ingresso_ano_informado`: `ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)`
- `recebido_em`: `recebido_em GLOB '????-??-??T??:??:??.???Z'`
- `estado_alterado_em`: `estado_alterado_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrado_em`: `encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'`
- `declaracao_versao`: `declaracao_versao IS NULL OR length(declaracao_versao) BETWEEN 3 AND 60`
- `declaracao_aceita_em`: `declaracao_aceita_em IS NULL OR declaracao_aceita_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `UNIQUE (id, tipo_codigo)`
- tabela: `FOREIGN KEY (tipo_codigo, estado_codigo) REFERENCES sol_estados (tipo_codigo, codigo)`
- tabela: `CHECK ((identificacao_estado = 'CONFIRMADA') = (solicitante_pessoa_id IS NOT NULL) OR identificacao_estado = 'REJEITADA')`
- tabela: `CHECK ((identificacao_estado = 'PENDENTE') = (identificacao_motivo_codigo IS NOT NULL))`
- tabela: `CHECK (pessoa_provavel_id IS NULL OR identificacao_estado = 'PENDENTE')`
- tabela: `CHECK (identificacao_estado <> 'PENDENTE' OR nome_informado IS NOT NULL OR pessoa_provavel_id IS NOT NULL OR origem = 'MIGRACAO')`
- tabela: `CHECK ((declaracao_versao IS NULL) = (declaracao_aceita_em IS NULL))`
- tabela: `CHECK (origem = 'MIGRACAO' OR identidade_id IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (tipo_codigo, estado_codigo) | sol_estados (tipo_codigo, codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (janela_id) | ins_janelas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (periodo_letivo_id) | ins_periodos_letivos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_provavel_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (identificacao_motivo_codigo) | sol_motivos_identificacao (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitante_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (identidade_id) | ace_identidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (tipo_codigo) | sol_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sol_solicitacoes_fila` | não | tipo_codigo, estado_codigo, recebido_em | — | Filas da equipe por tipo e estado, em ordem de chegada; chave estrangeira composta. |
| `sol_solicitacoes_solicitante` | não | solicitante_pessoa_id, tipo_codigo | — | Pedidos de uma pessoa; chave estrangeira. |
| `sol_solicitacoes_identidade` | não | identidade_id, tipo_codigo | — | Meus pedidos (pela conta, inclusive pendentes); chave estrangeira. |
| `sol_solicitacoes_identificacao` | não | identificacao_estado, recebido_em | identificacao_estado = 'PENDENTE' | Fila de identificação do módulo Pessoas. |
| `sol_solicitacoes_periodo` | não | periodo_letivo_id | — | Chave estrangeira; pedidos de um semestre. |
| `sol_solicitacoes_janela` | não | janela_id | janela_id IS NOT NULL | Chave estrangeira. |
| `sol_solicitacoes_motivo` | não | identificacao_motivo_codigo | identificacao_motivo_codigo IS NOT NULL | Chave estrangeira. |
| `sol_solicitacoes_pessoa_provavel` | não | pessoa_provavel_id | pessoa_provavel_id IS NOT NULL | Chave estrangeira. |

Regras citadas: COL-R08, SOL-R03, SOL-R04. Decisões pendentes e lacunas citadas: DP-11.

### sol_eventos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Linha do tempo de negócio de cada pedido (recebido, corrigido, identificado, concluído, reaberto, aviso enviado). Diferente da auditoria: é lida pela equipe e, no que for visível, pelo aluno; a auditoria é restrita. Liga-se ao evento de auditoria pelo execucao_id. |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Aba EVENTOS de PEDIDOS_COLACAO; colunas Data de Conclusão e E-mail Enviado dos demais tipos (que guardam só o último valor). |
| Consumidores | Meus pedidos, tela do pedido na equipe, relatórios. |
| Atualização | Só inserção, no mesmo batch da mudança. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (tipo_codigo, estado_anterior_codigo), (tipo_codigo, estado_novo_codigo): sol_estados é tabela de referência cujas linhas nunca são apagadas e nenhuma consulta filtra a linha do tempo por estado; o índice só custaria uma escrita a mais em cada evento. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `solicitacao_id` | TEXT | não |  | FK → sol_solicitacoes.id | N1 | Pedido. |
| `tipo_codigo` | TEXT | não |  | FK → sol_estados.tipo_codigo, sol_solicitacoes.tipo_codigo | N0 | Tipo do pedido (repetido para a chave estrangeira composta dos estados). |
| `tipo_evento_codigo` | TEXT | não |  | FK → sol_tipos_evento.codigo | N0 | O que aconteceu. |
| `ocorrido_em` | TEXT | não |  |  | N1 | Instante (UTC). |
| `estado_anterior_codigo` | TEXT | sim |  | FK → sol_estados.codigo | N1 | Estado antes, quando o evento muda o estado. |
| `estado_novo_codigo` | TEXT | sim |  | FK → sol_estados.codigo | N1 | Estado depois. |
| `versao_solicitacao` | INTEGER | não |  |  | N1 | Versão do pedido depois do evento. |
| `ator_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem agiu (NULL = o próprio solicitante sem cadastro, rotina ou migração). |
| `execucao_id` | TEXT | sim |  | FK → aud_eventos.execucao_id | N1 | Evento de auditoria da mesma operação; NULL em histórico migrado. |
| `visivel_titular` | INTEGER | não |  |  | N0 | 1 = aparece em Meus pedidos. |
| `detalhe` | TEXT | sim |  |  | N1 | Complemento sem dado pessoal (ex.: nomes dos campos corrigidos, como no legado). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ocorrido_em`: `ocorrido_em GLOB '????-??-??T??:??:??.???Z'`
- `versao_solicitacao`: `typeof(versao_solicitacao) = 'integer' AND versao_solicitacao >= 1`
- `visivel_titular`: `visivel_titular IN (0, 1)`
- `detalhe`: `detalhe IS NULL OR length(detalhe) <= 500`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`
- tabela: `FOREIGN KEY (tipo_codigo, estado_anterior_codigo) REFERENCES sol_estados (tipo_codigo, codigo)`
- tabela: `FOREIGN KEY (tipo_codigo, estado_novo_codigo) REFERENCES sol_estados (tipo_codigo, codigo)`
- tabela: `CHECK (estado_anterior_codigo IS NULL OR estado_novo_codigo IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (tipo_codigo, estado_novo_codigo) | sol_estados (tipo_codigo, codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (tipo_codigo, estado_anterior_codigo) | sol_estados (tipo_codigo, codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (execucao_id) | aud_eventos (execucao_id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (ator_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (tipo_evento_codigo) | sol_tipos_evento (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sol_eventos_solicitacao` | não | solicitacao_id, tipo_codigo, id | — | Chave estrangeira composta; linha do tempo de um pedido (a consulta informa o tipo, que o serviço sempre conhece). |
| `sol_eventos_tipo_evento` | não | tipo_evento_codigo | — | Chave estrangeira. |
| `sol_eventos_ator` | não | ator_pessoa_id | ator_pessoa_id IS NOT NULL | Chave estrangeira. |
| `sol_eventos_execucao` | não | execucao_id | execucao_id IS NOT NULL | Chave estrangeira. |

### sol_decisoes_identificacao

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Decisões da equipe sobre pedidos com identificação pendente: vincular a pessoa existente (com ou sem troca de e-mail), criar a pessoa ou rejeitar com motivo. Mantém o histórico de decisões; a situação atual fica em sol_solicitacoes. No legado, DUPLICIDADE não é escolha da equipe: é a marcação que o Gerenciador de Pessoas grava quando, ao criar o cadastro, a releitura acha o Nº USP repetido, e o pedido volta à fila. No cadastro único essa corrida não existe (criar pessoa com Nº USP já cadastrado é recusado, PES-R01, e nada é gravado), e DUPLICIDADE só aparece em decisão migrada. |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Aba DECISOES_CADASTRO de PEDIDOS_COLACAO (Decisão APROVADO/REJEITADO/DUPLICIDADE e Ação VINCULADO/CRIADO/REJEITADO, Motivo, Quem), gravada pelo Gerenciador de Pessoas 1.5 (FILA_CADASTRO.md do legado, seções 3 a 5). |
| Consumidores | Encaminhamento da colação, Meus pedidos (motivo da rejeição, COL-R13), aviso de rejeição. |
| Atualização | Só inserção, pela operação SOL.IDENTIFICACAO.DECIDIR, conferindo a versão do pedido mostrada à equipe. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `solicitacao_id` | TEXT | não |  | FK → sol_solicitacoes.id | N1 | Pedido decidido. |
| `decisao` | TEXT | não |  |  | N1 | VINCULADA = APROVADO + VINCULADO no legado; PESSOA_CRIADA = APROVADO + CRIADO; DUPLICIDADE só em linha migrada (marcação do sistema, com o pedido de volta à fila). |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa vinculada ou criada; NULL na rejeição e na duplicidade migrada. |
| `email_anterior` | TEXT | sim |  |  | N2 | E-mail principal anterior, quando a decisão troca o e-mail (D7 do plano da colação). |
| `email_novo` | TEXT | sim |  |  | N2 | E-mail principal novo. |
| `motivo` | TEXT | sim |  |  | N2 | Motivo escrito pela equipe; obrigatório na rejeição e mostrado ao aluno. |
| `versao_solicitacao` | INTEGER | não |  |  | N1 | Versão do pedido que a equipe viu. |
| `origem` | TEXT | não |  |  | N1 | MIGRACAO = linha de DECISOES_CADASTRO do legado. |
| `decidida_em` | TEXT | não |  |  | N1 | Instante (UTC). |
| `decidida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem decidiu. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `decisao`: `decisao IN ('VINCULADA', 'PESSOA_CRIADA', 'REJEITADA', 'DUPLICIDADE')`
- `email_anterior`: `email_anterior IS NULL OR length(email_anterior) <= 254`
- `email_novo`: `email_novo IS NULL OR length(email_novo) <= 254`
- `motivo`: `motivo IS NULL OR length(motivo) BETWEEN 3 AND 300`
- `versao_solicitacao`: `typeof(versao_solicitacao) = 'integer' AND versao_solicitacao >= 1`
- `origem`: `origem IN ('EQUIPE', 'MIGRACAO')`
- `decidida_em`: `decidida_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (decisao IN ('REJEITADA', 'DUPLICIDADE') OR pessoa_id IS NOT NULL)`
- tabela: `CHECK (decisao <> 'REJEITADA' OR motivo IS NOT NULL)`
- tabela: `CHECK (decisao <> 'DUPLICIDADE' OR origem = 'MIGRACAO')`
- tabela: `CHECK ((email_anterior IS NULL) = (email_novo IS NULL))`
- tabela: `CHECK (origem = 'MIGRACAO' OR decidida_por_pessoa_id IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (decidida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitacao_id) | sol_solicitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sol_decisoes_identificacao_solicitacao` | não | solicitacao_id, decidida_em | — | Chave estrangeira; última decisão de um pedido. |
| `sol_decisoes_identificacao_pessoa` | não | pessoa_id | pessoa_id IS NOT NULL | Chave estrangeira. |
| `sol_decisoes_identificacao_autor` | não | decidida_por_pessoa_id | decidida_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: COL-R13, PES-R01. Decisões pendentes e lacunas citadas: —.

### sol_campos_texto

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Quais textos livres do aluno ficam em sol_textos_restritos. Tabela de referência para que um tipo de pedido novo acrescente o seu campo por linha, sem reconstruir a tabela dos textos. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Campos de texto livre dos formulários do legado (justificativa, observações, divergência apontada). |
| Consumidores | sol_textos_restritos, telas dos módulos. |
| Atualização | Migration de dados de referência do módulo que precisa do campo. |
| Exclusão | Nunca; campo em desuso fica com ativo = 0. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | sol_textos_restritos (campo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do campo. |
| `descricao` | TEXT | não |  |  | N0 | O que o aluno escreve nele. |
| `classe` | TEXT | não |  |  | N0 | Classe do conteúdo (texto que pode trazer saúde é N3). |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não recebe texto novo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `descricao`: `length(descricao) BETWEEN 10 AND 300`
- `classe`: `classe IN ('N2', 'N3')`
- `ativo`: `ativo IN (0, 1)`

### sol_textos_restritos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Textos livres escritos pelo aluno (justificativa, observações, divergência apontada), separados do resto do pedido porque podem conter dado sensível (saúde). Cada correção cria nova revisão; a anterior fica. |
| Classe | N3 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). |
| Origem | Justificativa (trancamentos), Observações (exclusão, coluna P; habilitação, coluna J inteira, que também traz texto da equipe e por isso migra sem separar autores; colação, Observações do Aluno), divergência apontada (colação 2.0). Até 4.000 caracteres; texto maior é recusado, não cortado (SOL-R09). |
| Consumidores | Tela do pedido na equipe (leitura sempre auditada), Meus pedidos (o próprio aluno). |
| Atualização | Só inserção de nova revisão, no envio ou na correção do aluno. |
| Exclusão | Pelo expurgo aprovado em DP-11. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id | N1 | Pedido. |
| `campo` | TEXT | não |  | PK; FK → sol_campos_texto.codigo | N0 | Qual texto. |
| `revisao` | INTEGER | não |  | PK | N1 | 1 no envio; cresce a cada correção. |
| `texto` | TEXT | não |  |  | N3 | Texto do aluno. |
| `registrado_em` | TEXT | não |  |  | N1 | Instante (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `revisao`: `typeof(revisao) = 'integer' AND revisao >= 1`
- `texto`: `length(texto) BETWEEN 1 AND 4000`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (solicitacao_id, campo, revisao)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (campo) | sol_campos_texto (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (solicitacao_id) | sol_solicitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sol_textos_restritos_campo` | não | campo | — | Chave estrangeira. |

Regras citadas: SOL-R09. Decisões pendentes e lacunas citadas: DP-11.

### sol_notas

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Notas da equipe sobre um pedido, só acrescentadas, com autor. Separa o que hoje divide a mesma célula com o aluno (coluna J da Abertura de Habilitações, HAB-R07). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Novo. A coluna J da Abertura de Habilitações, que mistura o texto do aluno e o da equipe, não vira nota: migra inteira para sol_textos_restritos (campo OBSERVACOES), a guarda mais protegida, sem tentar separar autores (HAB-R07). |
| Consumidores | Tela do pedido na equipe; Meus pedidos, só notas marcadas como visíveis. |
| Atualização | Só inserção (operação de cada módulo, ex.: HAB.NOTA.ACRESCENTAR). |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `solicitacao_id` | TEXT | não |  | FK → sol_solicitacoes.id | N1 | Pedido. |
| `texto` | TEXT | não |  |  | N2 | Texto da nota. |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem escreveu. |
| `visivel_titular` | INTEGER | não | 0 |  | N0 | 1 = o aluno vê em Meus pedidos. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `texto`: `length(texto) BETWEEN 1 AND 4000`
- `visivel_titular`: `visivel_titular IN (0, 1)`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (solicitacao_id) | sol_solicitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `sol_notas_solicitacao` | não | solicitacao_id, id | — | Chave estrangeira; notas de um pedido. |
| `sol_notas_autor` | não | autor_pessoa_id | — | Chave estrangeira. |

Regras citadas: HAB-R07. Decisões pendentes e lacunas citadas: —.

### sol_notificacoes

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Solicitações |
| Módulo | sol |
| Finalidade | Ligação entre um pedido e as mensagens enviadas sobre ele (recibo, aviso de conclusão, aviso de rejeição), com a finalidade de negócio. Substitui a coluna "E-mail Enviado" e a reserva "ENVIANDO…" do legado. |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Coluna E-mail Enviado (Trancamento Total, Abertura de Habilitações); recibo da colação 2.0. |
| Consumidores | Tela do pedido (já avisado?), regra de confirmação antes de avisar de novo (HAB-R06, TRT-R07), reenvio de recibo (INT-R04). |
| Atualização | Só inserção, junto com a criação da mensagem. |
| Exclusão | Nunca. |
| Migration | 0008_sol_nucleo_solicitacoes.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id | N1 | Pedido. |
| `mensagem_id` | TEXT | não |  | PK; FK → int_mensagens.id; única | N1 | Mensagem (pertence a um único pedido). |
| `finalidade` | TEXT | não |  |  | N0 | Para que serviu. |
| `criada_em` | TEXT | não |  |  | N1 | Instante (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `finalidade`: `finalidade IN ('RECIBO', 'AVISO_CONCLUSAO', 'AVISO_REJEICAO', 'AVISO')`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (solicitacao_id, mensagem_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (mensagem_id) | int_mensagens (id) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (solicitacao_id) | sol_solicitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: HAB-R06, INT-R04, TRT-R07. Decisões pendentes e lacunas citadas: —.

### Visão sol_vw_pendencias

Pendências da equipe por tipo e estado: o critério único (DP-14). Visões: suporte no D1 a confirmar no pacote P1 (sem suporte, a mesma consulta fica no repositório do módulo sol).

## 09_ec_catalogo_disciplinas.sql

Futura migration: `0053_ec_catalogo_disciplinas.sql`. Linhas de referência semeadas: ace_operacoes (3), ace_perfil_operacoes (3), ace_perfis (2).

### ec_cargas

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Cada carga da planilha DISCIPLINAS feita pelo operador (não confundir com a importação do relatório do Júpiter, ec_importacoes, do B10): o arquivo (só o resumo SHA-256), as contagens do plano e quando foi aplicada (EC-R20). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Operador (ImportarPessoas.ps1 -Disciplinas), depois do plano conferido pelo responsável. |
| Consumidores | Gerenciador do catálogo (última importação), ec_disciplinas, ec_historico. |
| Atualização | Só inserção, pelo operador. |
| Exclusão | Nunca. |
| Migration | 0053_ec_catalogo_disciplinas.sql (proposta) |
| Referenciada por | ec_disciplinas (importacao_id), ec_historico (importacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | UUID da carga. |
| `origem` | TEXT | não |  |  | N0 | De onde veio a carga. |
| `arquivo_sha256` | TEXT | não |  |  | N0 | Resumo do CSV exportado; o arquivo fica fora do banco e do Git. |
| `linhas` | INTEGER | não |  |  | N0 | Linhas de disciplina lidas no arquivo. |
| `novas` | INTEGER | não |  |  | N0 | Disciplinas criadas. |
| `alteradas` | INTEGER | não |  |  | N0 | Disciplinas com algum campo alterado. |
| `iguais` | INTEGER | não |  |  | N0 | Disciplinas sem mudança. |
| `recusadas` | INTEGER | não |  |  | N0 | Linhas que ficaram de fora como divergência do plano. |
| `importada_em` | TEXT | não |  |  | N0 | Quando a carga foi gravada (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*'`
- `origem`: `origem IN ('PLANILHA_DISCIPLINAS')`
- `arquivo_sha256`: `length(arquivo_sha256) = 64 AND arquivo_sha256 NOT GLOB '*[^0-9a-f]*'`
- `linhas`: `typeof(linhas) = 'integer' AND linhas >= 0`
- `novas`: `typeof(novas) = 'integer' AND novas >= 0`
- `alteradas`: `typeof(alteradas) = 'integer' AND alteradas >= 0`
- `iguais`: `typeof(iguais) = 'integer' AND iguais >= 0`
- `recusadas`: `typeof(recusadas) = 'integer' AND recusadas >= 0`
- `importada_em`: `importada_em GLOB '????-??-??T??:??:??.???Z'`

Regras citadas: EC-R20. Decisões pendentes e lacunas citadas: —.

### ec_disciplinas

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Registro único de disciplinas (do IP, do IP para outras unidades, de outras unidades para o IP e externas). Todo módulo que cita disciplina guarda disciplina_id, não o código (EC-R01). |
| Classe | N0 |
| Retenção | Permanente; disciplina nunca é apagada (Excluída e Substituída são situações). |
| Origem | Aba DISCIPLINAS da planilha DISCIPLINAS (Estrutura 1.12.0, decisões de 15/10/2026). O id "disc_" + UUID é preservado. |
| Consumidores | Formulários (EC.CATALOGO.CONSULTAR), gerenciador do catálogo; no B4/B5, exc_itens e trp_itens; no B10, ofertas, requisitos e grade. |
| Atualização | Importação pelo operador (com plano) e EC.DISCIPLINA.SALVAR (ficha e cadastro manual); a troca de código pela ficha guarda o código antigo em ec_codigos_anteriores (EC-R03). |
| Exclusão | Nunca. |
| Migration | 0053_ec_catalogo_disciplinas.sql (proposta) |
| Referenciada por | ec_ajustes_disciplina (disciplina_id), ec_ajustes_oferta (disciplina_id), ec_alteracoes_importacao (disciplina_id), ec_codigos_anteriores (disciplina_id), ec_disciplinas (substituida_por_id), ec_historico (disciplina_id), ec_ofertas (disciplina_id), ec_requisitos (requisito_disciplina_id), ec_requisitos (disciplina_id), exc_itens (disciplina_id), gh_linhas (disciplina_id), gh_turmas (disciplina_id), rc_disciplinas_regra (disciplina_id), trp_itens (disciplina_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | "disc_" + UUID, gerado uma vez, nunca muda nem é reaproveitado (EC-R01). |
| `codigo` | TEXT | não |  |  | N0 | Código em uso no Júpiter (ex.: PSA0101). Único entre as não substituídas (EC-R02). |
| `versao_jupiter` | INTEGER | sim |  |  | N0 | Versão da disciplina no Júpiter (número entre parênteses no PDF). |
| `nome` | TEXT | não |  |  | N0 | Nome no Júpiter. |
| `universo` | TEXT | não |  |  | N0 | Relação da disciplina com o IP (DICIONARIO da planilha). |
| `departamento` | TEXT | sim |  |  | N0 | Coluna departamento da planilha (PSA, PSC, PSE, PST, Interdepartamental ou Outra unidade), como texto; o vínculo com ins_unidades fica para o B10. |
| `prefixo` | TEXT | sim |  |  | N0 | Prefixo do código, como veio do Júpiter. |
| `creditos_aula` | INTEGER | sim |  |  | N0 | Créditos-aula; NULL = não informado (zero não é vazio, EC-R13). |
| `creditos_trabalho` | INTEGER | sim |  |  | N0 | Créditos-trabalho. |
| `creditos_total` | INTEGER | sim |  |  | N0 | Total de créditos, como veio do Júpiter; na ficha, aula + trabalho. |
| `ch_total` | INTEGER | sim |  |  | N0 | Horas no semestre (15 h por crédito-aula + 30 h por crédito-trabalho, EC-R05), como veio ou calculado na ficha. |
| `situacao` | TEXT | não |  |  | N0 | Situação na base (DICIONARIO da planilha). Só ATIVA aparece como disciplina em uso nos formulários (EC-R21). |
| `substituida_por_id` | TEXT | sim |  | FK → ec_disciplinas.id | N0 | Disciplina que substituiu esta (troca de código tratada como disciplina nova). |
| `link_jupiter` | TEXT | sim |  |  | N0 | Página pública da disciplina no Júpiter. |
| `origem_registro` | TEXT | sim |  |  | N0 | De onde a disciplina veio (Estrutura curricular (Júpiter), Lista de disciplinas por unidade (Júpiter), Cadastro manual). |
| `importacao_id` | TEXT | sim |  | FK → ec_cargas.id | N0 | Última carga da planilha que criou ou alterou a disciplina; NULL na disciplina só cadastrada ou alterada pela ficha. |
| `criada_em` | TEXT | não |  |  | N0 | Criação (UTC); na carga, a data de criação da planilha quando válida. |
| `criada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem criou pela ficha; NULL na importação. |
| `atualizada_em` | TEXT | não |  |  | N0 | Última alteração (UTC). |
| `atualizada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem alterou por último pela ficha; NULL na importação. |
| `versao` | INTEGER | não | 1 |  | N0 | Quem vai gravar confere se ainda é a que leu; a importação também sobe a versão. |
| `departamento_tipo` | TEXT | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Coluna departamento do legado: PSA/PSC/PSE/PST (DEPARTAMENTO), Interdepartamental ou Outra unidade. |
| `ce_estagio` | INTEGER | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Carga de estágio (horas presumidas, L-14). |
| `cp_praticas` | INTEGER | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Carga de práticas (horas presumidas, L-14). |
| `ext_extensao` | INTEGER | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Carga de extensão (horas presumidas, L-14). |
| `atpa` | INTEGER | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | ATPA (horas presumidas, L-14). |
| `semestre_oferecimento` | TEXT | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Só na disciplina do IP para outros cursos, que não tem oferta: semestre do ano informado no cadastro ("disciplina de semestre"). Na disciplina da estrutura, o semestre sai da oferta efetiva pelo período ideal, ou do ajuste da ficha (EC-R07, EC-R14). |
| `na_estrutura_atual` | INTEGER | não | 0 |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | 1 = veio na última importação do Júpiter. |
| `selecionada_para_grade` | INTEGER | não | 0 |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | "Adicionada à grade horária" (antes "Selecionada para a grade"). Só entra com semestre de oferecimento em vigor; excluir tira a marca (EC-R17). |
| `unidade_atendida_id` | TEXT | sim |  | FK → ins_unidades.id | N0 acrescida em 0055_ec_disciplinas_completas.sql | Só IP_PARA_OUTRAS: unidade para a qual é ministrada. |
| `curso_atendido` | TEXT | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Só IP_PARA_OUTRAS: curso da outra unidade (texto; cursos de outras unidades não são cadastrados). |
| `modalidade` | TEXT | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Teórica ou Prática (coluna Modalidade da grade); NULL = não informada. |
| `observacao_grade` | TEXT | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Vai para a grade das secretarias junto do nome. |
| `observacao_interna` | TEXT | sim |  |  | N1 acrescida em 0055_ec_disciplinas_completas.sql | Só para a equipe; nunca vai a secretarias nem alunos (EC-R08). |
| `ativacao_jupiter` | TEXT | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Ativação no Júpiter, no formato de origem (L-18). |
| `desativacao_jupiter` | TEXT | sim |  |  | N0 acrescida em 0055_ec_disciplinas_completas.sql | Desativação no Júpiter, no formato de origem (L-18). |
| `unidade_atendida_texto` | TEXT | sim |  |  | N0 acrescida em 0064_ec_estrutura_curricular.sql | Unidade atendida como declarada no cadastro para outros cursos; não inventa vínculo institucional. |
| `dados_jupiter` | INTEGER | não | 0 |  | N0 acrescida em 0064_ec_estrutura_curricular.sql | Origem oficial separada dos ajustes; cadastro manual permanece independente. |
| `uso_grade` | INTEGER (gerada) | sim |  |  | N0 acrescida em 0064_ec_estrutura_curricular.sql | Calculado pelo universo: só EXTERNA fica fora da grade horária (EC-R04). |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N0 acrescida em 0064_ec_estrutura_curricular.sql | Unidade da USP que oferece a disciplina (unidade_sigla do legado); NULL = não informada. |
| `departamento_id` | TEXT | sim |  | FK → ins_unidades.id | N0 acrescida em 0064_ec_estrutura_curricular.sql | Departamento, quando departamento_tipo = DEPARTAMENTO. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 41 AND id GLOB 'disc_*' AND substr(id, 6) NOT GLOB '*[^0-9a-f-]*'`
- `codigo`: `length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'`
- `versao_jupiter`: `versao_jupiter IS NULL OR (typeof(versao_jupiter) = 'integer' AND versao_jupiter >= 0)`
- `nome`: `length(nome) BETWEEN 2 AND 300`
- `universo`: `universo IN ('IP', 'IP_PARA_OUTRAS', 'OUTRA_PARA_IP', 'EXTERNA')`
- `departamento`: `departamento IS NULL OR length(departamento) BETWEEN 2 AND 60`
- `prefixo`: `prefixo IS NULL OR length(prefixo) BETWEEN 1 AND 10`
- `creditos_aula`: `creditos_aula IS NULL OR (typeof(creditos_aula) = 'integer' AND creditos_aula >= 0)`
- `creditos_trabalho`: `creditos_trabalho IS NULL OR (typeof(creditos_trabalho) = 'integer' AND creditos_trabalho >= 0)`
- `creditos_total`: `creditos_total IS NULL OR (typeof(creditos_total) = 'integer' AND creditos_total >= 0)`
- `ch_total`: `ch_total IS NULL OR (typeof(ch_total) = 'integer' AND ch_total >= 0)`
- `situacao`: `situacao IN ('ATIVA', 'FORA_DA_ESTRUTURA_ATUAL', 'EXCLUIDA', 'SUBSTITUIDA')`
- `substituida_por_id`: `substituida_por_id IS NULL OR substituida_por_id <> id`
- `link_jupiter`: `link_jupiter IS NULL OR (link_jupiter GLOB 'https://*' AND length(link_jupiter) <= 500)`
- `origem_registro`: `origem_registro IS NULL OR length(origem_registro) <= 120`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `departamento_tipo`: `departamento_tipo IS NULL OR departamento_tipo IN ('DEPARTAMENTO', 'INTERDEPARTAMENTAL', 'OUTRA_UNIDADE')`
- `ce_estagio`: `ce_estagio IS NULL OR (typeof(ce_estagio) = 'integer' AND ce_estagio >= 0)`
- `cp_praticas`: `cp_praticas IS NULL OR (typeof(cp_praticas) = 'integer' AND cp_praticas >= 0)`
- `ext_extensao`: `ext_extensao IS NULL OR (typeof(ext_extensao) = 'integer' AND ext_extensao >= 0)`
- `atpa`: `atpa IS NULL OR (typeof(atpa) = 'integer' AND atpa >= 0)`
- `semestre_oferecimento`: `semestre_oferecimento IS NULL OR (semestre_oferecimento IN ('PRIMEIRO', 'SEGUNDO', 'AMBOS') AND universo = 'IP_PARA_OUTRAS')`
- `na_estrutura_atual`: `na_estrutura_atual IN (0, 1)`
- `selecionada_para_grade`: `selecionada_para_grade IN (0, 1)`
- `unidade_atendida_id`: `unidade_atendida_id IS NULL OR universo = 'IP_PARA_OUTRAS'`
- `curso_atendido`: `curso_atendido IS NULL OR (length(curso_atendido) <= 200 AND universo = 'IP_PARA_OUTRAS')`
- `modalidade`: `modalidade IS NULL OR modalidade IN ('TEORICA', 'PRATICA')`
- `observacao_grade`: `observacao_grade IS NULL OR length(observacao_grade) <= 2000`
- `observacao_interna`: `observacao_interna IS NULL OR length(observacao_interna) <= 2000`
- `ativacao_jupiter`: `ativacao_jupiter IS NULL OR length(ativacao_jupiter) <= 20`
- `desativacao_jupiter`: `desativacao_jupiter IS NULL OR length(desativacao_jupiter) <= 20`
- `departamento_id`: `departamento_id IS NULL OR departamento_tipo = 'DEPARTAMENTO'`
- tabela: `CHECK ((situacao = 'SUBSTITUIDA') = (substituida_por_id IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (departamento_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_atendida_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (atualizada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (criada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (importacao_id) | ec_cargas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (substituida_por_id) | ec_disciplinas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_disciplinas_codigo` | sim | codigo | situacao <> 'SUBSTITUIDA' | Código único entre as não substituídas (EC-R02). |
| `ec_disciplinas_codigo_todos` | não | codigo | — | Busca pelo código, inclusive de substituídas. |
| `ec_disciplinas_substituida` | não | substituida_por_id | substituida_por_id IS NOT NULL | Chave estrangeira; cadeia de substituições. |
| `ec_disciplinas_importacao` | não | importacao_id | importacao_id IS NOT NULL | Chave estrangeira. |
| `ec_disciplinas_criada_por` | não | criada_por_pessoa_id | criada_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `ec_disciplinas_atualizada_por` | não | atualizada_por_pessoa_id | atualizada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: EC-R01, EC-R02, EC-R03, EC-R04, EC-R05, EC-R07, EC-R08, EC-R13, EC-R14, EC-R17, EC-R21. Decisões pendentes e lacunas citadas: L-14, L-18.

### ec_codigos_anteriores

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Códigos que a mesma disciplina já teve. Permite que os formulários aceitem o código antigo e o transformem no atual (EXC-R04, EC-R03). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Coluna codigos_anteriores da planilha DISCIPLINAS (lista separada por vírgula, normalizada em linhas); troca de código pela ficha. |
| Consumidores | Formulários (troca de código antigo pelo atual), busca do gerenciador. |
| Atualização | Importação pelo operador e EC.DISCIPLINA.SALVAR. |
| Exclusão | Só pela ficha, quando a equipe retira um código anterior registrado por engano (fica no histórico). |
| Migration | 0053_ec_catalogo_disciplinas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `disciplina_id` | TEXT | não |  | PK; FK → ec_disciplinas.id | N0 | Disciplina. |
| `codigo` | TEXT | não |  | PK | N0 | Código antigo. |
| `registrado_em` | TEXT | não |  |  | N0 | Quando passou a ser antigo (na carga, o instante da carga). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (disciplina_id, codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (disciplina_id) | ec_disciplinas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_codigos_anteriores_codigo` | não | codigo | — | Busca do código antigo; não é único (o mesmo código em duas disciplinas não é resolvido sozinho). |

Regras citadas: EC-R03, EXC-R04. Decisões pendentes e lacunas citadas: —.

### ec_historico

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Cada criação e cada campo alterado de uma disciplina: quando, por quem e de onde (a aba HISTORICO da planilha). Serve à conferência da ficha; a trilha formal da ficha continua em aud_eventos. |
| Classe | N0 (pessoa_id é N1) |
| Retenção | Permanente. |
| Origem | Importação pelo operador e EC.DISCIPLINA.SALVAR. |
| Consumidores | Ficha da disciplina no gerenciador. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0053_ec_catalogo_disciplinas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `disciplina_id` | TEXT | não |  | FK → ec_disciplinas.id | N0 | Disciplina. |
| `operacao` | TEXT | não |  |  | N0 | Criação ou alteração de campo. |
| `campo` | TEXT | sim |  |  | N0 | Coluna alterada; NULL na criação. |
| `valor_anterior` | TEXT | sim |  |  | N0 | Valor antes (texto). |
| `valor_novo` | TEXT | sim |  |  | N0 | Valor depois (texto). |
| `origem` | TEXT | não |  |  | N0 | De onde veio a mudança. |
| `importacao_id` | TEXT | sim |  | FK → ec_cargas.id | N0 | Carga, quando veio da importação. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem alterou pela ficha. |
| `registrado_em` | TEXT | não |  |  | N0 | Quando (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `operacao`: `operacao IN ('CRIADA', 'ALTERADA')`
- `campo`: `campo IS NULL OR (length(campo) BETWEEN 2 AND 40 AND campo NOT GLOB '*[^a-z_]*')`
- `valor_anterior`: `valor_anterior IS NULL OR length(valor_anterior) <= 2000`
- `valor_novo`: `valor_novo IS NULL OR length(valor_novo) <= 2000`
- `origem`: `origem IN ('IMPORTACAO', 'FICHA')`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK ((origem = 'IMPORTACAO') = (importacao_id IS NOT NULL))`
- tabela: `CHECK (origem = 'FICHA' OR pessoa_id IS NULL)`
- tabela: `CHECK ((operacao = 'CRIADA') = (campo IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (importacao_id) | ec_cargas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_historico_disciplina` | não | disciplina_id, id | — | Chave estrangeira; histórico da ficha. |
| `ec_historico_importacao` | não | importacao_id | importacao_id IS NOT NULL | Chave estrangeira. |
| `ec_historico_pessoa` | não | pessoa_id | pessoa_id IS NOT NULL | Chave estrangeira. |

## 09_ec_disciplinas_completas.sql

Futura migration: `0055_ec_disciplinas_completas.sql`. Linhas de referência semeadas: ins_cursos (1), ins_habilitacoes (3).

### ec_curriculos

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Currículos (estruturas curriculares) importados do Júpiter, um por habilitação e cadastro, com as cargas exigidas e a sucessão: o currículo substituído aponta o que o substituiu. |
| Classe | N0 |
| Retenção | Permanente; currículo substituído fica com vigente = 0. |
| Origem | Aba Currículos da ESTRUTURA_CURRICULAR (código de 12 dígitos = curso 5 + habilitação 4 + ano e semestre de cadastro 3, EC-R12). A coluna "Na base atual" ("Sim", ou "Não — substituído por <novo> em <data>", texto livre no legado) vira vigente, substituido_por_codigo e substituido_em. |
| Consumidores | ec_ofertas, ec_requisitos, ec_ajustes_oferta (cadeia de sucessão, EC-R14), rc_conjuntos, contagem de créditos (por rc). |
| Atualização | Só pela importação (EC.IMPORTACAO.APLICAR). |
| Exclusão | Nunca. |
| Migration | 0055_ec_disciplinas_completas.sql (proposta) |
| Referenciada por | ec_ajustes_oferta (curriculo_codigo), ec_alteracoes_importacao (curriculo_codigo), ec_curriculos (substituido_por_codigo), ec_importacao_curriculos (curriculo_codigo), ec_ofertas (curriculo_codigo), ec_requisitos (curriculo_codigo), rc_conjuntos (curriculo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do currículo no Júpiter (12 dígitos). |
| `curso_id` | TEXT | não |  | FK → ins_cursos.id | N0 | Curso (5 primeiros dígitos). |
| `habilitacao_id` | TEXT | não |  | FK → ins_habilitacoes.id | N0 | Habilitação (dígitos 6 a 9). |
| `cadastro_codigo` | TEXT (gerada) | sim |  |  | N0 | Ano e semestre de cadastro (3 últimos dígitos, "Cadastrado em"). |
| `situacao_jupiter` | TEXT | sim |  |  | N0 | Situação no Júpiter, como veio. |
| `vigente` | INTEGER | não |  |  | N0 | "Na base atual": 1 = currículo em uso; 0 = fora de uso, substituído ou não. |
| `substituido_por_codigo` | TEXT | sim |  | FK → ec_curriculos.codigo | N0 | Currículo mais novo, do mesmo curso e da mesma habilitação (conferido pela importação), que substituiu este; a oferta ajustada segue esta cadeia (EC-R14). NULL = em uso, ou fora de uso sem sucessor registrado. |
| `substituido_em` | TEXT | sim |  |  | N0 | Data da substituição. |
| `aac_horas` | INTEGER | sim |  |  | N0 | Atividades Acadêmicas Complementares exigidas (h). |
| `aac_percentual` | REAL | sim |  |  | N0 | Percentual informado ao lado da AAC. |
| `ativacao` | TEXT | sim |  |  | N0 | Ativação, no formato de origem. |
| `desativacao` | TEXT | sim |  |  | N0 | Desativação, no formato de origem. |
| `duracao_ideal` | INTEGER | sim |  |  | N0 | Duração ideal (semestres). |
| `duracao_minima` | INTEGER | sim |  |  | N0 | Duração mínima (semestres). |
| `duracao_maxima` | INTEGER | sim |  |  | N0 | Duração máxima (semestres). |
| `ch_aula_obrigatoria` | INTEGER | sim |  |  | N0 | Obrigatórias – aula (h). |
| `ch_trabalho_obrigatoria` | INTEGER | sim |  |  | N0 | Obrigatórias – trabalho (h). |
| `ch_obrigatoria` | INTEGER | sim |  |  | N0 | Obrigatórias – total (h). |
| `ch_aula_eletiva` | INTEGER | sim |  |  | N0 | Eletivas – aula (h). |
| `ch_trabalho_eletiva` | INTEGER | sim |  |  | N0 | Eletivas – trabalho (h). |
| `ch_eletiva` | INTEGER | sim |  |  | N0 | Eletivas – total (h). |
| `ch_aula_livre` | INTEGER | sim |  |  | N0 | Livres – aula (h). |
| `ch_trabalho_livre` | INTEGER | sim |  |  | N0 | Livres – trabalho (h). |
| `ch_livre` | INTEGER | sim |  |  | N0 | Livres – total (h). |
| `ch_disciplinas` | INTEGER | sim |  |  | N0 | CH em disciplinas (h). |
| `estagio_horas` | INTEGER | sim |  |  | N0 | Estágio (h). |
| `aex_apolo_horas` | INTEGER | sim |  |  | N0 | Atividades extensionistas registradas no Apolo (h). |
| `extensao_optativas_horas` | INTEGER | sim |  |  | N0 | Extensão em optativas (h). |
| `ch_disciplinas_mais_aac` | INTEGER | sim |  |  | N0 | CH disciplinas + AAC (h). |
| `extensao_total_horas` | INTEGER | sim |  |  | N0 | Extensão exigida (h). |
| `extensao_percentual` | REAL | sim |  |  | N0 | Extensão exigida (%). |
| `total_geral_horas` | INTEGER | sim |  |  | N0 | Total geral (h). |
| `informacoes_especificas` | TEXT | sim |  |  | N0 | Texto descritivo da habilitação, do relatório em PDF. |
| `atualizado_em` | TEXT | não |  |  | N0 | Última importação que mexeu no currículo (UTC). |
| `info_pdf_em` | TEXT | sim |  |  | N0 | Quando as informações do PDF foram lidas (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) = 12 AND codigo NOT GLOB '*[^0-9]*'`
- `situacao_jupiter`: `situacao_jupiter IS NULL OR length(situacao_jupiter) <= 60`
- `vigente`: `vigente IN (0, 1)`
- `substituido_em`: `substituido_em IS NULL OR substituido_em GLOB '????-??-??'`
- `aac_horas`: `aac_horas IS NULL OR (typeof(aac_horas) = 'integer' AND aac_horas >= 0)`
- `aac_percentual`: `aac_percentual IS NULL OR aac_percentual >= 0`
- `ativacao`: `ativacao IS NULL OR length(ativacao) <= 20`
- `desativacao`: `desativacao IS NULL OR length(desativacao) <= 20`
- `duracao_ideal`: `duracao_ideal IS NULL OR (typeof(duracao_ideal) = 'integer' AND duracao_ideal >= 1)`
- `duracao_minima`: `duracao_minima IS NULL OR (typeof(duracao_minima) = 'integer' AND duracao_minima >= 1)`
- `duracao_maxima`: `duracao_maxima IS NULL OR (typeof(duracao_maxima) = 'integer' AND duracao_maxima >= 1)`
- `ch_aula_obrigatoria`: `ch_aula_obrigatoria IS NULL OR ch_aula_obrigatoria >= 0`
- `ch_trabalho_obrigatoria`: `ch_trabalho_obrigatoria IS NULL OR ch_trabalho_obrigatoria >= 0`
- `ch_obrigatoria`: `ch_obrigatoria IS NULL OR ch_obrigatoria >= 0`
- `ch_aula_eletiva`: `ch_aula_eletiva IS NULL OR ch_aula_eletiva >= 0`
- `ch_trabalho_eletiva`: `ch_trabalho_eletiva IS NULL OR ch_trabalho_eletiva >= 0`
- `ch_eletiva`: `ch_eletiva IS NULL OR ch_eletiva >= 0`
- `ch_aula_livre`: `ch_aula_livre IS NULL OR ch_aula_livre >= 0`
- `ch_trabalho_livre`: `ch_trabalho_livre IS NULL OR ch_trabalho_livre >= 0`
- `ch_livre`: `ch_livre IS NULL OR ch_livre >= 0`
- `ch_disciplinas`: `ch_disciplinas IS NULL OR ch_disciplinas >= 0`
- `estagio_horas`: `estagio_horas IS NULL OR estagio_horas >= 0`
- `aex_apolo_horas`: `aex_apolo_horas IS NULL OR aex_apolo_horas >= 0`
- `extensao_optativas_horas`: `extensao_optativas_horas IS NULL OR extensao_optativas_horas >= 0`
- `ch_disciplinas_mais_aac`: `ch_disciplinas_mais_aac IS NULL OR ch_disciplinas_mais_aac >= 0`
- `extensao_total_horas`: `extensao_total_horas IS NULL OR extensao_total_horas >= 0`
- `extensao_percentual`: `extensao_percentual IS NULL OR extensao_percentual >= 0`
- `total_geral_horas`: `total_geral_horas IS NULL OR total_geral_horas >= 0`
- `informacoes_especificas`: `informacoes_especificas IS NULL OR length(informacoes_especificas) <= 20000`
- `atualizado_em`: `atualizado_em GLOB '????-??-??T??:??:??.???Z'`
- `info_pdf_em`: `info_pdf_em IS NULL OR info_pdf_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (vigente = 0 OR substituido_por_codigo IS NULL)`
- tabela: `CHECK (substituido_por_codigo IS NULL OR substituido_por_codigo <> codigo)`
- tabela: `CHECK ((substituido_por_codigo IS NULL) = (substituido_em IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (substituido_por_codigo) | ec_curriculos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (habilitacao_id) | ins_habilitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (curso_id) | ins_cursos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_curriculos_habilitacao` | não | habilitacao_id, vigente | — | Chave estrangeira; currículo vigente de uma habilitação. |
| `ec_curriculos_curso` | não | curso_id | — | Chave estrangeira. |
| `ec_curriculos_substituido` | não | substituido_por_codigo | substituido_por_codigo IS NOT NULL | Chave estrangeira; cadeia de sucessão (EC-R14). |

Regras citadas: EC-R12, EC-R14. Decisões pendentes e lacunas citadas: —.

### ec_ofertas

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Disciplina em um currículo: tipo (obrigatória, eletiva, livre) e período ideal naquela habilitação. |
| Classe | N0 |
| Retenção | Permanente (histórico do currículo). |
| Origem | Aba "Disciplinas por habilitação" da ESTRUTURA_CURRICULAR e OFERTA_HABILITACAO da base DISCIPLINAS. |
| Consumidores | Serviço da oferta efetiva de ec (tipo e semestre ideal principais, EC-R06; semestre de oferecimento, EC-R07; EC-R14), formulários. |
| Atualização | Só pela importação; correção manual fica em ec_ajustes_oferta. |
| Exclusão | Pela importação, quando o Júpiter tira a disciplina do currículo (registrada em ec_alteracoes_importacao). |
| Migration | 0055_ec_disciplinas_completas.sql (proposta) |
| Referenciada por | ec_requisitos (curriculo_codigo, disciplina_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `curriculo_codigo` | TEXT | não |  | PK; FK → ec_curriculos.codigo | N0 | Currículo. |
| `disciplina_id` | TEXT | não |  | PK; FK → ec_disciplinas.id | N0 | Disciplina. |
| `tipo` | TEXT | não |  |  | N0 | Obrigatória, Optativa eletiva ou Optativa livre nesta habilitação. |
| `periodo_ideal` | INTEGER | sim |  |  | N0 | Semestre do curso em que deve ser cursada. |
| `semestre_oferecimento` | INTEGER (gerada) | sim |  |  | N0 | Pelo período ideal: ímpar = 1º semestre, par = 2º (EC-R07). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo`: `tipo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')`
- `periodo_ideal`: `periodo_ideal IS NULL OR (typeof(periodo_ideal) = 'integer' AND periodo_ideal BETWEEN 1 AND 20)`
- tabela: `PRIMARY KEY (curriculo_codigo, disciplina_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (disciplina_id) | ec_disciplinas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (curriculo_codigo) | ec_curriculos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_ofertas_disciplina` | não | disciplina_id | — | Chave estrangeira; currículos em que a disciplina aparece. |

Regras citadas: EC-R06, EC-R07, EC-R14. Decisões pendentes e lacunas citadas: —.

### ec_requisitos

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Requisitos de cada disciplina em cada currículo. Requisitos com o mesmo grupo são alternativos ("ou"); grupos diferentes valem todos ("e") (EC-R11). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba Requisitos da ESTRUTURA_CURRICULAR. |
| Consumidores | Fichas de disciplina, formulários futuros. |
| Atualização | Só pela importação. |
| Exclusão | Pela importação. |
| Migration | 0055_ec_disciplinas_completas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `curriculo_codigo` | TEXT | não |  | FK → ec_ofertas.curriculo_codigo, ec_curriculos.codigo | N0 | Currículo. |
| `disciplina_id` | TEXT | não |  | FK → ec_ofertas.disciplina_id, ec_disciplinas.id | N0 | Disciplina que tem o requisito. |
| `requisito_codigo` | TEXT | não |  |  | N0 | Código do requisito como veio do Júpiter. |
| `requisito_disciplina_id` | TEXT | sim |  | FK → ec_disciplinas.id | N0 | Disciplina requisito, quando está na base ("Requisito na estrutura?" = Sim). |
| `tipo_requisito` | TEXT | não |  |  | N0 | Como o Júpiter chama o vínculo (ex.: Requisito, Requisito fraco). |
| `versao_requisito` | INTEGER | sim |  |  | N0 | Versão do requisito. |
| `grupo` | INTEGER | sim |  |  | N0 | Grupo de alternativas; NULL = o arquivo não informou. |
| `relacao` | TEXT | não |  |  | N0 | Único; "ou"; "e"; não informado (só CSV importado). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `requisito_codigo`: `length(requisito_codigo) BETWEEN 3 AND 12 AND requisito_codigo NOT GLOB '*[^A-Z0-9]*'`
- `tipo_requisito`: `length(tipo_requisito) BETWEEN 3 AND 60`
- `versao_requisito`: `versao_requisito IS NULL OR versao_requisito >= 0`
- `grupo`: `grupo IS NULL OR (typeof(grupo) = 'integer' AND grupo >= 0)`
- `relacao`: `relacao IN ('UNICO', 'OU', 'E', 'NAO_INFORMADO')`
- tabela: `FOREIGN KEY (curriculo_codigo, disciplina_id) REFERENCES ec_ofertas (curriculo_codigo, disciplina_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (curriculo_codigo, disciplina_id) | ec_ofertas (curriculo_codigo, disciplina_id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (requisito_disciplina_id) | ec_disciplinas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (curriculo_codigo) | ec_curriculos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_requisitos_oferta` | não | curriculo_codigo, disciplina_id | — | Chave estrangeira; requisitos de uma oferta. |
| `ec_requisitos_disciplina` | não | disciplina_id | — | Chave estrangeira. |
| `ec_requisitos_requisito` | não | requisito_disciplina_id | requisito_disciplina_id IS NOT NULL | Chave estrangeira; de quem esta disciplina é requisito. |

Regras citadas: EC-R11. Decisões pendentes e lacunas citadas: —.

## 10_ec.sql

Futura migration: `—`. Linhas de referência semeadas: nenhuma.

## 11_rc.sql

Futura migration: `0058_rc_regras_curriculares.sql`. Linhas de referência semeadas: ace_operacoes (6), ace_perfil_operacoes (11), ace_perfis (3), rc_campos_parser (15).

### rc_campos_parser

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular — Regras |
| Módulo | rc |
| Finalidade | Campos que o leitor de histórico extrai do PDF e que os requisitos numéricos e grupos podem usar (por exemplo, créditos de obrigatórias). Domínio aberto, ligado à versão do leitor. |
| Classe | N0 |
| Retenção | Permanente; campo em desuso fica com ativo = 0. |
| Origem | Aba DICIONARIO de REGRAS_CURRICULARES (domínio do campo_parser) e HistoricoConfig.gs do Gerenciador de Diplomas. |
| Consumidores | rc_requisitos_numericos, rc_grupos, leitor de histórico. |
| Atualização | Só por migration, junto com a versão do leitor que produz o campo. |
| Exclusão | Nunca. |
| Migration | 0058_rc_regras_curriculares.sql (proposta) |
| Referenciada por | rc_requisitos_numericos (campo_parser_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Nome do campo como o leitor devolve, com o caminho por pontos do legado (creditosPorTipo.eletivas.aula). |
| `rotulo` | TEXT | não |  |  | N0 | Rótulo para a equipe. |
| `descricao` | TEXT | sim |  |  | N0 | O que o campo mede. |
| `tipo_credito` | TEXT | sim |  |  | N0 | Tipo de crédito que o campo mede, quando é um dos três que compensam entre si (RC-R03); NULL para horas, médias e totais. |
| `desde_leitor` | TEXT | sim |  |  | N0 | Versão do leitor que passou a produzir o campo. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não pode ser usado em regra nova. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 60 AND codigo NOT GLOB '*[^a-zA-Z0-9_.]*'`
- `rotulo`: `length(rotulo) BETWEEN 2 AND 120`
- `descricao`: `descricao IS NULL OR length(descricao) <= 500`
- `tipo_credito`: `tipo_credito IS NULL OR tipo_credito IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')`
- `desde_leitor`: `desde_leitor IS NULL OR length(desde_leitor) <= 20`
- `ativo`: `ativo IN (0, 1)`

Regras citadas: RC-R03. Decisões pendentes e lacunas citadas: —.

### rc_conjuntos

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular — Regras |
| Módulo | rc |
| Finalidade | Conjunto de regras de integralização de uma habilitação em um currículo, com estado (RASCUNHO, ATIVO, INATIVO), vigência e critério de seleção automática. |
| Classe | N0 |
| Retenção | Permanente; conjunto nunca é apagado. |
| Origem | Aba CURRICULOS de REGRAS_CURRICULARES (ruleset_id e demais colunas). O ruleset_id do legado é preservado como id (formato a confirmar, L-12). |
| Consumidores | Contagem de créditos do aluno (só ATIVO, RC-R01), análise de histórico (DIP-R06), Painel da equipe (edição). |
| Atualização | RC.CONJUNTO.SALVAR (rascunho; conjunto ATIVO só por correção com motivo, RC-R09), RC.CONJUNTO.COPIAR, RC.CONJUNTO.ATIVAR (inativa o ATIVO do mesmo currículo, RC-R08) e RC.CONJUNTO.INATIVAR (também descarta rascunho, RC-R11), auditadas; correção de conjunto ATIVO grava revisão com cópia antes e depois (RC-R06). Carga da planilha pelo operador (RC-R12). |
| Exclusão | Nunca. |
| Migration | 0058_rc_regras_curriculares.sql (proposta) |
| Referenciada por | dip_analises_historico (conjunto_id), rc_conjuntos (copiado_de_id), rc_disciplinas_regra (conjunto_id), rc_grupos (conjunto_id), rc_requisitos_numericos (conjunto_id), rc_revisoes (conjunto_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | ruleset_id do legado (preservado) ou UUID para conjunto novo. |
| `habilitacao_id` | TEXT | não |  | FK → ins_habilitacoes.id | N0 | Habilitação (curso_codigo e habilitacao_codigo do legado). |
| `curriculo_codigo` | TEXT | sim |  | FK → ec_curriculos.codigo | N0 | Currículo (estrutura_curricular do legado; a migração confere que é o código de 12 dígitos, L-12). |
| `versao_regras` | TEXT | sim |  |  | N0 | Coluna versao do legado (versão do conjunto, texto livre). |
| `vigencia_inicio` | TEXT | sim |  |  | N0 | Início da vigência. |
| `vigencia_fim` | TEXT | sim |  |  | N0 | Fim da vigência. |
| `estado` | TEXT | não |  |  | N0 | status do legado. |
| `selecao_automatica` | INTEGER | não |  |  | N0 | SIM/NAO do legado. |
| `criterio_selecao` | TEXT | sim |  |  | N0 | Critério de seleção, como no legado. |
| `semestres_minimos` | INTEGER | sim |  |  | N0 | Semestres mínimos. |
| `semestres_maximos` | INTEGER | sim |  |  | N0 | Semestres máximos. |
| `excedente_eletivas_compensa_livres` | INTEGER | sim |  |  | N0 | SIM/NAO/vazio do legado: eletivas excedentes viram livres (RC-R03). |
| `observacao` | TEXT | sim |  |  | N0 | Observação interna da equipe; não vai ao aluno. |
| `origem` | TEXT | não |  |  | N0 | Onde o conjunto nasceu: carga da planilha REGRAS_CURRICULARES (RC-R12) ou gerenciador do portal. |
| `copiado_de_id` | TEXT | sim |  | FK → rc_conjuntos.id | N0 | Conjunto de origem, quando criado por cópia (RC-R09). |
| `criado_em` | TEXT | não |  |  | N0 | Criação (UTC). |
| `criado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem criou; NULL na carga da planilha. |
| `revisao` | INTEGER | não | 1 |  | N0 | Revisão do conjunto (sobe a cada correção; base do histórico de revisões). |
| `ultima_revisao_em` | TEXT | não |  |  | N0 | Última revisão (UTC). |
| `ultima_revisao_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem revisou; NULL na migração se o e-mail do legado não for de nenhuma pessoa. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista do conjunto inteiro: sobe a cada gravação no conjunto ou nos seus requisitos, grupos e disciplinas, e quem grava confere a que leu (o legado confere uma impressão de cada linha). A revisão (acima) só sobe na correção de conjunto ATIVO. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) BETWEEN 1 AND 80 AND id = trim(id)`
- `versao_regras`: `versao_regras IS NULL OR length(versao_regras) <= 40`
- `vigencia_inicio`: `vigencia_inicio IS NULL OR vigencia_inicio GLOB '????-??-??'`
- `vigencia_fim`: `vigencia_fim IS NULL OR vigencia_fim GLOB '????-??-??'`
- `estado`: `estado IN ('RASCUNHO', 'ATIVO', 'INATIVO')`
- `selecao_automatica`: `selecao_automatica IN (0, 1)`
- `criterio_selecao`: `criterio_selecao IS NULL OR length(criterio_selecao) <= 500`
- `semestres_minimos`: `semestres_minimos IS NULL OR semestres_minimos >= 1`
- `semestres_maximos`: `semestres_maximos IS NULL OR semestres_maximos >= 1`
- `excedente_eletivas_compensa_livres`: `excedente_eletivas_compensa_livres IS NULL OR excedente_eletivas_compensa_livres IN (0, 1)`
- `observacao`: `observacao IS NULL OR length(observacao) <= 2000`
- `origem`: `origem IN ('PLANILHA', 'PORTAL')`
- `criado_em`: `criado_em GLOB '????-??-??T??:??:??.???Z'`
- `revisao`: `typeof(revisao) = 'integer' AND revisao >= 1`
- `ultima_revisao_em`: `ultima_revisao_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (estado <> 'ATIVO' OR curriculo_codigo IS NOT NULL)`
- tabela: `CHECK (vigencia_inicio IS NULL OR vigencia_fim IS NULL OR vigencia_inicio <= vigencia_fim)`
- tabela: `CHECK (semestres_minimos IS NULL OR semestres_maximos IS NULL OR semestres_minimos <= semestres_maximos)`
- tabela: `UNIQUE (id, habilitacao_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (ultima_revisao_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (criado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (copiado_de_id) | rc_conjuntos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (curriculo_codigo) | ec_curriculos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (habilitacao_id) | ins_habilitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `rc_conjuntos_habilitacao` | não | habilitacao_id, estado | — | Chave estrangeira; conjuntos de uma habilitação por estado (contagem de créditos e análise de histórico). |
| `rc_conjuntos_ativo` | sim | habilitacao_id, curriculo_codigo | estado = 'ATIVO' | Um ATIVO por habilitação e currículo: ativar outro inativa este no mesmo batch (RC-R08). Currículos diferentes podem ter ATIVO ao mesmo tempo. |
| `rc_conjuntos_curriculo` | não | curriculo_codigo | curriculo_codigo IS NOT NULL | Chave estrangeira. |
| `rc_conjuntos_revisor` | não | ultima_revisao_por_pessoa_id | ultima_revisao_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `rc_conjuntos_copia` | não | copiado_de_id | copiado_de_id IS NOT NULL | Chave estrangeira. |
| `rc_conjuntos_criador` | não | criado_por_pessoa_id | criado_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: DIP-R06, RC-R01, RC-R03, RC-R06, RC-R08, RC-R09, RC-R11, RC-R12. Decisões pendentes e lacunas citadas: L-12.

### rc_requisitos_numericos

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular — Regras |
| Módulo | rc |
| Finalidade | Exigências numéricas de um conjunto (por exemplo, mínimo de créditos de um tipo), comparando um campo do leitor com um valor. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba REQUISITOS_NUMERICOS de REGRAS_CURRICULARES. |
| Consumidores | Contagem de créditos, análise de histórico. |
| Atualização | RC.CONJUNTO.SALVAR (revisão do conjunto). |
| Exclusão | Não; requisito retirado fica com ativo = 0. |
| Migration | 0058_rc_regras_curriculares.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | requisito_id do legado ou UUID. |
| `conjunto_id` | TEXT | não |  | FK → rc_conjuntos.id | N0 | Conjunto. |
| `criterio` | TEXT | não |  |  | N0 | Código do critério (CRITERIO_NUMERICO do DICIONARIO no legado, por exemplo ELETIVAS_AULA). |
| `rotulo` | TEXT | não |  |  | N0 | Rótulo do critério mostrado à equipe e ao aluno (rótulo do DICIONARIO no legado). |
| `campo_parser_codigo` | TEXT | não |  | FK → rc_campos_parser.codigo | N0 | Campo comparado. |
| `operador` | TEXT | não |  |  | N0 | Comparação. |
| `valor` | REAL | não |  |  | N0 | Valor exigido. |
| `unidade` | TEXT | sim |  |  | N0 | Unidade do valor, como texto (créditos, horas). |
| `obrigatorio` | INTEGER | não | 1 |  | N0 | SIM/NAO do legado. |
| `descricao` | TEXT | sim |  |  | N0 | Descrição. |
| `ordem` | INTEGER | não | 1 |  | N0 | Ordem de exibição. |
| `ativo` | INTEGER | não | 1 |  | N0 | SIM/NAO. |
| `observacao` | TEXT | sim |  |  | N0 | Observação. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) BETWEEN 1 AND 80`
- `criterio`: `length(criterio) BETWEEN 1 AND 60 AND criterio NOT GLOB '*[^A-Z0-9_]*'`
- `rotulo`: `length(rotulo) BETWEEN 2 AND 120`
- `operador`: `operador IN ('>=', '>', '=', '<=', '<')`
- `unidade`: `unidade IS NULL OR length(unidade) <= 30`
- `obrigatorio`: `obrigatorio IN (0, 1)`
- `descricao`: `descricao IS NULL OR length(descricao) <= 500`
- `ordem`: `ordem >= 0`
- `ativo`: `ativo IN (0, 1)`
- `observacao`: `observacao IS NULL OR length(observacao) <= 1000`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (campo_parser_codigo) | rc_campos_parser (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (conjunto_id) | rc_conjuntos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `rc_requisitos_numericos_conjunto` | não | conjunto_id | — | Chave estrangeira. |
| `rc_requisitos_numericos_campo` | não | campo_parser_codigo | — | Chave estrangeira. |
| `rc_requisitos_numericos_criterio` | sim | conjunto_id, criterio | ativo = 1 | No máximo um requisito ativo por critério no conjunto (RC-R10). |

### rc_grupos

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular — Regras |
| Módulo | rc |
| Finalidade | Grupos de disciplinas de um conjunto: uma entre várias (ONE_OF), número mínimo (MIN_COUNT) ou créditos mínimos (MIN_CREDITS). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba GRUPOS_REGRAS de REGRAS_CURRICULARES. |
| Consumidores | rc_disciplinas_regra, contagem de créditos, análise de histórico. |
| Atualização | RC.CONJUNTO.SALVAR. |
| Exclusão | Não; grupo retirado fica com ativo = 0. |
| Migration | 0058_rc_regras_curriculares.sql (proposta) |
| Referenciada por | rc_disciplinas_regra (grupo_id, conjunto_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | grupo_id do legado ou UUID. |
| `conjunto_id` | TEXT | não |  | FK → rc_conjuntos.id | N0 | Conjunto. |
| `nome` | TEXT | não |  |  | N0 | nome_grupo. |
| `tipo_regra` | TEXT | não |  |  | N0 | Tipo de regra do grupo. |
| `valor_minimo` | REAL | sim |  |  | N0 | Mínimo exigido (quantidade ou créditos); ONE_OF sem valor vale 1. |
| `unidade` | TEXT | sim |  |  | N0 | Unidade do mínimo. |
| `campo_soma` | TEXT | sim |  |  | N0 | Créditos somados no grupo MIN_CREDITS: créditos-aula ou créditos-trabalho (o motor do legado só distingue estes dois). |
| `ativo` | INTEGER | não | 1 |  | N0 | SIM/NAO. |
| `observacao` | TEXT | sim |  |  | N0 | Observação. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) BETWEEN 1 AND 80`
- `nome`: `length(nome) BETWEEN 1 AND 200`
- `tipo_regra`: `tipo_regra IN ('ONE_OF', 'MIN_COUNT', 'MIN_CREDITS')`
- `valor_minimo`: `valor_minimo IS NULL OR valor_minimo > 0`
- `unidade`: `unidade IS NULL OR length(unidade) <= 30`
- `campo_soma`: `campo_soma IS NULL OR campo_soma IN ('AULA', 'TRABALHO')`
- `ativo`: `ativo IN (0, 1)`
- `observacao`: `observacao IS NULL OR length(observacao) <= 1000`
- tabela: `UNIQUE (id, conjunto_id)`
- tabela: `CHECK (tipo_regra = 'ONE_OF' OR valor_minimo IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (conjunto_id) | rc_conjuntos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `rc_grupos_conjunto` | não | conjunto_id | — | Chave estrangeira. |

### rc_disciplinas_regra

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular — Regras |
| Módulo | rc |
| Finalidade | Disciplinas citadas por um conjunto: obrigatória exata ou membro de um grupo. Guarda o código como escrito na regra (o histórico em PDF traz códigos) e, quando a disciplina está na base, o disciplina_id. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba DISCIPLINAS de REGRAS_CURRICULARES (regra_disciplina_id, sigla, nome, tipo_regra, grupo_id, status_aceitos, ativo, ordem, observacao). |
| Consumidores | Contagem de créditos, análise de histórico. |
| Atualização | RC.CONJUNTO.SALVAR. |
| Exclusão | Não; regra retirada fica com ativo = 0. |
| Migration | 0058_rc_regras_curriculares.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | regra_disciplina_id do legado ou UUID. |
| `conjunto_id` | TEXT | não |  | FK → rc_grupos.conjunto_id, rc_conjuntos.id | N0 | Conjunto. |
| `codigo` | TEXT | não |  |  | N0 | Código como escrito na regra (sigla do legado). |
| `disciplina_id` | TEXT | sim |  | FK → ec_disciplinas.id | N0 | Disciplina na base, quando existe; NULL = a regra cita disciplina fora da base. |
| `nome_informado` | TEXT | sim |  |  | N0 | Nome escrito na regra (só quando disciplina_id é NULL). |
| `tipo_regra` | TEXT | não |  |  | N0 | Obrigatória exata ou parte de grupo. |
| `grupo_id` | TEXT | sim |  | FK → rc_grupos.id | N0 | Grupo, quando tipo_regra = GRUPO (do mesmo conjunto: chave estrangeira composta). |
| `status_aceitos` | TEXT | sim |  |  | N0 | Situações do histórico aceitas para cumprir a regra, como no legado; usado pela análise de histórico (B7), não pela contagem do aluno. |
| `ativo` | INTEGER | não | 1 |  | N0 | SIM/NAO. |
| `ordem` | INTEGER | não | 1 |  | N0 | Ordem de exibição. |
| `observacao` | TEXT | sim |  |  | N0 | Observação. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) BETWEEN 1 AND 80`
- `codigo`: `length(codigo) BETWEEN 3 AND 12 AND codigo NOT GLOB '*[^A-Z0-9]*'`
- `nome_informado`: `nome_informado IS NULL OR length(nome_informado) <= 300`
- `tipo_regra`: `tipo_regra IN ('OBRIGATORIA', 'GRUPO')`
- `status_aceitos`: `status_aceitos IS NULL OR length(status_aceitos) <= 100`
- `ativo`: `ativo IN (0, 1)`
- `ordem`: `ordem >= 0`
- `observacao`: `observacao IS NULL OR length(observacao) <= 1000`
- tabela: `FOREIGN KEY (grupo_id, conjunto_id) REFERENCES rc_grupos (id, conjunto_id)`
- tabela: `CHECK ((tipo_regra = 'GRUPO') = (grupo_id IS NOT NULL))`
- tabela: `CHECK (disciplina_id IS NULL OR nome_informado IS NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (grupo_id, conjunto_id) | rc_grupos (id, conjunto_id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (conjunto_id) | rc_conjuntos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `rc_disciplinas_regra_conjunto` | não | conjunto_id | — | Chave estrangeira. |
| `rc_disciplinas_regra_grupo` | não | grupo_id, conjunto_id | grupo_id IS NOT NULL | Chave estrangeira composta. |
| `rc_disciplinas_regra_disciplina` | não | disciplina_id | disciplina_id IS NOT NULL | Chave estrangeira; regras que citam a disciplina. |
| `rc_disciplinas_regra_codigo` | sim | conjunto_id, codigo | ativo = 1 | A mesma disciplina aparece uma vez só, ativa, no conjunto (obrigatória ou num grupo). |

### rc_revisoes

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular — Regras |
| Módulo | rc |
| Finalidade | Cópia do conjunto inteiro antes e depois de cada correção de conjunto ATIVO, para o histórico de revisões (decisão 4 da auditoria do legado, RC-R06). Cópia em JSON porque é foto imutável de várias tabelas, não dado consultado por campo. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba AUDITORIA_REGRAS_CURRICULARES (snapshot_antes_json, snapshot_depois_json, revisão anterior e nova, motivo, evento_id). |
| Consumidores | Tela de histórico de revisões. |
| Atualização | Só inserção, no mesmo batch da correção. |
| Exclusão | Nunca. |
| Migration | 0058_rc_regras_curriculares.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `conjunto_id` | TEXT | não |  | PK; FK → rc_conjuntos.id | N0 | Conjunto. |
| `revisao` | INTEGER | não |  | PK | N0 | Revisão nova. |
| `revisao_anterior` | INTEGER | sim |  |  | N0 | Revisão anterior. |
| `registrada_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `registrada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem corrigiu. |
| `motivo` | TEXT | não |  |  | N0 | Motivo da correção. |
| `entidade_tipo` | TEXT | não |  |  | N0 | O que foi corrigido (conjunto, requisito, grupo, disciplina). |
| `entidade_id` | TEXT | não |  |  | N0 | Chave do item corrigido. |
| `copia_antes_json` | TEXT | sim |  |  | N0 | Conjunto antes. |
| `copia_depois_json` | TEXT | não |  |  | N0 | Conjunto depois. |
| `execucao_id` | TEXT | sim |  | FK → aud_eventos.execucao_id | N0 | Evento de auditoria da correção (o evento_id do legado); NULL em revisão migrada. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `revisao`: `typeof(revisao) = 'integer' AND revisao >= 1`
- `revisao_anterior`: `revisao_anterior IS NULL OR revisao_anterior >= 1`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo`: `length(motivo) BETWEEN 3 AND 1000`
- `entidade_tipo`: `length(entidade_tipo) BETWEEN 3 AND 40`
- `entidade_id`: `length(entidade_id) BETWEEN 1 AND 80`
- `copia_antes_json`: `copia_antes_json IS NULL OR (json_valid(copia_antes_json) AND length(copia_antes_json) <= 200000)`
- `copia_depois_json`: `json_valid(copia_depois_json) AND length(copia_depois_json) <= 200000`
- tabela: `PRIMARY KEY (conjunto_id, revisao)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (execucao_id) | aud_eventos (execucao_id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (registrada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (conjunto_id) | rc_conjuntos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `rc_revisoes_autor` | não | registrada_por_pessoa_id | registrada_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `rc_revisoes_execucao` | não | execucao_id | execucao_id IS NOT NULL | Chave estrangeira. |

Regras citadas: RC-R06. Decisões pendentes e lacunas citadas: —.

## 20_exc.sql

Futura migration: `0056_exc_exclusao_disciplinas.sql`. Linhas de referência semeadas: ace_operacoes (9), ace_perfil_operacoes (17), ace_perfis (3), ins_servicos (1), sol_estados (2), sol_tipos (1).

### exc_pedidos

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | exc |
| Finalidade | Dados próprios do pedido de exclusão (subtipo de sol_solicitacoes). |
| Classe | N2 |
| Retenção | A mesma do pedido (DP-11). |
| Origem | Aba "Respostas ao formulário 1" de EXCLUSAO_DISCIPLINAS: F (ano de ingresso), H (concluirá o curso), I (ciente → declaração em sol_solicitacoes), P (observações → sol_textos_restritos), L (Pedido ID → id do pedido). |
| Consumidores | exc_itens, gerenciador da exclusão (fila da equipe), Meus pedidos. |
| Atualização | Só na criação (EXC.PEDIDO.ENVIAR ou importação do histórico). |
| Exclusão | Não. |
| Migration | 0056_exc_exclusao_disciplinas.sql (proposta) |
| Referenciada por | exc_itens (solicitacao_id), exc_pedido_habilitacoes (solicitacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido (o Pedido ID do legado, quando houver). |
| `tipo_codigo` | TEXT | não | 'EXC' | FK → sol_solicitacoes.tipo_codigo | N0 | Fixo: garante, pela chave composta, que o pedido é de exclusão. |
| `ingresso_ano_informado` | INTEGER | sim |  |  | N2 | Ano de ingresso declarado (o formulário aceita de 1950 ao ano atual, EXC-R10). |
| `concluira_curso_no_semestre` | INTEGER | sim |  |  | N2 | "Concluirá o curso neste semestre?" (Sim/Não); NULL só em linha migrada sem o valor. |
| `declarou_ciencia` | INTEGER | não | 0 |  | N1 | 1 = declarou estar ciente das condições (sempre 1 no portal). |
| `origem_planilha` | INTEGER | não | 0 |  | N1 | 1 = pedido importado da planilha de respostas do legado. |
| `ensaio` | INTEGER | não | 0 |  | N1 | Requerimento de apresentação, sem ato acadêmico. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo_codigo`: `tipo_codigo = 'EXC'`
- `ingresso_ano_informado`: `ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)`
- `concluira_curso_no_semestre`: `concluira_curso_no_semestre IS NULL OR concluira_curso_no_semestre IN (0, 1)`
- `declarou_ciencia`: `declarou_ciencia IN (0, 1)`
- `origem_planilha`: `origem_planilha IN (0, 1)`
- `ensaio`: `ensaio IN (0, 1)`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: EXC-R10. Decisões pendentes e lacunas citadas: DP-11.

### exc_pedido_habilitacoes

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | exc |
| Finalidade | Curso e habilitações declarados no pedido (a coluna G do legado guarda as opções numa célula, separadas por " + "). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Coluna G de EXCLUSAO_DISCIPLINAS. |
| Consumidores | Gerenciador da exclusão. |
| Atualização | Só na criação. |
| Exclusão | Não. |
| Migration | 0056_exc_exclusao_disciplinas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → exc_pedidos.solicitacao_id | N1 | Pedido. |
| `habilitacao_id` | TEXT | não |  | PK; FK → ins_habilitacoes.id | N0 | Habilitação declarada. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY (solicitacao_id, habilitacao_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (habilitacao_id) | ins_habilitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (solicitacao_id) | exc_pedidos (solicitacao_id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `exc_pedido_habilitacoes_habilitacao` | não | habilitacao_id | — | Chave estrangeira. |

### exc_itens

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | exc |
| Finalidade | Cada disciplina pedida, com turma e decisão própria. O código e o nome são os do envio (código antigo já trocado pelo atual; nome do catálogo quando o código existe, senão o digitado, EXC-R04). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Colunas J ("CÓDIGO - Nome"), K (turma) e T (Situação) de cada linha do legado; linhas com o mesmo Pedido ID formam um pedido; linhas antigas sem Pedido ID são um pedido cada. |
| Consumidores | Gerenciador da exclusão, Meus pedidos, aviso ao aluno, aviso de disciplina já pedida (EXC-R06). |
| Atualização | Criação no envio; decisão por EXC.ITEM.DECIDIR e correção por EXC.ITEM.REABRIR, no mesmo batch da situação do pedido (EXC-R05, EXC-R13). |
| Exclusão | Não. |
| Migration | 0056_exc_exclusao_disciplinas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → exc_pedidos.solicitacao_id | N1 | Pedido. |
| `ordem` | INTEGER | não |  | PK | N1 | Posição no pedido (de 1 a 6 disciplinas, EXC-R02). |
| `disciplina_id` | TEXT | sim |  | FK → ec_disciplinas.id | N0 | Disciplina do catálogo; NULL quando o código não estava no catálogo. |
| `codigo_no_envio` | TEXT | não |  |  | N1 | Código como ficou no envio. |
| `nome_no_envio` | TEXT | não |  |  | N1 | Nome como ficou no envio. |
| `turma` | TEXT | sim |  |  | N1 | Turma (texto até 20, EXC-R09). |
| `situacao` | TEXT | não | 'PENDENTE' |  | N1 | Decisão da equipe sobre a disciplina (EXC-R12); "concluído" do legado = EXCLUIDA. |
| `decidida_em` | TEXT | sim |  |  | N1 | Instante do registro da decisão (UTC); a correção apaga e a nova decisão vale (EXC-R13). |
| `decidida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem decidiu; NULL em item migrado ou decidido por conta de setor. |
| `motivo` | TEXT | sim |  |  | N2 | Motivo do indeferimento, mostrado ao aluno no aviso e em Meus pedidos. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista da disciplina. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ordem`: `typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 6`
- `codigo_no_envio`: `length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'`
- `nome_no_envio`: `length(nome_no_envio) BETWEEN 1 AND 300`
- `turma`: `turma IS NULL OR length(turma) BETWEEN 1 AND 20`
- `situacao`: `situacao IN ('PENDENTE', 'EXCLUIDA', 'INDEFERIDA')`
- `decidida_em`: `decidida_em IS NULL OR decidida_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo`: `motivo IS NULL OR length(motivo) BETWEEN 10 AND 2000`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `PRIMARY KEY (solicitacao_id, ordem)`
- tabela: `CHECK ((situacao = 'PENDENTE') = (decidida_em IS NULL))`
- tabela: `CHECK ((situacao = 'INDEFERIDA') = (motivo IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (decidida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitacao_id) | exc_pedidos (solicitacao_id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `exc_itens_codigo` | sim | solicitacao_id, codigo_no_envio | — | Disciplina repetida no mesmo pedido é recusada (EXC-R03). |
| `exc_itens_disciplina` | não | disciplina_id, situacao | disciplina_id IS NOT NULL | Chave estrangeira; aviso de disciplina em pedido pendente. |
| `exc_itens_autor` | não | decidida_por_pessoa_id | decidida_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: EXC-R02, EXC-R04, EXC-R05, EXC-R06, EXC-R09, EXC-R12, EXC-R13. Decisões pendentes e lacunas citadas: —.

## 21_trp.sql

Futura migration: `0057_trp_trancamento_parcial.sql`. Linhas de referência semeadas: ace_operacoes (9), ace_perfil_operacoes (17), ace_perfis (3), ins_servicos (1), sol_estados (2), sol_tipos (1).

### trp_pedidos

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | trp |
| Finalidade | Dados próprios do pedido de trancamento parcial (subtipo de sol_solicitacoes). |
| Classe | N2 |
| Retenção | A mesma do pedido (DP-11). |
| Origem | Primeira aba de TRANCAMENTO_PARCIAL_MATRICULA, colunas pelo título: "Número de créditos-aula em que está matriculado(a)", "Após o trancamento, você ficará com menos de 12 créditos-aula?", "Você concluirá o curso neste semestre?". Justificativa vai para sol_textos_restritos; declaração "Declaro estar ciente..." para sol_solicitacoes. |
| Consumidores | trp_itens, gerenciador do trancamento parcial, Meus pedidos. |
| Atualização | Só na criação (TRP.PEDIDO.ENVIAR ou importação do histórico). |
| Exclusão | Não. |
| Migration | 0057_trp_trancamento_parcial.sql (proposta) |
| Referenciada por | trp_itens (solicitacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido. |
| `tipo_codigo` | TEXT | não | 'TRP' | FK → sol_solicitacoes.tipo_codigo | N0 | Fixo: garante, pela chave composta, que o pedido é de trancamento parcial. |
| `creditos_matriculados` | INTEGER | sim |  |  | N2 | Créditos-aula em que está matriculado antes do trancamento (1 a 99, TRP-R02); NULL só em linha migrada sem o valor. |
| `ficara_abaixo_minimo_creditos` | INTEGER | sim |  |  | N2 | Resposta do aluno: ficará com menos de 12 créditos-aula (o número é texto da pergunta, não regra do banco). |
| `concluira_curso_no_semestre` | INTEGER | sim |  |  | N2 | "Você concluirá o curso neste semestre?". |
| `declarou_ciencia` | INTEGER | não | 0 |  | N1 | 1 = marcou "Ciente" na declaração (sempre 1 no portal). |
| `origem_planilha` | INTEGER | não | 0 |  | N1 | 1 = pedido importado da planilha do legado. |
| `ensaio` | INTEGER | não | 0 |  | N1 | Requerimento de apresentação, sem ato acadêmico. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo_codigo`: `tipo_codigo = 'TRP'`
- `creditos_matriculados`: `creditos_matriculados IS NULL OR (typeof(creditos_matriculados) = 'integer' AND creditos_matriculados BETWEEN 1 AND 99)`
- `ficara_abaixo_minimo_creditos`: `ficara_abaixo_minimo_creditos IS NULL OR ficara_abaixo_minimo_creditos IN (0, 1)`
- `concluira_curso_no_semestre`: `concluira_curso_no_semestre IS NULL OR concluira_curso_no_semestre IN (0, 1)`
- `declarou_ciencia`: `declarou_ciencia IN (0, 1)`
- `origem_planilha`: `origem_planilha IN (0, 1)`
- `ensaio`: `ensaio IN (0, 1)`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: TRP-R02. Decisões pendentes e lacunas citadas: DP-11.

### trp_itens

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | trp |
| Finalidade | Cada disciplina pedida, na ordem de preferência, com decisão própria. O código e o nome são os do envio (código antigo já trocado pelo atual; nome do catálogo quando o código existe, senão o digitado). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Colunas "Disciplina 1" a "Disciplina 6" ("CÓDIGO - Nome") de TRANCAMENTO_PARCIAL_MATRICULA. |
| Consumidores | Gerenciador do trancamento parcial, Meus pedidos, aviso ao aluno. |
| Atualização | Criação no envio; decisão por TRP.ITEM.DECIDIR e correção por TRP.ITEM.REABRIR, no mesmo batch da situação do pedido (TRP-R06, TRP-R08). |
| Exclusão | Não. |
| Migration | 0057_trp_trancamento_parcial.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → trp_pedidos.solicitacao_id | N1 | Pedido. |
| `ordem` | INTEGER | não |  | PK | N1 | Ordem de preferência (1 a 6, TRP-R01). |
| `disciplina_id` | TEXT | sim |  | FK → ec_disciplinas.id | N0 | Disciplina do catálogo; NULL quando o código não estava no catálogo. |
| `codigo_no_envio` | TEXT | não |  |  | N1 | Código como ficou no envio. |
| `nome_no_envio` | TEXT | não |  |  | N1 | Nome como ficou no envio. |
| `situacao` | TEXT | não | 'PENDENTE' |  | N1 | Decisão da equipe sobre a disciplina (TRP-R06). |
| `decidida_em` | TEXT | sim |  |  | N1 | Instante do registro da decisão (UTC); a correção apaga e a nova decisão vale (TRP-R08). |
| `decidida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem decidiu; NULL em item migrado ou decidido por conta de setor. |
| `motivo` | TEXT | sim |  |  | N2 | Motivo do indeferimento, mostrado ao aluno no aviso e em Meus pedidos. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista da disciplina. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ordem`: `typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 6`
- `codigo_no_envio`: `length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'`
- `nome_no_envio`: `length(nome_no_envio) BETWEEN 1 AND 300`
- `situacao`: `situacao IN ('PENDENTE', 'TRANCADA', 'INDEFERIDA')`
- `decidida_em`: `decidida_em IS NULL OR decidida_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo`: `motivo IS NULL OR length(motivo) BETWEEN 10 AND 2000`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `PRIMARY KEY (solicitacao_id, ordem)`
- tabela: `CHECK ((situacao = 'PENDENTE') = (decidida_em IS NULL))`
- tabela: `CHECK ((situacao = 'INDEFERIDA') = (motivo IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (decidida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitacao_id) | trp_pedidos (solicitacao_id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `trp_itens_codigo` | sim | solicitacao_id, codigo_no_envio | — | A mesma disciplina não aparece duas vezes no pedido (TRP-R01). |
| `trp_itens_disciplina` | não | disciplina_id, situacao | disciplina_id IS NOT NULL | Chave estrangeira; aviso de disciplina em pedido pendente. |
| `trp_itens_autor` | não | decidida_por_pessoa_id | decidida_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: TRP-R01, TRP-R06, TRP-R08. Decisões pendentes e lacunas citadas: —.

## 22_trt.sql

Futura migration: `0047_trt_trancamento_total.sql`. Linhas de referência semeadas: ace_operacoes (10), ace_perfil_operacoes (12), ace_perfis (2), sol_estados (2), sol_tipos (1).

### trt_pedidos

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | trt |
| Finalidade | Dados próprios do pedido de trancamento total (subtipo de sol_solicitacoes). |
| Classe | N2 |
| Retenção | A mesma do pedido (DP-11). |
| Origem | Aba única de TRANCAMENTO_TOTAL_MATRICULA, colunas pelo título: "Ano de Ingresso", "E-mail para contato", a pergunta de confirmação (SIM) e a confirmação de pedido pendente (PEDIDO_PENDENTE). Nome, Nº USP e e-mail de login vão para sol_solicitacoes; justificativa para sol_textos_restritos. |
| Consumidores | Gerenciador do trancamento total. |
| Atualização | Só na criação (TRT.PEDIDO.ENVIAR). |
| Exclusão | Não. |
| Migration | 0047_trt_trancamento_total.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido (Registro ID do legado, quando houver). |
| `tipo_codigo` | TEXT | não | 'TRT' | FK → sol_solicitacoes.tipo_codigo | N0 | Fixo (chave composta). |
| `ingresso_ano_informado` | INTEGER | sim |  |  | N2 | Ano de ingresso declarado (o formulário aceita de 2000 ao ano atual, TRT-R04). |
| `email_contato` | TEXT | sim |  |  | N2 | "E-mail para contato": obrigatório no formulário (TRT-R08), recebe cópia do recibo quando é outro endereço (TRT-R09); NULL só em linha migrada sem o valor. |
| `confirmou_trancamento` | INTEGER | não |  |  | N1 | Resposta SIM à pergunta de ciência e confirmação (TRT-R05); o pedido não existe sem ela. |
| `ciente_pedido_pendente` | INTEGER | não | 0 |  | N1 | 1 = havia pedido pendente e o aluno confirmou que quer enviar outro (TRT-R01). |
| `ensaio` | INTEGER | não | 0 |  | N1 acrescida em 0049_ace_portal_real.sql | Requerimento de apresentação, sem ato acadêmico. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo_codigo`: `tipo_codigo = 'TRT'`
- `ingresso_ano_informado`: `ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)`
- `email_contato`: `email_contato IS NULL OR (length(email_contato) BETWEEN 6 AND 254 AND email_contato GLOB '?*@?*.?*')`
- `confirmou_trancamento`: `confirmou_trancamento = 1`
- `ciente_pedido_pendente`: `ciente_pedido_pendente IN (0, 1)`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: TRT-R01, TRT-R04, TRT-R05, TRT-R08, TRT-R09. Decisões pendentes e lacunas citadas: DP-11.

## 23_hab.sql

Futura migration: `0052_hab_abertura_habilitacoes.sql`. Linhas de referência semeadas: ace_operacoes (10), ace_perfil_operacoes (11), ace_perfis (2), hab_programas (2), ins_servicos (1), sol_estados (3), sol_tipos (1).

### hab_programas

| Atributo | Valor |
|---|---|
| Domínio | Habilitações |
| Módulo | hab |
| Finalidade | Programas que o aluno pode pedir e a ordem em que aparecem (Bacharelado antes de Licenciatura, HAB-R04). habilitacao_id liga ao cadastro institucional quando ele existir. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Formulário 2.0 (opções da pergunta "Deseja solicitar a abertura de qual programa?"); códigos 100 e 200 do Júpiter nos links das grades. |
| Consumidores | Formulário, hab_pedido_programas, gerenciador, relatórios. |
| Atualização | Migration de dados de referência. |
| Exclusão | Nunca; programa retirado fica com ativo = 0. |
| Migration | 0052_hab_abertura_habilitacoes.sql (proposta) |
| Referenciada por | hab_pedido_programas (programa_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código estável (BACHARELADO, LICENCIATURA). |
| `nome` | TEXT | não |  |  | N0 | Nome exibido e usado no e-mail (texto do legado). |
| `ordem` | INTEGER | não |  | única | N0 | Ordem de exibição e de gravação. |
| `habilitacao_id` | TEXT | sim |  | FK → ins_habilitacoes.id | N0 | Habilitação do cadastro institucional, quando cadastrada. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aparece mais no formulário. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 30 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(nome) BETWEEN 3 AND 200`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 1`
- `ativo`: `ativo IN (0, 1)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (habilitacao_id) | ins_habilitacoes (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `hab_programas_habilitacao` | não | habilitacao_id | — | Chave estrangeira. |

Regras citadas: HAB-R04. Decisões pendentes e lacunas citadas: —.

### hab_pedidos

| Atributo | Valor |
|---|---|
| Domínio | Habilitações |
| Módulo | hab |
| Finalidade | Dados próprios do pedido de abertura de habilitação (subtipo de sol_solicitacoes). |
| Classe | N2 |
| Retenção | A mesma do pedido (DP-11). |
| Origem | Aba "Respostas ao formulário 2" de ABERTURA_HABILITACOES: G ("Ano de ingresso"), H ("Realizou trancamento total de matrícula em algum semestre?"). Nome, Nº USP e F ("E-mail USP") vão para sol_solicitacoes; J para sol_textos_restritos; K (Situação) para o estado; Data de Conclusão para encerrado_em. Aba "2021 - 2022" entra só para leitura (HAB-R08). |
| Consumidores | Gerenciador de Abertura de Habilitações, relatórios, Meus pedidos. |
| Atualização | Só na criação (HAB.PEDIDO.ENVIAR ou importação do histórico). |
| Exclusão | Não. |
| Migration | 0052_hab_abertura_habilitacoes.sql (proposta) |
| Referenciada por | hab_pedido_programas (solicitacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido (Registro ID do legado, quando houver). |
| `tipo_codigo` | TEXT | não | 'HAB' | FK → sol_solicitacoes.tipo_codigo | N0 | Fixo (chave composta). |
| `ingresso_ano_informado` | INTEGER | sim |  |  | N2 | Ano de ingresso declarado (o formulário aceita de 2000 ao ano atual). |
| `realizou_trancamento_total` | INTEGER | sim |  |  | N2 | Resposta Sim/Não; NULL só em linha migrada sem o valor. |
| `declarou_ciencia` | INTEGER | não | 0 |  | N1 | 1 = declarou ter lido as normas e prazos (sempre 1 no portal; o legado não guardava em todas as linhas). |
| `ciente_pedido_pendente` | INTEGER | não | 0 |  | N1 | 1 = havia pedido pendente do mesmo programa e o aluno confirmou o novo envio (HAB-R03). |
| `origem_planilha` | TEXT | sim |  |  | N1 | Aba de origem do pedido importado; NULL no pedido do portal. HISTORICO_2021_2022 é só leitura (HAB-R08). |
| `ensaio` | INTEGER | não | 0 |  | N1 | Requerimento de apresentação, sem ato acadêmico. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo_codigo`: `tipo_codigo = 'HAB'`
- `ingresso_ano_informado`: `ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)`
- `realizou_trancamento_total`: `realizou_trancamento_total IS NULL OR realizou_trancamento_total IN (0, 1)`
- `declarou_ciencia`: `declarou_ciencia IN (0, 1)`
- `ciente_pedido_pendente`: `ciente_pedido_pendente IN (0, 1)`
- `origem_planilha`: `origem_planilha IS NULL OR origem_planilha IN ('ATUAL', 'HISTORICO_2021_2022')`
- `ensaio`: `ensaio IN (0, 1)`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: HAB-R03, HAB-R08. Decisões pendentes e lacunas citadas: DP-11.

### hab_pedido_programas

| Atributo | Valor |
|---|---|
| Domínio | Habilitações |
| Módulo | hab |
| Finalidade | Programas pedidos (a coluna I do legado guarda os dois na mesma célula, separados por ", "). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Coluna I de ABERTURA_HABILITACOES. |
| Consumidores | Gerenciador, relatórios (contagem por programa, que pode passar do total de pedidos), conferência de pedido pendente do mesmo programa (HAB-R03). |
| Atualização | Só na criação. |
| Exclusão | Não. |
| Migration | 0052_hab_abertura_habilitacoes.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → hab_pedidos.solicitacao_id | N1 | Pedido. |
| `programa_codigo` | TEXT | não |  | PK; FK → hab_programas.codigo | N0 | Programa pedido. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY (solicitacao_id, programa_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (programa_codigo) | hab_programas (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (solicitacao_id) | hab_pedidos (solicitacao_id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `hab_pedido_programas_programa` | não | programa_codigo | — | Chave estrangeira; relatório por programa. |

Regras citadas: HAB-R03. Decisões pendentes e lacunas citadas: —.

## 24_col.sql

Futura migration: `—`. Linhas de referência semeadas: nenhuma.

## 25_dip.sql

Futura migration: `—`. Linhas de referência semeadas: nenhuma.

## 30_gh.sql

Futura migration: `0030_gh_grade_horaria.sql`. Linhas de referência semeadas: ace_operacoes (7), ace_perfil_operacoes (12), ace_perfis (3), gh_grupos (6).

### gh_grupos

| Atributo | Valor |
|---|---|
| Domínio | Grade Horária |
| Módulo | gh |
| Finalidade | As 6 abas da grade (PSA, PSC, PSE, PST, Interdepartamentais, Outras Unidades) e a regra que põe cada disciplina numa delas: os 3 primeiros caracteres do código (GH-R10). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | ENVIO_GRADE.ABAS e grupoDaGrade_ (EnvioGrade.gs do Estrutura Curricular, no main do legado). |
| Consumidores | gh_linhas, gh_escopos_edicao, envio da grade, grade pública. |
| Atualização | Só por migration de dados de referência (aba nova é decisão do Serviço de Graduação). |
| Exclusão | Nunca; grupo retirado fica com ativo = 0. |
| Migration | 0030_gh_grade_horaria.sql (proposta) |
| Referenciada por | gh_escopos_edicao (grupo_codigo), gh_linhas (grupo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do grupo (o mesmo do legado: PSA, PSC, PSE, PST, INTER, OUTRAS). |
| `nome_aba` | TEXT | não |  | única | N0 | Nome exibido (o nome da aba na planilha das secretarias). |
| `prefixo_codigo` | TEXT | sim |  | única | N0 | Três primeiros caracteres do código da disciplina que levam a este grupo; NULL no grupo padrão. |
| `padrao` | INTEGER | não | 0 |  | N0 | 1 = recebe as disciplinas cujo prefixo não está em nenhum outro grupo (Outras Unidades). |
| `departamento_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Departamento correspondente (PSA, PSC, PSE, PST); NULL nos grupos sem departamento. |
| `ordem` | INTEGER | não |  | única | N0 | Ordem das abas no envio e na grade. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não recebe disciplinas em envios novos. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 20 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome_aba`: `length(nome_aba) BETWEEN 2 AND 60`
- `prefixo_codigo`: `prefixo_codigo IS NULL OR (length(prefixo_codigo) = 3 AND prefixo_codigo NOT GLOB '*[^A-Z0-9]*')`
- `padrao`: `padrao IN (0, 1)`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 1`
- `ativo`: `ativo IN (0, 1)`
- tabela: `CHECK ((padrao = 1) = (prefixo_codigo IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (departamento_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_grupos_padrao` | sim | padrao | padrao = 1 | Um único grupo padrão. |
| `gh_grupos_departamento` | não | departamento_id | departamento_id IS NOT NULL | Chave estrangeira. |

Regras citadas: GH-R10. Decisões pendentes e lacunas citadas: —.

### gh_grades

| Atributo | Valor |
|---|---|
| Domínio | Grade Horária |
| Módulo | gh |
| Finalidade | Uma grade por semestre. ATUAL = a que as secretarias preenchem e a página pública abre (no legado, a planilha da chave GRADE_HORARIA_PREENCHIMENTO); ENCERRADA = semestres anteriores (no legado, as cópias listadas no índice). |
| Classe | N0 (as referências ao Drive são N1) |
| Retenção | Permanente. |
| Origem | Nome do arquivo da planilha das secretarias ("Grade Horária - 1º semestre de 2027") e linhas do índice das grades anteriores (Semestre AAAA/S, ID da cópia, Auditoria_ID). As grades anteriores entram pelo índice, sem as linhas; as colunas públicas das linhas entram depois, se a decisão DP-13 for aprovada. |
| Consumidores | Grade pública, gh_linhas, envio da grade. |
| Atualização | GH.ENVIO.APLICAR (abre a grade do semestre e encerra a anterior no mesmo batch); migração. |
| Exclusão | Nunca. |
| Migration | 0030_gh_grade_horaria.sql (proposta) |
| Referenciada por | gh_envios (precarga_periodo_letivo_id), gh_linhas (periodo_letivo_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `periodo_letivo_id` | TEXT | não |  | PK; FK → ins_periodos_letivos.id; única | N0 | Semestre da grade (AAAAS). |
| `situacao` | TEXT | não |  |  | N0 | Só uma grade é ATUAL por vez. |
| `origem` | TEXT | não |  |  | N0 | ENVIO = aberta pela plataforma; MIGRACAO = veio da planilha ou do índice do legado. |
| `aberta_em` | TEXT | sim |  |  | N0 | Primeiro envio do semestre (UTC); NULL em grade migrada sem essa informação. |
| `encerrada_em` | TEXT | sim |  |  | N0 | Quando outra grade passou a ser a atual (no legado, "Grade encerrada" na auditoria do semestre anterior). |
| `copia_legado_drive_id` | TEXT | sim |  | única | N1 | ID da cópia de segurança no Drive (coluna B do índice), só em grade migrada. |
| `auditoria_legado_drive_id` | TEXT | sim |  | única | N1 | ID da planilha de auditoria do semestre no Drive (coluna C do índice), arquivada conforme DP-12. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `situacao`: `situacao IN ('ATUAL', 'ENCERRADA')`
- `origem`: `origem IN ('ENVIO', 'MIGRACAO')`
- `aberta_em`: `aberta_em IS NULL OR aberta_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrada_em`: `encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'`
- `copia_legado_drive_id`: `copia_legado_drive_id IS NULL OR length(copia_legado_drive_id) BETWEEN 10 AND 200`
- `auditoria_legado_drive_id`: `auditoria_legado_drive_id IS NULL OR length(auditoria_legado_drive_id) BETWEEN 10 AND 200`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (situacao = 'ENCERRADA' OR encerrada_em IS NULL)`
- tabela: `CHECK (situacao = 'ATUAL' OR encerrada_em IS NOT NULL OR origem = 'MIGRACAO')`
- tabela: `CHECK (origem = 'MIGRACAO' OR aberta_em IS NOT NULL)`
- tabela: `CHECK (origem = 'MIGRACAO' OR (copia_legado_drive_id IS NULL AND auditoria_legado_drive_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (periodo_letivo_id) | ins_periodos_letivos (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_grades_atual` | sim | situacao | situacao = 'ATUAL' | Uma única grade atual. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-12, DP-13.

### gh_envios

| Atributo | Valor |
|---|---|
| Domínio | Grade Horária |
| Módulo | gh |
| Finalidade | Cada envio aplicado da estrutura curricular para a grade de um semestre. A prévia não é guardada: ela é recalculada sob a mesma leitura no momento de aplicar, e a assinatura tem de ser igual à que a pessoa conferiu (GH-R06; PREVIA_INVALIDA e PREVIA_DESATUALIZADA do legado). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | enviarGradeParaPreenchimento (EnvioGrade.gs): formato "grade-horaria-envio/1", SHA-256 do conteúdo canônico, contagens por aba. As etapas de arquivo (cópia, índice, fórmulas, renomeação) deixam de existir; o envio inteiro é um batch (sem ENVIO_INCOMPLETO). |
| Consumidores | gh_linhas, auditoria, tela de envio do Estrutura Curricular. |
| Atualização | Só inclusão (GH.ENVIO.APLICAR). |
| Exclusão | Não. |
| Migration | 0030_gh_grade_horaria.sql (proposta) |
| Referenciada por | gh_linhas (retirada_por_envio_id), gh_linhas (envio_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `periodo_letivo_id` | TEXT | não |  | FK → ins_periodos_letivos.id | N0 | Semestre de destino. |
| `modo` | TEXT | não |  |  | N0 | ABERTURA = primeiro envio do semestre (encerra a grade atual anterior); REENVIO = novo envio para a grade já aberta (efeito sobre o que as secretarias preencheram: decisão DP-24). |
| `formato` | TEXT | não |  |  | N0 | Versão do formato canônico da prévia. |
| `previa_assinatura` | TEXT | não |  |  | N0 | SHA-256 do conteúdo canônico conferido e aplicado. |
| `linhas_total` | INTEGER | não |  |  | N0 | Disciplinas enviadas (as contagens por grupo ficam no detalhe do evento de auditoria). |
| `precarga_periodo_letivo_id` | TEXT | sim |  | FK → gh_grades.periodo_letivo_id | N0 | Grade anterior usada na pré-carga (GH-R11: decisão de 15/10/2026, não implementada no legado). |
| `aplicado_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `aplicado_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem enviou. |
| `execucao_id` | TEXT | não |  | FK → aud_eventos.execucao_id; única | N1 | Evento de auditoria do batch do envio. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `modo`: `modo IN ('ABERTURA', 'REENVIO')`
- `formato`: `formato GLOB 'grade-horaria-envio/[0-9]*' AND length(formato) <= 40`
- `previa_assinatura`: `length(previa_assinatura) = 64 AND previa_assinatura NOT GLOB '*[^0-9a-f]*'`
- `linhas_total`: `typeof(linhas_total) = 'integer' AND linhas_total >= 0`
- `aplicado_em`: `aplicado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (precarga_periodo_letivo_id IS NULL OR precarga_periodo_letivo_id <> periodo_letivo_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (execucao_id) | aud_eventos (execucao_id) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (aplicado_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (precarga_periodo_letivo_id) | gh_grades (periodo_letivo_id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (periodo_letivo_id) | ins_periodos_letivos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_envios_periodo` | não | periodo_letivo_id, aplicado_em | — | Chave estrangeira; envios de um semestre em ordem. |
| `gh_envios_precarga` | não | precarga_periodo_letivo_id | precarga_periodo_letivo_id IS NOT NULL | Chave estrangeira. |
| `gh_envios_aplicado_por` | não | aplicado_por_pessoa_id | — | Chave estrangeira. |

Regras citadas: GH-R06, GH-R11. Decisões pendentes e lacunas citadas: DP-24.

### gh_linhas

| Atributo | Valor |
|---|---|
| Domínio | Grade Horária |
| Módulo | gh |
| Finalidade | Uma disciplina na grade de um semestre: o que o envio gravou (foto, que não muda quando a estrutura muda depois) e o que a secretaria preenche. |
| Classe | N0 (observacoes é N1) |
| Retenção | Permanente (a grade de cada semestre é histórico público). |
| Origem | Colunas B a S das 6 abas da planilha das secretarias, linhas 4 a 999: C, D, E, I e J vêm do envio; B, F, G, H, K, L, N a S, da secretaria; M (fim) é calculada. Colunas T em diante não entram (L-21). Notas de conflito da coluna K não são dados e não são migradas. |
| Consumidores | Grade pública (GH.GRADE.CONSULTAR), telas das secretarias e da equipe, painel de auditoria da grade (preenchimento e não oferecidas, GH-R14), conferência de conflito (GH-R02). |
| Atualização | GH.LINHA.SALVAR (campos da secretaria, só em grade ATUAL, conferindo a versão e o grupo do escopo); GH.ENVIO.APLICAR (campos do envio e retirada). |
| Exclusão | Nunca; linha que sai num reenvio fica com retirada_em. |
| Migration | 0030_gh_grade_horaria.sql (proposta) |
| Referenciada por | gh_linha_docentes (linha_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `periodo_letivo_id` | TEXT | não |  | FK → gh_grades.periodo_letivo_id | N0 | Grade. |
| `grupo_codigo` | TEXT | não |  | FK → gh_grupos.codigo | N0 | Aba (pelo prefixo do código no momento do envio, GH-R10). |
| `ordem` | INTEGER | não |  |  | N0 | Posição no grupo (envio: Obrigatórias, Eletivas, Livres, sem tipo; depois semestre ideal e código, GH-R13). |
| `origem` | TEXT | não |  |  | N0 | De onde a linha veio. |
| `envio_id` | TEXT | sim |  | FK → gh_envios.id | N0 | Último envio que gravou os campos do envio. |
| `disciplina_id` | TEXT | sim |  | FK → ec_disciplinas.id | N0 | Disciplina da base; NULL só em linha migrada cujo código não está na base (vira divergência da migração). |
| `codigo_no_envio` | TEXT | não |  |  | N0 | Coluna C. |
| `nome_no_envio` | TEXT | não |  |  | N0 | Coluna D: nome e, se houver, " – " + observação da grade. |
| `tipo_no_envio` | TEXT | sim |  |  | N0 | Coluna E, da habilitação principal (GH-R13); NULL = disciplina do IP para outros cursos ou sem tipo. |
| `semestre_ideal_no_envio` | INTEGER | sim |  |  | N0 | Coluna I; NULL = do IP para outros cursos. |
| `creditos_aula` | INTEGER | sim |  |  | N0 | Coluna J; zero não é vazio. |
| `cadastro_marcado` | INTEGER | não | 0 |  | N0 | Coluna B (caixa "Cadastro" da secretaria; significado operacional não documentado, L-21). |
| `modalidade` | TEXT | sim |  |  | N0 | Coluna F. PRATICA leva a Horário Variável sem início (GH-R01, conferido no servidor). |
| `sera_oferecida` | INTEGER | sim |  |  | N0 | Coluna G (SIM/NÃO); NULL = não preenchida. |
| `dia` | TEXT | sim |  |  | N0 | Coluna K. |
| `inicio` | TEXT | sim |  |  | N0 | Coluna L (HH:MM); NULL = vazio, "-- : --" ou "Não será oferecida". Os horários aceitos (GH-R05) ficam na API. |
| `fim` | TEXT | sim |  |  | N0 | Coluna M: início + créditos-aula em horas (GH-R04), calculado pelo serviço. |
| `vagas_ip` | INTEGER | sim |  |  | N0 | Coluna N (alunos do IP). |
| `vagas_livres_usp` | INTEGER | sim |  |  | N0 | Coluna O (livres USP). |
| `vagas_intercambistas` | INTEGER | sim |  |  | N0 | Coluna P. |
| `vagas_60_mais` | INTEGER | sim |  |  | N0 | Coluna Q (programa 60+). |
| `observacoes` | TEXT | sim |  |  | N1 | Coluna R, texto livre da secretaria; não vai à página pública (a ficha pública do legado não mostra). |
| `sala` | TEXT | sim |  |  | N0 | Coluna S, informativa; a página pública mostra "A definir" quando vazia. |
| `retirada_em` | TEXT | sim |  |  | N0 | A disciplina saiu da grade num reenvio (UTC). |
| `retirada_por_envio_id` | TEXT | sim |  | FK → gh_envios.id | N0 | Reenvio que a retirou. |
| `atualizada_em` | TEXT | não |  |  | N0 | Última gravação (UTC). |
| `atualizada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem gravou por último; NULL em linha migrada. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista: duas secretarias na mesma linha não se sobrescrevem. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 1`
- `origem`: `origem IN ('ENVIO', 'MIGRACAO')`
- `codigo_no_envio`: `length(codigo_no_envio) BETWEEN 3 AND 12 AND codigo_no_envio NOT GLOB '*[^A-Z0-9]*'`
- `nome_no_envio`: `length(nome_no_envio) BETWEEN 2 AND 600`
- `tipo_no_envio`: `tipo_no_envio IS NULL OR tipo_no_envio IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')`
- `semestre_ideal_no_envio`: `semestre_ideal_no_envio IS NULL OR (typeof(semestre_ideal_no_envio) = 'integer' AND semestre_ideal_no_envio BETWEEN 1 AND 10)`
- `creditos_aula`: `creditos_aula IS NULL OR (typeof(creditos_aula) = 'integer' AND creditos_aula >= 0)`
- `cadastro_marcado`: `cadastro_marcado IN (0, 1)`
- `modalidade`: `modalidade IS NULL OR modalidade IN ('TEORICA', 'PRATICA')`
- `sera_oferecida`: `sera_oferecida IS NULL OR sera_oferecida IN (0, 1)`
- `dia`: `dia IS NULL OR dia IN ('SEG', 'TER', 'QUA', 'QUI', 'SEX', 'HORARIO_VARIAVEL', 'NAO_OFERECIDA')`
- `inicio`: `inicio IS NULL OR (length(inicio) = 5 AND inicio GLOB '[0-2][0-9]:[0-5][0-9]')`
- `fim`: `fim IS NULL OR (length(fim) = 5 AND fim GLOB '[0-2][0-9]:[0-5][0-9]')`
- `vagas_ip`: `vagas_ip IS NULL OR (typeof(vagas_ip) = 'integer' AND vagas_ip >= 0)`
- `vagas_livres_usp`: `vagas_livres_usp IS NULL OR (typeof(vagas_livres_usp) = 'integer' AND vagas_livres_usp >= 0)`
- `vagas_intercambistas`: `vagas_intercambistas IS NULL OR (typeof(vagas_intercambistas) = 'integer' AND vagas_intercambistas >= 0)`
- `vagas_60_mais`: `vagas_60_mais IS NULL OR (typeof(vagas_60_mais) = 'integer' AND vagas_60_mais >= 0)`
- `observacoes`: `observacoes IS NULL OR length(observacoes) <= 2000`
- `sala`: `sala IS NULL OR length(sala) <= 100`
- `retirada_em`: `retirada_em IS NULL OR retirada_em GLOB '????-??-??T??:??:??.???Z'`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (origem <> 'ENVIO' OR (envio_id IS NOT NULL AND disciplina_id IS NOT NULL))`
- tabela: `CHECK (inicio IS NULL OR dia IN ('SEG', 'TER', 'QUA', 'QUI', 'SEX'))`
- tabela: `CHECK ((inicio IS NULL) = (fim IS NULL))`
- tabela: `CHECK (fim IS NULL OR fim > inicio)`
- tabela: `CHECK ((retirada_em IS NULL) = (retirada_por_envio_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (atualizada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (retirada_por_envio_id) | gh_envios (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (envio_id) | gh_envios (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (grupo_codigo) | gh_grupos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (periodo_letivo_id) | gh_grades (periodo_letivo_id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_linhas_grade` | não | periodo_letivo_id, grupo_codigo, ordem | — | Chave estrangeira; uma aba da grade em ordem. |
| `gh_linhas_disciplina_envio` | sim | periodo_letivo_id, disciplina_id | retirada_em IS NULL AND origem = 'ENVIO' | Uma linha por disciplina enviada na grade (GH-R13); revisar se L-21 mostrar mais de uma linha por disciplina. |
| `gh_linhas_grupo` | não | grupo_codigo | — | Chave estrangeira. |
| `gh_linhas_disciplina` | não | disciplina_id | disciplina_id IS NOT NULL | Chave estrangeira; em que grades a disciplina apareceu. |
| `gh_linhas_envio` | não | envio_id | envio_id IS NOT NULL | Chave estrangeira. |
| `gh_linhas_retirada` | não | retirada_por_envio_id | retirada_por_envio_id IS NOT NULL | Chave estrangeira. |
| `gh_linhas_atualizada_por` | não | atualizada_por_pessoa_id | atualizada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: GH-R01, GH-R02, GH-R04, GH-R05, GH-R10, GH-R13, GH-R14. Decisões pendentes e lacunas citadas: L-21.

### gh_linha_docentes

| Atributo | Valor |
|---|---|
| Domínio | Grade Horária |
| Módulo | gh |
| Finalidade | Docentes que ministram a disciplina naquela linha, em ordem (coluna H, lista vinda do cadastro de docentes). |
| Classe | N1 (o nome do docente sai de pes_pessoas e é divulgado pela grade pública, como no legado: "Pessoal (função pública docente)") |
| Retenção | Permanente, junto da grade. |
| Origem | Coluna H ("Docente(s) ministrante(s)") e aba oculta DataBase (IMPORTRANGE da planilha de docentes). Nome que não corresponde a nenhuma pessoa vira divergência da migração. |
| Consumidores | Grade pública, telas das secretarias. |
| Atualização | GH.LINHA.SALVAR. |
| Exclusão | Sim, quando a secretaria tira o docente da linha (o histórico fica em aud_alteracoes). |
| Migration | 0030_gh_grade_horaria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `linha_id` | TEXT | não |  | PK; FK → gh_linhas.id | N0 | Linha da grade. |
| `ordem` | INTEGER | não |  | PK | N0 | Ordem de exibição. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Docente (pessoa com vínculo DOCENTE vigente, conferido pelo serviço). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ordem`: `typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 20`
- tabela: `PRIMARY KEY (linha_id, ordem)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (linha_id) | gh_linhas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_linha_docentes_pessoa` | sim | linha_id, pessoa_id | — | O mesmo docente não aparece duas vezes na linha. |
| `gh_linha_docentes_por_pessoa` | não | pessoa_id | — | Chave estrangeira; disciplinas de um docente. |

### gh_escopos_edicao

| Atributo | Valor |
|---|---|
| Domínio | Grade Horária |
| Módulo | gh |
| Finalidade | Grupos (abas) que cada atribuição do perfil SECRETARIA pode preencher (GH-R07). É a permissão por recurso: o perfil dá a operação, o escopo diz em quais abas. |
| Classe | N1 |
| Retenção | A da atribuição. |
| Origem | Aba Acesso da planilha das secretarias (uma linha por aba com os e-mails autorizados), aplicada pelo Protecao.gs de hora em hora. |
| Consumidores | Autorização de GH.LINHA.SALVAR. |
| Atualização | GH.ESCOPO.SALVAR. |
| Exclusão | Sim, ao tirar a aba do escopo (fica o evento de auditoria); a atribuição revogada já não vale, com ou sem escopo. |
| Migration | 0030_gh_grade_horaria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `atribuicao_id` | TEXT | não |  | PK; FK → ace_atribuicoes.id | N1 | Atribuição do perfil SECRETARIA no módulo gh. |
| `grupo_codigo` | TEXT | não |  | PK; FK → gh_grupos.codigo | N0 | Aba que pode ser preenchida. |
| `definido_em` | TEXT | não |  |  | N1 | Instante (UTC). |
| `definido_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem definiu; NULL só na migração. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `definido_em`: `definido_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (atribuicao_id, grupo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (definido_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (grupo_codigo) | gh_grupos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (atribuicao_id) | ace_atribuicoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_escopos_edicao_grupo` | não | grupo_codigo | — | Chave estrangeira; quem preenche uma aba. |
| `gh_escopos_edicao_definido_por` | não | definido_por_pessoa_id | definido_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: GH-R07. Decisões pendentes e lacunas citadas: —.

## 40_mig.sql

Futura migration: `0040_mig_migracao_legado.sql`. Linhas de referência semeadas: ace_operacoes (5), ace_perfil_operacoes (6), ace_perfis (2).

### mig_fontes

| Atributo | Valor |
|---|---|
| Domínio | Migração |
| Módulo | mig |
| Finalidade | Catálogo das fontes do legado que podem ser migradas: planilha (pela chave lógica do ID_INDEX) e aba, como as colunas são lidas e o módulo de destino. |
| Classe | N0 |
| Retenção | Permanente (documenta de onde vieram os dados). |
| Origem | INVENTARIO_LEGADO.md (chaves do ID_INDEX e abas). Os IDs reais das planilhas não ficam aqui nem no Git: o adaptador os resolve pelo ID_INDEX. |
| Consumidores | mig_lotes, relatórios de migração. |
| Atualização | MIG.FONTE.SALVAR. |
| Exclusão | Nunca; fonte que não será migrada fica com ativa = 0. |
| Migration | 0040_mig_migracao_legado.sql (proposta) |
| Referenciada por | mig_lotes (fonte_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código da fonte (ex.: ABERTURA_HABILITACOES_RESPOSTAS_2). |
| `chave_id_index` | TEXT | não |  |  | N0 | Chave lógica no ID_INDEX do legado (ex.: ABERTURA_HABILITACOES). |
| `tipo_recurso` | TEXT | não |  |  | N0 | Tipo do recurso no Drive. |
| `aba` | TEXT | sim |  |  | N0 | Título da aba lida; NULL quando a fonte é a pasta ou o arquivo inteiro. |
| `leitura_colunas` | TEXT | sim |  |  | N0 | Como o legado lê as colunas: pelo título ou pela posição (posição é risco, L-06). |
| `modulo_destino_codigo` | TEXT | não |  | FK → sis_modulos.codigo | N0 | Módulo que recebe os dados. |
| `descricao` | TEXT | não |  |  | N0 | O que a fonte contém. |
| `ativa` | INTEGER | não | 1 |  | N0 | 0 = não será migrada (arquivada ou só indexada). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 80 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `chave_id_index`: `length(chave_id_index) BETWEEN 3 AND 80 AND chave_id_index NOT GLOB '*[^A-Z0-9_]*'`
- `tipo_recurso`: `tipo_recurso IN ('PLANILHA', 'PASTA', 'DOCUMENTO')`
- `aba`: `aba IS NULL OR length(aba) BETWEEN 1 AND 100`
- `leitura_colunas`: `leitura_colunas IS NULL OR leitura_colunas IN ('TITULO', 'POSICAO')`
- `descricao`: `length(descricao) BETWEEN 10 AND 500`
- `ativa`: `ativa IN (0, 1)`
- tabela: `UNIQUE (chave_id_index, aba)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (modulo_destino_codigo) | sis_modulos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `mig_fontes_modulo` | não | modulo_destino_codigo | — | Chave estrangeira. |

Regras citadas: —. Decisões pendentes e lacunas citadas: L-06.

### mig_lotes

| Atributo | Valor |
|---|---|
| Domínio | Migração |
| Módulo | mig |
| Finalidade | Cada passada de migração sobre uma fonte: diagnóstico (só lê e conta), ensaio (grava num banco de ensaio) ou execução (grava no banco de destino), com o resumo do instantâneo lido. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Padrão do legado para migrações (diagnóstico, simulação e execução explícita: migração do Registro ID das habilitações, migrarDisciplinasParaBaseUnica). |
| Consumidores | mig_origens, mig_divergencias, relatório de aceite da migração. |
| Atualização | MIG.LOTE.EXECUTAR (inclui e encerra o lote). |
| Exclusão | Não. |
| Migration | 0040_mig_migracao_legado.sql (proposta) |
| Referenciada por | mig_divergencias (lote_id), mig_lotes (substitui_lote_id), mig_origens (lote_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `fonte_codigo` | TEXT | não |  | FK → mig_fontes.codigo | N0 | Fonte lida. |
| `modo` | TEXT | não |  |  | N0 | DIAGNOSTICO não grava dados de domínio; ENSAIO só no banco de ensaio (DP-18); EXECUCAO no banco de destino. |
| `fonte_sha256` | TEXT | não |  |  | N1 | SHA-256 do arquivo exportado da fonte que o lote leu (identifica o instantâneo sem guardá-lo). |
| `fonte_exportada_em` | TEXT | não |  |  | N1 | Instante da exportação lida (UTC). |
| `regras` | TEXT | sim |  |  | N0 | Regras aplicadas na transformação (ex.: MIG-R01, MIG-R05, PES-R03). |
| `substitui_lote_id` | TEXT | sim |  | FK → mig_lotes.id | N1 | Lote anterior da mesma fonte que este refaz. |
| `estado` | TEXT | não |  |  | N1 | Situação. |
| `linhas_lidas` | INTEGER | não | 0 |  | N1 | Linhas da fonte lidas. |
| `linhas_gravadas` | INTEGER | não | 0 |  | N1 | Linhas que viraram registros. |
| `linhas_ignoradas` | INTEGER | não | 0 |  | N1 | Linhas que não são registro pela regra do legado (ex.: sem Nome, HAB-R02). |
| `divergencias` | INTEGER | não | 0 |  | N1 | Divergências abertas pelo lote. |
| `iniciado_em` | TEXT | não |  |  | N1 | Início (UTC). |
| `concluido_em` | TEXT | sim |  |  | N1 | Fim (UTC). |
| `executado_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem rodou o lote. |
| `observacao` | TEXT | sim |  |  | N1 | Notas do lote, sem dado pessoal. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `modo`: `modo IN ('DIAGNOSTICO', 'ENSAIO', 'EXECUCAO')`
- `fonte_sha256`: `length(fonte_sha256) = 64 AND fonte_sha256 NOT GLOB '*[^0-9a-f]*'`
- `fonte_exportada_em`: `fonte_exportada_em GLOB '????-??-??T??:??:??.???Z'`
- `regras`: `regras IS NULL OR length(regras) <= 500`
- `substitui_lote_id`: `substitui_lote_id IS NULL OR substitui_lote_id <> id`
- `estado`: `estado IN ('EM_ANDAMENTO', 'CONCLUIDO', 'INTERROMPIDO', 'FALHOU')`
- `linhas_lidas`: `typeof(linhas_lidas) = 'integer' AND linhas_lidas >= 0`
- `linhas_gravadas`: `typeof(linhas_gravadas) = 'integer' AND linhas_gravadas >= 0`
- `linhas_ignoradas`: `typeof(linhas_ignoradas) = 'integer' AND linhas_ignoradas >= 0`
- `divergencias`: `typeof(divergencias) = 'integer' AND divergencias >= 0`
- `iniciado_em`: `iniciado_em GLOB '????-??-??T??:??:??.???Z'`
- `concluido_em`: `concluido_em IS NULL OR concluido_em GLOB '????-??-??T??:??:??.???Z'`
- `observacao`: `observacao IS NULL OR length(observacao) <= 1000`
- tabela: `CHECK ((estado = 'EM_ANDAMENTO') = (concluido_em IS NULL))`
- tabela: `CHECK (modo <> 'DIAGNOSTICO' OR linhas_gravadas = 0)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (executado_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (substitui_lote_id) | mig_lotes (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (fonte_codigo) | mig_fontes (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `mig_lotes_fonte` | não | fonte_codigo, iniciado_em | — | Chave estrangeira; lotes de uma fonte em ordem. |
| `mig_lotes_substitui` | não | substitui_lote_id | substitui_lote_id IS NOT NULL | Chave estrangeira. |
| `mig_lotes_executado_por` | não | executado_por_pessoa_id | — | Chave estrangeira. |
| `mig_lotes_execucao_unica` | sim | fonte_codigo, fonte_sha256 | modo = 'EXECUCAO' AND estado = 'CONCLUIDO' | Uma execução concluída por instantâneo da fonte: repetir a mesma execução é recusado (MIG-R06). |
| `mig_lotes_em_andamento` | sim | fonte_codigo | estado = 'EM_ANDAMENTO' | Um lote em andamento por fonte: dois lotes nunca gravam a mesma fonte ao mesmo tempo (MIG-R06). |

Regras citadas: HAB-R02, MIG-R01, MIG-R05, PES-R03. Decisões pendentes e lacunas citadas: DP-18.

### mig_origens

| Atributo | Valor |
|---|---|
| Domínio | Migração |
| Módulo | mig |
| Finalidade | Linhagem: cada registro migrado aponta o lote e a linha da fonte de onde veio (MIG-R03). Um registro pode vir de várias linhas (ex.: um pedido da Exclusão com uma linha por disciplina) e uma linha pode gerar vários registros. |
| Classe | N1 |
| Retenção | Permanente (enquanto o registro existir; prazos de DP-11). |
| Origem | Gerada pelo próprio lote. |
| Consumidores | Conferência e aceite da migração, investigação de divergências. |
| Atualização | Só inclusão. |
| Exclusão | Não. |
| Migration | 0040_mig_migracao_legado.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Número sequencial. |
| `lote_id` | TEXT | não |  | FK → mig_lotes.id | N1 | Lote que gravou o registro. |
| `tabela_destino` | TEXT | não |  |  | N0 | Tabela do registro gravado (referência polimórfica de infraestrutura, MODELO_LOGICO.md §2.9). |
| `registro_id` | TEXT | não |  |  | N1 | Chave do registro gravado. |
| `linha_origem` | INTEGER | sim |  |  | N1 | Número da linha na aba de origem; NULL quando o registro foi derivado de várias linhas sem uma principal. |
| `chave_origem` | TEXT | sim |  |  | N1 | Identificador do registro na fonte (Registro ID, Pedido ID, protocolo). Nunca Nº USP, e-mail ou nome. |
| `gravado_em` | TEXT | não |  |  | N1 | Instante (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tabela_destino`: `length(tabela_destino) BETWEEN 4 AND 64 AND tabela_destino NOT GLOB '*[^a-z0-9_]*'`
- `registro_id`: `length(registro_id) BETWEEN 1 AND 64`
- `linha_origem`: `linha_origem IS NULL OR (typeof(linha_origem) = 'integer' AND linha_origem >= 1)`
- `chave_origem`: `chave_origem IS NULL OR length(chave_origem) BETWEEN 1 AND 100`
- `gravado_em`: `gravado_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (lote_id) | mig_lotes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `mig_origens_registro` | não | tabela_destino, registro_id | — | De onde veio um registro. |
| `mig_origens_lote` | não | lote_id, linha_origem | — | Chave estrangeira; o que um lote gravou. |

Regras citadas: MIG-R03. Decisões pendentes e lacunas citadas: DP-11.

### mig_divergencias

| Atributo | Valor |
|---|---|
| Domínio | Migração |
| Módulo | mig |
| Finalidade | Problemas que a migração não resolve sozinha (MIG-R04): código de disciplina desconhecido, pessoa não encontrada ou ambígua, valor fora do domínio, duplicidade, conflito entre fontes. Cada uma exige decisão registrada (MIG-R01). |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Gerada pelo lote. Não copia o valor da célula: aponta fonte, linha e coluna, e a equipe consulta a planilha arquivada (minimização). |
| Consumidores | Equipe da migração, relatório de aceite. |
| Atualização | MIG.DIVERGENCIA.RESOLVER. |
| Exclusão | Não. |
| Migration | 0040_mig_migracao_legado.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `lote_id` | TEXT | não |  | FK → mig_lotes.id | N1 | Lote que encontrou. |
| `linha_origem` | INTEGER | sim |  |  | N1 | Linha na aba de origem. |
| `coluna_origem` | TEXT | sim |  |  | N0 | Título (ou letra) da coluna. |
| `chave_origem` | TEXT | sim |  |  | N1 | Identificador do registro na fonte, quando houver. |
| `codigo` | TEXT | não |  |  | N0 | Tipo (ex.: DISCIPLINA_DESCONHECIDA, PESSOA_NAO_ENCONTRADA, PESSOA_AMBIGUA, VALOR_FORA_DO_DOMINIO, DUPLICIDADE, CONFLITO_ENTRE_FONTES). |
| `regra_codigo` | TEXT | sim |  |  | N0 | Regra envolvida (ex.: PES-R03). |
| `descricao` | TEXT | não |  |  | N1 | O que foi encontrado, sem dado pessoal. |
| `estado` | TEXT | não |  |  | N1 | RESOLVIDA = corrigida com decisão registrada; ACEITA = segue como está, com justificativa. |
| `resolucao` | TEXT | sim |  |  | N1 | Decisão tomada, sem dado pessoal. |
| `resolvida_em` | TEXT | sim |  |  | N1 | Instante (UTC). |
| `resolvida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem decidiu. |
| `tabela_destino` | TEXT | sim |  |  | N0 | Tabela do registro afetado pela decisão, se houver. |
| `registro_id` | TEXT | sim |  |  | N1 | Registro afetado. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `linha_origem`: `linha_origem IS NULL OR (typeof(linha_origem) = 'integer' AND linha_origem >= 1)`
- `coluna_origem`: `coluna_origem IS NULL OR length(coluna_origem) BETWEEN 1 AND 120`
- `chave_origem`: `chave_origem IS NULL OR length(chave_origem) BETWEEN 1 AND 100`
- `codigo`: `length(codigo) BETWEEN 3 AND 60 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `regra_codigo`: `regra_codigo IS NULL OR (length(regra_codigo) BETWEEN 6 AND 12 AND regra_codigo GLOB '[A-Z]*-R[0-9]*')`
- `descricao`: `length(descricao) BETWEEN 10 AND 1000`
- `estado`: `estado IN ('ABERTA', 'RESOLVIDA', 'ACEITA')`
- `resolucao`: `resolucao IS NULL OR length(resolucao) <= 1000`
- `resolvida_em`: `resolvida_em IS NULL OR resolvida_em GLOB '????-??-??T??:??:??.???Z'`
- `tabela_destino`: `tabela_destino IS NULL OR (length(tabela_destino) BETWEEN 4 AND 64 AND tabela_destino NOT GLOB '*[^a-z0-9_]*')`
- `registro_id`: `registro_id IS NULL OR length(registro_id) BETWEEN 1 AND 64`
- tabela: `CHECK ((estado = 'ABERTA') = (resolvida_em IS NULL))`
- tabela: `CHECK (estado = 'ABERTA' OR (resolvida_por_pessoa_id IS NOT NULL AND resolucao IS NOT NULL))`
- tabela: `CHECK ((tabela_destino IS NULL) = (registro_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (resolvida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (lote_id) | mig_lotes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `mig_divergencias_lote` | não | lote_id, estado | — | Chave estrangeira; abertas de um lote. |
| `mig_divergencias_abertas` | não | codigo | estado = 'ABERTA' | Fila de decisões por tipo. |
| `mig_divergencias_resolvida_por` | não | resolvida_por_pessoa_id | resolvida_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: MIG-R01, MIG-R04, PES-R03. Decisões pendentes e lacunas citadas: —.

### mig_equivalencias

| Atributo | Valor |
|---|---|
| Domínio | Migração |
| Módulo | mig |
| Finalidade | Tabela de equivalência de valores de texto do legado para códigos e chaves da plataforma (ex.: "Bacharelado em Psicologia" → habilitação; "Concluído" → CONCLUIDO; "Segunda-Feira" → SEG). Só para domínios sem dado pessoal: pessoas são encontradas pelas regras de PES-R03 no ensaio, nunca por tabela de nomes. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Levantamento dos valores distintos de cada coluna no diagnóstico. |
| Consumidores | Lotes de migração. |
| Atualização | MIG.EQUIVALENCIA.SALVAR. |
| Exclusão | Não; equivalência errada é corrigida e o lote refeito (substitui_lote_id). |
| Migration | 0040_mig_migracao_legado.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `dominio` | TEXT | não |  | PK | N0 | Domínio (ex.: HABILITACAO_TEXTO, SITUACAO_HAB, DIA_SEMANA). |
| `valor_legado_normalizado` | TEXT | não |  | PK | N0 | Valor do legado normalizado (minúsculas, sem espaço nas pontas). |
| `valor_legado_exemplo` | TEXT | não |  |  | N0 | O valor como apareceu. |
| `valor_plataforma` | TEXT | não |  |  | N0 | Código ou chave na plataforma. |
| `observacao` | TEXT | sim |  |  | N0 | Justificativa. |
| `definida_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `definida_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem definiu. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `dominio`: `length(dominio) BETWEEN 3 AND 60 AND dominio NOT GLOB '*[^A-Z0-9_]*'`
- `valor_legado_normalizado`: `length(valor_legado_normalizado) BETWEEN 1 AND 500 AND valor_legado_normalizado = lower(trim(valor_legado_normalizado))`
- `valor_legado_exemplo`: `length(valor_legado_exemplo) BETWEEN 1 AND 500`
- `valor_plataforma`: `length(valor_plataforma) BETWEEN 1 AND 64`
- `observacao`: `observacao IS NULL OR length(observacao) <= 500`
- `definida_em`: `definida_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (dominio, valor_legado_normalizado)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (definida_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `mig_equivalencias_definida_por` | não | definida_por_pessoa_id | — | Chave estrangeira. |

Regras citadas: PES-R03. Decisões pendentes e lacunas citadas: —.

### Gatilho mig_origens_sem_alteracao

BEFORE UPDATE em `mig_origens`.

### Gatilho mig_origens_sem_exclusao

BEFORE DELETE em `mig_origens`.

## 41_ace.sql

Futura migration: `0041_ace_sessoes_e_entradas.sql`. Linhas de referência semeadas: ace_operacoes (1).

### ace_entradas_recusadas

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Login recusado antes de existir conta na plataforma: token do Google com assinatura válida, mas de outro cliente, vencido, com e-mail não verificado ou de domínio não permitido (ACE-R02). Não guarda e-mail nem sujeito: só o motivo, o portal e, na recusa por domínio, o domínio informado. Fica fora de aud_eventos porque o evento da trilha exige a conta que agiu no canal API; token malformado ou com assinatura inválida não é gravado (só o log do Worker, sem o token), para que tráfego forjado não gaste escrita. |
| Classe | N1 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11); proposta: o prazo da navegação (30 dias, DP-10), por ser registro de uso sem conta. |
| Origem | Novo (pacote P3). No legado, a conta fora do domínio nem chega ao Apps Script (publicação restrita ao domínio). |
| Consumidores | Painel técnico (entradas recusadas por motivo), revisão de segurança. |
| Atualização | Só inserção, pelo Worker, na recusa do token (ACE.SESSAO.INICIAR). |
| Exclusão | Pela rotina de limpeza, depois do prazo que a DP-11 fixar. |
| Migration | 0041_ace_sessoes_e_entradas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `recebido_em` | TEXT | não |  |  | N1 | Chegada ao servidor (UTC), pelo relógio do banco. |
| `portal` | TEXT | não |  |  | N1 | Portal da tentativa. |
| `motivo_codigo` | TEXT | não |  |  | N1 | Por que o token foi recusado. |
| `dominio_hospedado` | TEXT | sim |  |  | N1 | Claim hd informado, só na recusa por domínio (NULL = conta sem domínio Workspace). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `recebido_em`: `recebido_em GLOB '????-??-??T??:??:??.???Z'`
- `portal`: `portal IN ('ALUNO', 'EQUIPE')`
- `motivo_codigo`: `motivo_codigo IN ('EMISSOR_INCORRETO', 'CLIENTE_INCORRETO', 'TOKEN_EXPIRADO', 'EMAIL_NAO_VERIFICADO', 'DOMINIO_NAO_PERMITIDO')`
- `dominio_hospedado`: `dominio_hospedado IS NULL OR length(dominio_hospedado) <= 253`
- tabela: `CHECK (motivo_codigo = 'DOMINIO_NAO_PERMITIDO' OR dominio_hospedado IS NULL)`

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_entradas_recusadas_recebido` | não | recebido_em | — | Consulta por período e limpeza. |

Regras citadas: ACE-R02. Decisões pendentes e lacunas citadas: DP-10, DP-11.

## 42_int.sql

Futura migration: `0042_int_reserva_por_tentativa.sql`. Linhas de referência semeadas: int_cliente_tipos (7), int_clientes (1).

## 43_aud.sql

Futura migration: `0043_aud_expurgo_da_navegacao.sql`. Linhas de referência semeadas: ace_operacoes (1).

## 44_doc.sql

Futura migration: `0044_doc_bilhetes_de_envio.sql`. Linhas de referência semeadas: ace_operacoes (3).

### doc_bilhetes

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Bilhete de uso único que autoriza o adaptador a receber da página um arquivo já registrado em doc_documentos (opção (c) da DP-08). O bilhete vai só à página, uma vez; o banco guarda o SHA-256 dele. |
| Classe | N4 |
| Retenção | Técnica: o bilhete usado ou vencido não autoriza mais nada; prazo de guarda A VALIDAR INSTITUCIONALMENTE (DP-11). |
| Origem | Novo (pacote P3, ensaio da DP-08). No legado, o arquivo vai do formulário ao Drive pelo próprio Apps Script. |
| Consumidores | Adaptador (uso e conclusão), reconciliação (documento parado em AGUARDANDO_TRANSFERENCIA). |
| Atualização | Inserção por DOC.BILHETE.EMITIR; usado_em por DOC.BILHETE.USAR; concluido_em por DOC.BILHETE.CONCLUIR. |
| Exclusão | Não. |
| Migration | 0044_doc_bilhetes_de_envio.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `documento_id` | TEXT | não |  | FK → doc_documentos.id; única | N1 | Documento que o bilhete deixa enviar; um bilhete por documento. |
| `token_hash` | TEXT | não |  | única | N4 | SHA-256 do bilhete. O bilhete nunca é gravado. |
| `emitido_em` | TEXT | não |  |  | N1 | Emissão (UTC), pelo relógio do banco. |
| `expira_em` | TEXT | não |  |  | N1 | Fim da validade (UTC), exclusivo. |
| `usado_em` | TEXT | sim |  |  | N1 | Uso pelo adaptador (UTC); usado, não vale de novo. |
| `concluido_em` | TEXT | sim |  |  | N1 | Devolução do resultado pelo adaptador (UTC). |
| `transferencia_id` | TEXT | sim |  |  | N1 acrescida em 0045_doc_transferencia_do_bilhete.sql | Identificador (UUID) da transferência aberta pela última apresentação; NULL antes da primeira. |
| `transferencia_ate` | TEXT | sim |  |  | N1 acrescida em 0045_doc_transferencia_do_bilhete.sql | Fim (UTC, exclusivo) da transferência aberta; enquanto vale, outra apresentação é recusada. |
| `tentativas` | INTEGER | não | 0 |  | N1 acrescida em 0045_doc_transferencia_do_bilhete.sql | Apresentações que abriram transferência; o Worker recusa depois do limite. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `token_hash`: `length(token_hash) = 64 AND token_hash NOT GLOB '*[^0-9a-f]*'`
- `emitido_em`: `emitido_em GLOB '????-??-??T??:??:??.???Z'`
- `expira_em`: `expira_em GLOB '????-??-??T??:??:??.???Z'`
- `usado_em`: `usado_em IS NULL OR usado_em GLOB '????-??-??T??:??:??.???Z'`
- `concluido_em`: `concluido_em IS NULL OR concluido_em GLOB '????-??-??T??:??:??.???Z'`
- `transferencia_id`: `transferencia_id IS NULL OR (length(transferencia_id) = 36 AND transferencia_id NOT GLOB '*[^0-9a-f-]*' AND substr(transferencia_id, 9, 1) \|\| substr(transferencia_id, 14, 1) \|\| substr(transferencia_id, 19, 1) \|\| substr(transferencia_id, 24, 1) = '----' AND length(replace(transferencia_id, '-', '')) = 32)`
- `transferencia_ate`: `transferencia_ate IS NULL OR transferencia_ate GLOB '????-??-??T??:??:??.???Z'`
- `tentativas`: `tentativas >= 0`
- tabela: `CHECK (emitido_em < expira_em)`
- tabela: `CHECK (concluido_em IS NULL OR usado_em IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (documento_id) | doc_documentos (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-08, DP-11.

## 45_doc.sql

Futura migration: `0045_doc_transferencia_do_bilhete.sql`. Linhas de referência semeadas: ace_operacoes (1).

## 46_ace.sql

Futura migration: `0046_ace_admissoes_gmail.sql`. Linhas de referência semeadas: ace_operacoes (2), ace_perfil_operacoes (2).

### ace_admissoes

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Admissão de uma conta Gmail pessoal pela equipe (D-048): o e-mail verificado que pode entrar e a pessoa ou a unidade a que a conta fica vinculada. Até o primeiro acesso, a admissão não tem conta; no primeiro login válido, o Worker grava a conta criada (identidade_id), que fixa o sujeito Google. Uma admissão serve a uma conta só e não é reaproveitada. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). Admissão usada fica, porque explica de onde veio o vínculo da conta. |
| Origem | Novo (mandato 12). No legado não há conta fora do domínio institucional. |
| Consumidores | Worker (login pela rota do Gmail, guarda do ACE.SESSAO.INICIAR), Gestor de acessos. |
| Atualização | Inserção por ACE.ADMISSAO.CONCEDER; identidade_id e consumida_em no primeiro acesso (ACE.SESSAO.INICIAR); revogada_em por ACE.ADMISSAO.REVOGAR, que também bloqueia a conta, se já existir; pessoa_id na incorporação do cadastro (DP-26), só enquanto não usada. |
| Exclusão | Não. |
| Migration | 0046_ace_admissoes_gmail.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `email` | TEXT | não |  |  | N2 | E-mail @gmail.com admitido, como o Google o devolve no token (minúsculas; pontos e "+" não são normalizados). |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa a que a conta fica vinculada. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N1 | Unidade, para conta de setor (DP-02: só lê). |
| `admitida_em` | TEXT | não |  |  | N1 | Admissão (UTC), pelo relógio do banco. |
| `admitida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem admitiu; NULL só na admissão inicial pelo procedimento de manutenção (GOVERNANCA.md, seção 6). |
| `identidade_id` | TEXT | sim |  | FK → ace_identidades.id | N1 | Conta criada no primeiro acesso; fixa o sujeito Google. NULL até lá. |
| `consumida_em` | TEXT | sim |  |  | N1 | Primeiro acesso (UTC). |
| `revogada_em` | TEXT | sim |  |  | N1 | Revogação (UTC); revogada, não admite mais ninguém. |
| `revogada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem revogou. |
| `motivo_revogacao` | TEXT | sim |  |  | N1 | Motivo da revogação. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `email`: `length(email) BETWEEN 11 AND 74 AND email = lower(email) AND email = trim(email) AND email GLOB '?*@gmail.com' AND email NOT GLOB '*@*@*' AND email NOT GLOB '*[ ]*'`
- `admitida_em`: `admitida_em GLOB '????-??-??T??:??:??.???Z'`
- `consumida_em`: `consumida_em IS NULL OR consumida_em GLOB '????-??-??T??:??:??.???Z'`
- `revogada_em`: `revogada_em IS NULL OR revogada_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo_revogacao`: `motivo_revogacao IS NULL OR length(motivo_revogacao) <= 300`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK ((pessoa_id IS NULL) <> (unidade_id IS NULL))`
- tabela: `CHECK ((identidade_id IS NULL) = (consumida_em IS NULL))`
- tabela: `CHECK ((revogada_em IS NULL) = (motivo_revogacao IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (revogada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (identidade_id) | ace_identidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (admitida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_admissoes_email_vigente` | sim | email | revogada_em IS NULL | Uma admissão vigente por e-mail. |
| `ace_admissoes_identidade` | sim | identidade_id | identidade_id IS NOT NULL | Uma conta por admissão e uma admissão por conta. |
| `ace_admissoes_pessoa` | não | pessoa_id | pessoa_id IS NOT NULL | Chave estrangeira; incorporação do cadastro (DP-26). |
| `ace_admissoes_unidade` | não | unidade_id | unidade_id IS NOT NULL | Chave estrangeira. |
| `ace_admissoes_admitida_por` | não | admitida_por_pessoa_id | admitida_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `ace_admissoes_revogada_por` | não | revogada_por_pessoa_id | revogada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-02, DP-11, DP-26.

## 48_pes_gerenciador.sql

Futura migration: `0048_pes_gerenciador.sql`. Linhas de referência semeadas: ace_operacoes (8), ace_perfil_operacoes (13), ace_perfis (13), ins_tipos_unidade (1), sis_modulos (2).

### pes_contatos

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Pessoas |
| Módulo | pes |
| Finalidade | Define os contatos atuais sem apagar os endereços históricos. |
| Classe | N2 |
| Retenção | Permanente enquanto o cadastro existir; retenção institucional a validar. |
| Origem | Gerenciador de Pessoas; complemento da arquitetura de cadastro único. |
| Consumidores | Gerenciador de Pessoas e admissão ao portal beta. |
| Atualização | PES.FICHA.SALVAR no batch auditado. |
| Exclusão | Não. |
| Migration | 0048_pes_gerenciador.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `pessoa_id` | TEXT | não |  | PK; FK → pes_emails.pessoa_id, pes_pessoas.id; única | N1 | Pessoa dona dos contatos. |
| `email_usp` | TEXT | não |  | FK → pes_emails.endereco | N2 | E-mail institucional atual, pertencente à mesma pessoa. |
| `email_alternativo` | TEXT | sim |  | FK → pes_emails.endereco | N2 | E-mail alternativo atual; NULL quando não informado. |
| `telefone` | TEXT | sim |  |  | N2 acrescida em 0066_pes_telefones.sql | Telefone informado pela administração. Opcional. |
| `telefone_secundario` | TEXT | sim |  |  | N2 acrescida em 0066_pes_telefones.sql | Segundo telefone. Opcional e distinto do primeiro só na validação da ficha. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `telefone`: `telefone IS NULL OR length(telefone) BETWEEN 8 AND 20`
- `telefone_secundario`: `telefone_secundario IS NULL OR length(telefone_secundario) BETWEEN 8 AND 20`
- tabela: `FOREIGN KEY (email_usp, pessoa_id) REFERENCES pes_emails (endereco, pessoa_id)`
- tabela: `FOREIGN KEY (email_alternativo, pessoa_id) REFERENCES pes_emails (endereco, pessoa_id)`
- tabela: `CHECK (email_usp IS NOT email_alternativo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (email_alternativo, pessoa_id) | pes_emails (endereco, pessoa_id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (email_usp, pessoa_id) | pes_emails (endereco, pessoa_id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `pes_contatos_email_usp` | não | email_usp, pessoa_id | — | FK do contato institucional; procura pelo e-mail atual. |
| `pes_contatos_email_alternativo` | não | email_alternativo, pessoa_id | — | FK do contato alternativo. |

### ace_mestres

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Fixa pessoa e identidade verificadas da administração mestre, protegidas contra remoção acidental. |
| Classe | N2 |
| Retenção | Permanente enquanto o cadastro existir; retenção institucional a validar. |
| Origem | Gerenciador de Pessoas; complemento da arquitetura de cadastro único. |
| Consumidores | Guarda de perfis, ficha e preparo administrativo. |
| Atualização | Somente preparo explícito do operador após login Google conferido. |
| Exclusão | Não. |
| Migration | 0048_pes_gerenciador.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `pessoa_id` | TEXT | não |  | PK; FK → pes_pessoas.id; única | N1 | Pessoa administradora da instância. |
| `identidade_id` | TEXT | não |  | FK → ace_identidades.id; única | N1 | Identidade Google conferida; não é credencial. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante do preparo explícito, UTC. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (identidade_id) | ace_identidades (id) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

## 49_ace_portal_real.sql

Futura migration: `0049_ace_portal_real.sql`. Linhas de referência semeadas: ace_operacoes (4), ace_perfil_operacoes (41), ace_perfis (9).

### ace_portal_acessos

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Configuração de seções e menus por pessoa ou setor. |
| Classe | N2 |
| Retenção | Permanente; versões e autoria na auditoria. |
| Origem | Administração mestre. |
| Consumidores | Guarda das operações e menu do portal. |
| Atualização | ACE.PORTAL.CONFIGURAR. |
| Exclusão | Não; regra ausente no JSON significa herdar. |
| Migration | 0049_ace_portal_real.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | UUID da configuração. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id; única | N1 | Alvo pessoal. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id; única | N1 | Alvo institucional. |
| `regras_json` | TEXT | não |  |  | N1 | Mapa de recursos para nível 0, 1 ou 2. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |
| `atualizada_em` | TEXT | não |  |  | N1 | Instante do batch. |
| `atualizada_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Administração autora. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `CHECK((pessoa_id IS NOT NULL)+(unidade_id IS NOT NULL)=1)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (atualizada_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | 1:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | 1:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_portal_acessos_autor` | não | atualizada_por_pessoa_id | — | Consulta do responsável pela configuração. |

### ins_contatos_setor

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Caixa institucional de um setor, distinta de pessoa. |
| Classe | N2 |
| Retenção | Enquanto a unidade existir. |
| Origem | Planilha de servidores. |
| Consumidores | Ficha do setor e autenticação institucional. |
| Atualização | Importação conferida pelo operador. |
| Exclusão | Não. |
| Migration | 0049_ace_portal_real.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `email` | TEXT | não |  | PK; única | N2 | Endereço institucional verificado no cadastro. |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N1 | Setor dono da caixa. |
| `registrado_em` | TEXT | não |  |  | N1 | Instante da importação. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ins_contatos_setor_unidade` | não | unidade_id | — | Consulta dos contatos de um setor. |

### doc_pastas_importadas

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Documentos |
| Módulo | doc |
| Finalidade | Preserva todas as pastas candidatas do legado, sem escolher divergências. |
| Classe | N2 |
| Retenção | Permanente, como a referência da pasta. |
| Origem | Planilhas fornecidas pelo responsável. |
| Consumidores | Ficha administrativa e conferência da migração. |
| Atualização | Importação conferida; escolha da principal pela ficha. |
| Exclusão | Não. |
| Migration | 0049_ace_portal_real.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `pessoa_id` | TEXT | não |  | PK; FK → pes_pessoas.id | N1 | Titular. |
| `drive_pasta_id` | TEXT | não |  | PK | N2 | Referência do Drive, sem acesso ao arquivo. |
| `fonte_json` | TEXT | não |  |  | N2 | Referências das linhas de origem. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante da carga. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY(pessoa_id,drive_pasta_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

### pes_importacoes

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Pessoas |
| Módulo | pes |
| Finalidade | Identifica o lote privado e permite retomar a importação sem duplicar. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Operador da migração. |
| Consumidores | Conferência e retomada do operador. |
| Atualização | Operador, com prova do alvo e backup anterior. |
| Exclusão | Não. |
| Migration | 0049_ace_portal_real.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | SHA-256 do lote privado. |
| `estado` | TEXT | não |  |  | N1 | Estado da carga. |
| `pessoas` | INTEGER | não |  |  | N1 | Quantidade esperada. |
| `registrada_em` | TEXT | não |  |  | N1 | Início da carga. |
| `concluida_em` | TEXT | sim |  |  | N1 | Fecho conferido. |
| `responsavel_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Mestre preservado. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (responsavel_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `pes_importacoes_responsavel` | não | responsavel_pessoa_id | — | Consulta dos lotes do responsável. |

## 50_ins_formularios.sql

Futura migration: `0050_ins_formularios.sql`. Linhas de referência semeadas: ace_perfil_operacoes (2), ace_perfis (1).

## 51_trt_indeferimento.sql

Futura migration: `0051_trt_indeferimento.sql`. Linhas de referência semeadas: ace_operacoes (1), ace_perfil_operacoes (2), sol_estados (1).

## 54_pes_exportacao.sql

Futura migration: `0054_pes_exportacao.sql`. Linhas de referência semeadas: ace_operacoes (1), ace_perfil_operacoes (3).

## 59_doc.sql

Futura migration: `0059_doc_anexos_na_pasta_do_aluno.sql`. Linhas de referência semeadas: ace_operacoes (1), doc_finalidades_pasta (1), doc_tipo_formatos (3), doc_tipos (1).

### doc_solicitacao_documentos

| Atributo | Valor |
|---|---|
| Domínio | Transversal — Documentos |
| Módulo | doc |
| Finalidade | Anexos de cada pedido: o documento que o aluno (ou um setor parceiro, DOC-R09) enviou para um pedido. O módulo do formulário liga os anexos no envio do pedido; a equipe abre o pedido e vê os anexos. |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Novo. No legado, o formulário grava o arquivo na pasta do pedido ou do aluno e guarda o ID na linha da planilha. |
| Consumidores | Módulos dos formulários (envio e abertura do pedido), gerenciadores. |
| Atualização | Inserção pelo módulo do formulário, na mesma escrita do pedido. |
| Exclusão | Não (DOC-R04). |
| Migration | 0059_doc_anexos_na_pasta_do_aluno.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id | N1 | Pedido. |
| `documento_id` | TEXT | não |  | PK; FK → doc_documentos.id; única | N1 | Anexo; cada documento pertence a um pedido só. |
| `ordem` | INTEGER | não |  |  | N1 | Ordem em que o anexo aparece no pedido. |
| `ligado_em` | TEXT | não |  |  | N1 | Instante da ligação (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ordem`: `typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 50`
- `ligado_em`: `ligado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (solicitacao_id, documento_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (documento_id) | doc_documentos (id) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (solicitacao_id) | sol_solicitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `doc_solicitacao_documentos_documento` | não | documento_id | — | Chave estrangeira. |

Regras citadas: DOC-R04, DOC-R09. Decisões pendentes e lacunas citadas: —.

## 60_doc.sql

Futura migration: `0060_doc_anexos_dos_formularios.sql`. Linhas de referência semeadas: ace_operacoes (1).

## 61_col.sql

Futura migration: `0061_col_pedidos_colacao.sql`. Linhas de referência semeadas: ace_operacoes (9), col_configuracao (1), ins_servicos (1), sol_estados (7), sol_tipos (1).

### col_pedidos

| Atributo | Valor |
|---|---|
| Domínio | Colação de Grau |
| Módulo | col |
| Finalidade | Dados próprios do pedido de colação (subtipo de sol_solicitacoes): a colação pedida, a pasta provisória dos documentos e a marca de que a equipe começou a conferência, que fecha a correção do aluno (COL-R02). |
| Classe | N2 |
| Retenção | A mesma do pedido (DP-11). |
| Origem | Aba PROTOCOLOS de PEDIDOS_COLACAO (Colação, Pasta do protocolo); Protocolo ID vira o id do pedido. conferencia_iniciada_em: na migração, gravada pelo programa de dip junto com a etapa DADOS_PESSOAIS, quando "Status — Dados Pessoais" está preenchido na linha do Registro ID. |
| Consumidores | col_versoes, dip_encaminhamentos, dip_processos; COL.FORMULARIO.ABRIR e COL.PEDIDO.CORRIGIR (correção ainda possível). |
| Atualização | Criação no envio; versao_conteudo_atual sobe a cada correção aceita. conferencia_iniciada_em é preenchida uma vez, pelo módulo dip através do repositório de col, no batch que grava a primeira linha da etapa DADOS_PESSOAIS do processo ligado (ARQUITETURA.md, seção 4, R5), e não volta (L-23). |
| Exclusão | Não. |
| Migration | 0061_col_pedidos_colacao.sql (proposta) |
| Referenciada por | col_versoes (solicitacao_id), dip_processos (solicitacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido (Protocolo ID do legado). |
| `tipo_codigo` | TEXT | não | 'COL' | FK → sol_solicitacoes.tipo_codigo | N0 | Fixo (chave composta). |
| `ensaio` | INTEGER | não | 0 |  | N1 | Marca imutável de ensaio do recebimento; liberação posterior não o converte em pedido real. |
| `colacao_periodo_id` | TEXT | não |  | FK → ins_periodos_letivos.id | N0 | Colação pedida (semestre AAAAS). |
| `pasta_id` | TEXT | sim |  | FK → doc_pastas.id | N1 | Pasta provisória do pedido ("<protocolo> · <8 primeiros do id>", decisão de 11/11/2026). |
| `versao_conteudo_atual` | INTEGER | não | 1 |  | N1 | Última versão do conteúdo enviada pelo aluno. |
| `conferencia_iniciada_em` | TEXT | sim |  |  | N1 | Primeira gravação da etapa DADOS_PESSOAIS no processo de diploma (DIP-R02), escrita por dip; preenchida, a correção do aluno é recusada (COL-R02). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo_codigo`: `tipo_codigo = 'COL'`
- `versao_conteudo_atual`: `typeof(versao_conteudo_atual) = 'integer' AND versao_conteudo_atual >= 1`
- `conferencia_iniciada_em`: `conferencia_iniciada_em IS NULL OR conferencia_iniciada_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pasta_id) | doc_pastas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (colacao_periodo_id) | ins_periodos_letivos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `col_pedidos_colacao` | não | colacao_periodo_id | — | Chave estrangeira; pedidos de uma colação. Um pedido ativo por conta e colação (COL-R04) é conferido por inserção guardada (INTEGRIDADE_E_CONCORRENCIA.md, seção 4). |
| `col_pedidos_pasta` | não | pasta_id | pasta_id IS NOT NULL | Chave estrangeira. |

Regras citadas: COL-R02, DIP-R02. Decisões pendentes e lacunas citadas: DP-11, L-23.

### col_versoes

| Atributo | Valor |
|---|---|
| Domínio | Colação de Grau |
| Módulo | col |
| Finalidade | Cada versão do conteúdo do pedido (envio e correções), com os dados declarados em colunas próprias. Correção sem nenhuma mudança é recusada (COL-R03); correção só com prazo aberto e conferência ainda não iniciada (D3, COL-R02). |
| Classe | N2 |
| Retenção | A mesma do pedido (DP-11). |
| Origem | Aba VERSOES de PEDIDOS_COLACAO (Protocolo ID, Versão, Chave de envio, E-mail da sessão, Enviada em, Dados do pedido em JSON com as chaves do legado) e os campos do formulário que o legado leva à aba Diplomas. |
| Consumidores | dip_encaminhamentos (versão encaminhada), COL.FORMULARIO.ABRIR (pedido ativo), COL.PEDIDO.ABRIR (equipe). A fila de identificação e Meus pedidos não leem esta tabela: os dados da identificação pendente ficam em sol_solicitacoes (R5). |
| Atualização | Só inserção (COL.PEDIDO.ENVIAR e COL.PEDIDO.CORRIGIR). |
| Exclusão | Nunca. |
| Migration | 0061_col_pedidos_colacao.sql (proposta) |
| Referenciada por | col_documentos (solicitacao_id, versao), col_versao_habilitacoes (solicitacao_id, versao), dip_encaminhamentos (solicitacao_id, versao) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `observacoes` | TEXT | sim |  |  | N3 | Texto declarado nesta versão, inclusive a retirada de texto anterior. |
| `divergencia` | INTEGER | não | 0 |  | N1 | Divergência declarada pelo aluno; não confirma cadastro. |
| `solicitacao_id` | TEXT | não |  | PK; FK → col_pedidos.solicitacao_id | N1 | Pedido. |
| `versao` | INTEGER | não |  | PK | N1 | 1 no envio; +1 a cada correção. |
| `envio_impressao` | TEXT | não |  |  | N1 | Impressão da operação para idempotência. |
| `conteudo_impressao` | TEXT | não |  |  | N1 | Impressão dos dados e documentos declarados para recusar correção sem mudança. |
| `chave_envio` | TEXT | não |  | única | N1 | Chave da página para esta versão (a mesma chave devolve a mesma versão). |
| `enviada_em` | TEXT | não |  |  | N1 | Instante do servidor (UTC). |
| `identidade_id` | TEXT | sim |  | FK → ace_identidades.id | N1 | Conta que enviou; NULL só em versão migrada. |
| `email_sessao` | TEXT | não |  |  | N2 | E-mail da sessão. |
| `nome_informado` | TEXT | sim |  |  | N2 | Nome digitado (sem cadastro confirmado). |
| `numero_usp_informado` | TEXT | sim |  |  | N2 | Nº USP digitado. |
| `ingresso_ano_informado` | INTEGER | sim |  |  | N2 | Ano de ingresso (o formulário aceita 1950 até o ano seguinte, COL-R08). |
| `rg_numero` | TEXT | sim |  |  | N2 | Nº do RG ou CIN. Nunca vai no recibo (COL-R12). |
| `telefone_celular` | TEXT | sim |  |  | N2 | Telefone celular (obrigatório na API, COL-R07). |
| `email_alternativo` | TEXT | sim |  |  | N2 | E-mail alternativo (obrigatório na API, COL-R07). |
| `por_procuracao` | INTEGER | não | 0 |  | N2 | "Colação por Procuração?". |
| `procurador_nome` | TEXT | sim |  |  | N2 | Nome do procurador. |
| `procurador_documento` | TEXT | sim |  |  | N2 | RG/CIN do procurador. |
| `colacao_antecipada` | INTEGER | não | 0 |  | N2 | "Colação Antecipada?". |
| `permanecera_matriculado` | INTEGER | sim |  |  | N2 | "Permanecerá Matriculado?". |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `envio_impressao`: `length(envio_impressao)=64`
- `conteudo_impressao`: `length(conteudo_impressao)=64`
- `chave_envio`: `length(chave_envio) BETWEEN 8 AND 64`
- `enviada_em`: `enviada_em GLOB '????-??-??T??:??:??.???Z'`
- `email_sessao`: `length(email_sessao) BETWEEN 6 AND 254 AND email_sessao = lower(email_sessao)`
- `nome_informado`: `nome_informado IS NULL OR length(nome_informado) BETWEEN 1 AND 500`
- `numero_usp_informado`: `numero_usp_informado IS NULL OR (length(numero_usp_informado) BETWEEN 1 AND 15 AND numero_usp_informado NOT GLOB '*[^0-9]*')`
- `ingresso_ano_informado`: `ingresso_ano_informado IS NULL OR (typeof(ingresso_ano_informado) = 'integer' AND ingresso_ano_informado BETWEEN 1900 AND 2200)`
- `rg_numero`: `rg_numero IS NULL OR length(rg_numero) BETWEEN 1 AND 30`
- `telefone_celular`: `telefone_celular IS NULL OR length(telefone_celular) BETWEEN 8 AND 30`
- `email_alternativo`: `email_alternativo IS NULL OR (length(email_alternativo) BETWEEN 6 AND 254 AND email_alternativo GLOB '?*@?*.?*')`
- `por_procuracao`: `por_procuracao IN (0, 1)`
- `procurador_nome`: `procurador_nome IS NULL OR length(procurador_nome) BETWEEN 1 AND 500`
- `procurador_documento`: `procurador_documento IS NULL OR length(procurador_documento) BETWEEN 1 AND 30`
- `colacao_antecipada`: `colacao_antecipada IN (0, 1)`
- `permanecera_matriculado`: `permanecera_matriculado IS NULL OR permanecera_matriculado IN (0, 1)`
- tabela: `PRIMARY KEY (solicitacao_id, versao)`
- tabela: `CHECK (por_procuracao = 0 OR (procurador_nome IS NOT NULL AND procurador_documento IS NOT NULL))`
- tabela: `CHECK (por_procuracao = 1 OR (procurador_nome IS NULL AND procurador_documento IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (identidade_id) | ace_identidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitacao_id) | col_pedidos (solicitacao_id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `col_versoes_identidade` | não | identidade_id | identidade_id IS NOT NULL | Chave estrangeira. |

Regras citadas: COL-R02, COL-R03, COL-R07, COL-R08, COL-R12. Decisões pendentes e lacunas citadas: DP-11.

### col_versao_habilitacoes

| Atributo | Valor |
|---|---|
| Domínio | Colação de Grau |
| Módulo | col |
| Finalidade | Situação declarada de cada habilitação numa versão do pedido: concluída (com ano) ou pendente. A chave impede declarar a mesma habilitação como concluída e pendente (COL-R05). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Campos do formulário levados à aba Diplomas: "Habilitação(ões) solicitada(s)", "{Bacharelado \| Licenciatura \| Formação de Psicólogo(a)} — concluiu?/ano", "Habilitação(ões) Pendente(s)" (texto separado por vírgula). A equivalência "solicitada = concluída" é conferida na migração. |
| Consumidores | dip_habilitacoes (cópia no encaminhamento), conferência da equipe. |
| Atualização | Só inserção, com a versão. |
| Exclusão | Nunca. |
| Migration | 0061_col_pedidos_colacao.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → col_versoes.solicitacao_id | N1 | Pedido. |
| `versao` | INTEGER | não |  | PK; FK → col_versoes.versao | N1 | Versão. |
| `habilitacao_id` | TEXT | não |  | PK; FK → ins_habilitacoes.id | N0 | Habilitação. |
| `situacao_declarada` | TEXT | não |  |  | N2 | O que o aluno declarou. |
| `ano_conclusao` | INTEGER | sim |  |  | N2 | Ano de conclusão declarado. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `situacao_declarada`: `situacao_declarada IN ('CONCLUIDA', 'PENDENTE')`
- `ano_conclusao`: `ano_conclusao IS NULL OR (typeof(ano_conclusao) = 'integer' AND ano_conclusao BETWEEN 1900 AND 2200)`
- tabela: `PRIMARY KEY (solicitacao_id, versao, habilitacao_id)`
- tabela: `FOREIGN KEY (solicitacao_id, versao) REFERENCES col_versoes (solicitacao_id, versao)`
- tabela: `CHECK (situacao_declarada = 'CONCLUIDA' OR ano_conclusao IS NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, versao) | col_versoes (solicitacao_id, versao) | N:1, obrigatória | NO ACTION / NO ACTION |
| (habilitacao_id) | ins_habilitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `col_versao_habilitacoes_habilitacao` | não | habilitacao_id | — | Chave estrangeira. |

Regras citadas: COL-R05. Decisões pendentes e lacunas citadas: —.

### col_documentos

| Atributo | Valor |
|---|---|
| Domínio | Colação de Grau |
| Módulo | col |
| Finalidade | Documentos de cada versão do pedido. Documento não trocado numa correção é mantido (origem REUTILIZADO, apontando para o mesmo documento, DOC-R02). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Aba DOCUMENTOS de PEDIDOS_COLACAO (Protocolo ID, Versão, Tipo, Origem ENVIADO\|REUTILIZADO, Documento de origem). |
| Consumidores | Encaminhamento (mover para a pasta da pessoa), conferência da equipe. |
| Atualização | Só inserção, com a versão. |
| Exclusão | Nunca. |
| Migration | 0061_col_pedidos_colacao.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → col_versoes.solicitacao_id | N1 | Pedido. |
| `versao` | INTEGER | não |  | PK; FK → col_versoes.versao | N1 | Versão. |
| `tipo_codigo` | TEXT | não |  | PK; FK → doc_tipos.codigo | N0 | Tipo (RG, CERTIDAO). |
| `ordem` | INTEGER | não | 1 | PK | N1 | Ordem dentro do tipo (até 5 arquivos por envio, DOC-R01, na API). |
| `documento_id` | TEXT | não |  | FK → doc_documentos.id | N1 | Documento. |
| `origem` | TEXT | não |  |  | N1 | ENVIADO nesta versão ou REUTILIZADO da versão anterior do mesmo pedido. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 1`
- `origem`: `origem IN ('ENVIADO', 'REUTILIZADO')`
- tabela: `PRIMARY KEY (solicitacao_id, versao, tipo_codigo, ordem)`
- tabela: `FOREIGN KEY (solicitacao_id, versao) REFERENCES col_versoes (solicitacao_id, versao)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, versao) | col_versoes (solicitacao_id, versao) | N:1, obrigatória | NO ACTION / NO ACTION |
| (documento_id) | doc_documentos (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (tipo_codigo) | doc_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `col_documentos_documento` | não | documento_id | — | Chave estrangeira; em que pedidos o documento aparece. |
| `col_documentos_tipo` | não | tipo_codigo | — | Chave estrangeira. |

Regras citadas: DOC-R01, DOC-R02. Decisões pendentes e lacunas citadas: —.

### col_configuracao

| Atributo | Valor |
|---|---|
| Domínio | Colação de Grau |
| Módulo | col |
| Finalidade | Semestre explícito de referência do recebimento; não é inferido do mês do envio. |
| Classe | N0 |
| Retenção | Permanente, com histórico na auditoria. |
| Origem | Configuração humana no Gerenciador de Diplomas. |
| Consumidores | Formulário e gerenciador. |
| Atualização | COL.CONFIGURACAO.SALVAR com versão. |
| Exclusão | Nunca. |
| Migration | 0061_col_pedidos_colacao.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Uma configuração por ambiente. |
| `periodo_letivo_id` | TEXT | sim |  | FK → ins_periodos_letivos.id | N0 | Colação de referência; NULL até configurar. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (periodo_letivo_id) | ins_periodos_letivos (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `col_configuracao_periodo` | não | periodo_letivo_id | — | Chave estrangeira da colação de referência. |

## 62_dip.sql

Futura migration: `0062_dip_processos_diplomas.sql`. Linhas de referência semeadas: ace_operacoes (24), ace_perfil_operacoes (71), ace_perfis (1), dip_configuracao (1), dip_etapas (3), doc_tipo_formatos (2), doc_tipos (2).

### dip_etapas

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Etapas do processo de diploma, em ordem. A etapa atual é a primeira ainda não OK (DIP-R01). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Colunas "Status — Dados Pessoais", "Status — Histórico Escolar" e "Status — Colação e Encerramento" da aba Diplomas. |
| Consumidores | dip_processo_etapas, telas do Gerenciador de Diplomas. |
| Atualização | Só por migration. |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | dip_processo_etapas (etapa_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código da etapa. |
| `nome` | TEXT | não |  |  | N0 | Nome para a equipe. |
| `ordem` | INTEGER | não |  | única | N0 | Ordem das etapas. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z0-9_]*'`
- `nome`: `length(nome) BETWEEN 3 AND 120`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 1`

Regras citadas: DIP-R01. Decisões pendentes e lacunas citadas: —.

### dip_processos

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Processo de conferência, colação e emissão de uma pessoa numa colação, com os dados de trabalho conferidos pela equipe (RG, contatos, procuração, antecipação, matrícula) e as marcas de documentos gerados e diploma expedido. |
| Classe | N2 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11). |
| Origem | Aba Diplomas de EMISSAO_DIPLOMAS (Registro ID, Versão, Nome completo e Nº USP → pessoa, Colação (AAAAS), M/F → pes_pessoas, Nº RG, Telefone Celular, E-mail Alternativo, procuração, antecipada, Permanecerá Matriculado?, Ofício gerado?, Certificado gerado?, Diploma Expedido). O Registro ID é preservado como id. Nome do registro = o do cadastro (COL-R10): não há coluna de nome aqui. |
| Consumidores | Gerenciador de Diplomas, encaminhamento da colação, geração de documentos. O aluno não lê o processo: "Meus pedidos" mostra o estado do pedido e a linha do tempo em sol (ARQUITETURA.md, seção 4, R5). |
| Atualização | Só o módulo dip: DIP.PROCESSO.ADICIONAR, encaminhamento (DIP.ENCAMINHAMENTO.EXECUTAR e DIP.ENCAMINHAMENTO.AUTOMATICO), DIP.PROCESSO.SALVAR, DIP.PROCESSO.CANCELAR. |
| Exclusão | Não; cancelamento por cancelado_em (a exclusão do legado não apagava a pasta, DIP-R03). |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | dip_analises_historico (processo_id), dip_comunicacoes (processo_id), dip_encaminhamentos (processo_id), dip_habilitacoes (processo_id), dip_notas (processo_id), dip_processo_documentos (processo_id), dip_processo_etapas (processo_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Registro ID (UUID), preservado do legado. |
| `ensaio` | INTEGER | não | 0 |  | N1 | Ensaio permanece isolado mesmo após liberar o recebimento real. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Formando. |
| `colacao_periodo_id` | TEXT | não |  | FK → ins_periodos_letivos.id | N0 | Colação (AAAAS). |
| `solicitacao_id` | TEXT | sim |  | FK → col_pedidos.solicitacao_id; única | N1 | Pedido de colação que originou o processo; NULL quando a equipe incluiu sem pedido. |
| `origem` | TEXT | não |  |  | N1 | Como o processo nasceu. |
| `rg_numero` | TEXT | sim |  |  | N2 | Nº RG conferido. |
| `telefone_celular` | TEXT | sim |  |  | N2 | Telefone. |
| `email_alternativo` | TEXT | sim |  |  | N2 | E-mail alternativo. |
| `por_procuracao` | INTEGER | não | 0 |  | N2 | Colação por procuração. |
| `procurador_nome` | TEXT | sim |  |  | N2 | Procurador(a) — Nome. |
| `procurador_documento` | TEXT | sim |  |  | N2 | Procurador(a) — RG/CIN. |
| `colacao_antecipada` | INTEGER | não | 0 |  | N2 | Colação antecipada. |
| `permanecera_matriculado` | INTEGER | sim |  |  | N2 | Permanecerá matriculado. |
| `oficio_gerado` | INTEGER | não | 0 |  | N1 | "Ofício gerado?". |
| `certificado_gerado` | INTEGER | não | 0 |  | N1 | "Certificado gerado?". |
| `diploma_expedido` | INTEGER | não | 0 |  | N1 | "Diploma Expedido". |
| `diploma_expedido_em` | TEXT | sim |  |  | N1 | Data da expedição, quando registrada (formato da coluna do legado a conferir, L-20). |
| `cancelado_em` | TEXT | sim |  |  | N1 | Cancelamento (no legado, exclusão da linha). |
| `motivo_cancelamento` | TEXT | sim |  |  | N1 | Motivo. |
| `criado_em` | TEXT | não |  |  | N1 | Criação (UTC). |
| `criado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem incluiu; NULL no encaminhamento automático e na migração. |
| `atualizado_em` | TEXT | não |  |  | N1 | Última alteração (UTC). |
| `versao` | INTEGER | não | 1 |  | N1 | Versão do legado (Versão); concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `origem`: `origem IN ('ENCAMINHAMENTO', 'EQUIPE', 'MIGRACAO')`
- `rg_numero`: `rg_numero IS NULL OR length(rg_numero) BETWEEN 1 AND 30`
- `telefone_celular`: `telefone_celular IS NULL OR length(telefone_celular) BETWEEN 8 AND 30`
- `email_alternativo`: `email_alternativo IS NULL OR length(email_alternativo) BETWEEN 6 AND 254`
- `por_procuracao`: `por_procuracao IN (0, 1)`
- `procurador_nome`: `procurador_nome IS NULL OR length(procurador_nome) BETWEEN 1 AND 500`
- `procurador_documento`: `procurador_documento IS NULL OR length(procurador_documento) BETWEEN 1 AND 30`
- `colacao_antecipada`: `colacao_antecipada IN (0, 1)`
- `permanecera_matriculado`: `permanecera_matriculado IS NULL OR permanecera_matriculado IN (0, 1)`
- `oficio_gerado`: `oficio_gerado IN (0, 1)`
- `certificado_gerado`: `certificado_gerado IN (0, 1)`
- `diploma_expedido`: `diploma_expedido IN (0, 1)`
- `diploma_expedido_em`: `diploma_expedido_em IS NULL OR diploma_expedido_em GLOB '????-??-??'`
- `cancelado_em`: `cancelado_em IS NULL OR cancelado_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo_cancelamento`: `motivo_cancelamento IS NULL OR length(motivo_cancelamento) BETWEEN 3 AND 300`
- `criado_em`: `criado_em GLOB '????-??-??T??:??:??.???Z'`
- `atualizado_em`: `atualizado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (por_procuracao = 0 OR (procurador_nome IS NOT NULL AND procurador_documento IS NOT NULL))`
- tabela: `CHECK (diploma_expedido_em IS NULL OR diploma_expedido = 1)`
- tabela: `CHECK ((cancelado_em IS NULL) = (motivo_cancelamento IS NULL))`
- tabela: `CHECK (origem <> 'ENCAMINHAMENTO' OR solicitacao_id IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (criado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitacao_id) | col_pedidos (solicitacao_id) | 1:1, 0..1 | NO ACTION / NO ACTION |
| (colacao_periodo_id) | ins_periodos_letivos (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_processos_pessoa_colacao` | sim | pessoa_id, colacao_periodo_id | cancelado_em IS NULL | Um processo vigente por pessoa e colação (COL-R11, imposto na 4.0.1 do legado). |
| `dip_processos_colacao` | não | colacao_periodo_id | — | Chave estrangeira; processos de uma colação. |
| `dip_processos_criado_por` | não | criado_por_pessoa_id | criado_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: COL-R10, DIP-R03. Decisões pendentes e lacunas citadas: DP-11, L-20.

### dip_processo_etapas

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Situação de cada etapa de um processo. Etapa sem linha = não começou. Qualquer linha da etapa DADOS_PESSOAIS significa que a equipe começou a conferência (D3, DIP-R02): o batch que grava a primeira marca col_pedidos.conferencia_iniciada_em, que fecha a correção do aluno, e o encaminhamento retém a correção que chegar depois (COL-R14). |
| Classe | N1 |
| Retenção | A mesma do processo. |
| Origem | Colunas de status da aba Diplomas: "OK" vira OK; outro texto vira EM_ANDAMENTO com o texto em observacao; vazio, nenhuma linha. |
| Consumidores | Etapa atual (primeira não OK), filas do Gerenciador, encaminhamento (correção retida, COL-R14). |
| Atualização | DIP.ETAPA.SALVAR, auditada; a primeira linha de DADOS_PESSOAIS marca o pedido de colação ligado, no mesmo batch, pelo repositório de col. |
| Exclusão | Não; desfazer volta a situação para EM_ANDAMENTO. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `processo_id` | TEXT | não |  | PK; FK → dip_processos.id | N1 | Processo. |
| `etapa_codigo` | TEXT | não |  | PK; FK → dip_etapas.codigo | N0 | Etapa. |
| `situacao` | TEXT | não |  |  | N1 | OK = etapa concluída. |
| `observacao` | TEXT | sim |  |  | N2 | Anotação da equipe sobre a etapa (o texto livre das colunas de status do legado). |
| `iniciada_em` | TEXT | não |  |  | N1 | Primeira gravação (UTC). |
| `concluida_em` | TEXT | sim |  |  | N1 | Quando ficou OK (UTC). |
| `atualizada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem gravou por último; NULL na migração. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `situacao`: `situacao IN ('EM_ANDAMENTO', 'OK')`
- `observacao`: `observacao IS NULL OR length(observacao) <= 1000`
- `iniciada_em`: `iniciada_em GLOB '????-??-??T??:??:??.???Z'`
- `concluida_em`: `concluida_em IS NULL OR concluida_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `PRIMARY KEY (processo_id, etapa_codigo)`
- tabela: `CHECK ((situacao = 'OK') = (concluida_em IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (atualizada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (etapa_codigo) | dip_etapas (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (processo_id) | dip_processos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_processo_etapas_etapa` | não | etapa_codigo, situacao | — | Chave estrangeira; filas por etapa. |
| `dip_processo_etapas_autor` | não | atualizada_por_pessoa_id | atualizada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: COL-R14, DIP-R02. Decisões pendentes e lacunas citadas: —.

### dip_habilitacoes

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Situação de cada habilitação no processo. Substitui o grupo de colunas repetido por habilitação da aba Diplomas (concluiu?, ano, cumpre requisitos, colação realizada, diploma emitido). |
| Classe | N2 |
| Retenção | A mesma do processo. |
| Origem | Colunas "{Bacharelado \| Licenciatura \| Formação de Psicólogo(a)} — concluiu?/ano", "— Cumpre Requisitos", "Colação {…} Realizada", "Diploma {…} Emitido", "Habilitação(ões) solicitada(s)" e "Habilitação(ões) Pendente(s)". |
| Consumidores | Gerenciador, documentos gerados, análise de histórico. |
| Atualização | Cópia da versão no encaminhamento; DIP.HABILITACAO.SALVAR pela equipe. |
| Exclusão | Não. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `ativa` | INTEGER | não | 1 |  | N1 | Versão de trabalho; retirada preserva o histórico do pedido. |
| `processo_id` | TEXT | não |  | PK; FK → dip_processos.id | N1 | Processo. |
| `habilitacao_id` | TEXT | não |  | PK; FK → ins_habilitacoes.id | N0 | Habilitação. |
| `situacao_declarada` | TEXT | não |  |  | N2 | O que o pedido declarou (ou a equipe registrou). |
| `ano_conclusao` | INTEGER | sim |  |  | N2 | Ano de conclusão. |
| `analise_confirmada_id` | INTEGER | sim |  | FK → dip_analises_historico.id | N1 | Análise que sustenta a decisão; NULL na conferência manual motivada. |
| `cumpre_requisitos` | TEXT | sim |  |  | N2 | Conclusão da conferência de requisitos (resultado da análise confirmado pela equipe). |
| `colacao_realizada` | INTEGER | não | 0 |  | N2 | "Colação {…} Realizada". |
| `diploma_emitido` | INTEGER | não | 0 |  | N2 | "Diploma {…} Emitido". |
| `atualizada_em` | TEXT | não |  |  | N1 | Última alteração (UTC). |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `situacao_declarada`: `situacao_declarada IN ('CONCLUIDA', 'PENDENTE')`
- `ano_conclusao`: `ano_conclusao IS NULL OR (typeof(ano_conclusao) = 'integer' AND ano_conclusao BETWEEN 1900 AND 2200)`
- `cumpre_requisitos`: `cumpre_requisitos IS NULL OR cumpre_requisitos IN ('APTO', 'NAO_APTO', 'CONFERIR')`
- `colacao_realizada`: `colacao_realizada IN (0, 1)`
- `diploma_emitido`: `diploma_emitido IN (0, 1)`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `PRIMARY KEY (processo_id, habilitacao_id)`
- tabela: `CHECK (situacao_declarada = 'CONCLUIDA' OR (colacao_realizada = 0 AND diploma_emitido = 0))`
- tabela: `CHECK (diploma_emitido = 0 OR colacao_realizada = 1)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (analise_confirmada_id) | dip_analises_historico (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (habilitacao_id) | ins_habilitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (processo_id) | dip_processos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_habilitacoes_habilitacao` | não | habilitacao_id | — | Chave estrangeira. |
| `dip_habilitacoes_analise` | não | analise_confirmada_id | analise_confirmada_id IS NOT NULL | Chave estrangeira da decisão acadêmica confirmada. |

### dip_encaminhamentos

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Registro de cada tentativa de levar um pedido de colação (uma versão) ao processo de diploma: encaminhado, correção aplicada, correção retida ou bloqueado, com motivo. Bloqueio repetido com o mesmo motivo não gera linha nova. |
| Classe | N1 |
| Retenção | A mesma do processo. |
| Origem | Aba ENCAMINHAMENTOS de PEDIDOS_COLACAO (Gerenciador de Diplomas 4.1.0: Resultado, Motivo, Registro ID, Origem). Vários motivos de bloqueio do legado deixam de existir com chaves estrangeiras e unicidade (INTEGRIDADE_E_CONCORRENCIA.md, seção 8). |
| Consumidores | Fila da equipe. O aluno vê o resultado pelo estado do pedido e pelo evento CORRECAO_RETIDA que o encaminhamento grava em sol_eventos, não por esta tabela (R5). |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `solicitacao_id` | TEXT | não |  | FK → col_versoes.solicitacao_id | N1 | Pedido de colação. |
| `versao` | INTEGER | não |  | FK → col_versoes.versao | N1 | Versão do pedido tratada. |
| `resultado` | TEXT | não |  |  | N1 | Resultado. |
| `motivo_codigo` | TEXT | sim |  |  | N1 | Motivo (STATUS_PREENCHIDO, DIVERGENCIA_APONTADA, PROCESSO_SEM_PEDIDO_EXISTENTE...). |
| `processo_id` | TEXT | sim |  | FK → dip_processos.id | N1 | Processo criado ou corrigido. |
| `origem` | TEXT | não |  |  | N1 | AUTOMATICO = reação ao envio, à correção ou à confirmação da identificação (DP-19, DIP.ENCAMINHAMENTO.AUTOMATICO); ADMINISTRADOR = ao abrir a página (D15). |
| `ocorrido_em` | TEXT | não |  |  | N1 | Instante (UTC). |
| `execucao_id` | TEXT | sim |  | FK → aud_eventos.execucao_id | N1 | Evento de auditoria; NULL em linha migrada. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `resultado`: `resultado IN ('ENCAMINHADO', 'CORRECAO_APLICADA', 'CORRECAO_RETIDA', 'BLOQUEADO')`
- `motivo_codigo`: `motivo_codigo IS NULL OR (length(motivo_codigo) <= 60 AND motivo_codigo NOT GLOB '*[^A-Z0-9_]*')`
- `origem`: `origem IN ('AUTOMATICO', 'ADMINISTRADOR', 'MIGRACAO')`
- `ocorrido_em`: `ocorrido_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `FOREIGN KEY (solicitacao_id, versao) REFERENCES col_versoes (solicitacao_id, versao)`
- tabela: `CHECK (resultado IN ('ENCAMINHADO', 'CORRECAO_APLICADA') OR motivo_codigo IS NOT NULL)`
- tabela: `CHECK (resultado = 'BLOQUEADO' OR processo_id IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, versao) | col_versoes (solicitacao_id, versao) | N:1, obrigatória | NO ACTION / NO ACTION |
| (execucao_id) | aud_eventos (execucao_id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (processo_id) | dip_processos (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_encaminhamentos_solicitacao` | não | solicitacao_id, versao | — | Chave estrangeira; histórico de um pedido. |
| `dip_encaminhamentos_processo` | não | processo_id | processo_id IS NOT NULL | Chave estrangeira. |
| `dip_encaminhamentos_execucao` | não | execucao_id | execucao_id IS NOT NULL | Chave estrangeira. |

Regras citadas: —. Decisões pendentes e lacunas citadas: DP-19.

### dip_processo_documentos

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Documentos do processo: os do pedido (levados à pasta da pessoa), os enviados pela equipe e os gerados (ofício, certificado). Upload da equipe nunca substitui arquivo existente (DIP-R08). |
| Classe | N2 |
| Retenção | A mesma do processo. |
| Origem | Pasta da pessoa no Drive; tipos da aba INFOS; arquivos "<tipo> - <nome> - <AAAAS>.<ext>" do legado. |
| Consumidores | Gerenciador, análise de histórico, geração de documentos. |
| Atualização | Inserção no encaminhamento, no envio pela equipe e na geração; desvinculação por DIP.DOCUMENTO.DESVINCULAR (o documento continua registrado e no Drive). |
| Exclusão | Só a ligação, pela desvinculação auditada. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `processo_id` | TEXT | não |  | PK; FK → dip_processos.id | N1 | Processo. |
| `documento_id` | TEXT | não |  | PK; FK → doc_documentos.id | N1 | Documento. |
| `origem` | TEXT | não |  |  | N1 | De onde veio. |
| `retirado_em` | TEXT | sim |  |  | N1 | Desvinculação administrativa sem apagar arquivo ou vínculo histórico. |
| `vinculado_em` | TEXT | não |  |  | N1 | Instante (UTC). |
| `vinculado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem vinculou; NULL no encaminhamento automático e na migração. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('PEDIDO', 'EQUIPE', 'GERADO', 'MIGRACAO')`
- `vinculado_em`: `vinculado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (processo_id, documento_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (vinculado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (documento_id) | doc_documentos (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (processo_id) | dip_processos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_processo_documentos_documento` | não | documento_id | — | Chave estrangeira; impede tratar como livre um documento usado por outro processo. |
| `dip_processo_documentos_autor` | não | vinculado_por_pessoa_id | vinculado_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: DIP-R08. Decisões pendentes e lacunas citadas: —.

### dip_analises_historico

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Resultado da análise automática do histórico escolar, uma linha por habilitação e execução, só acrescentada; a confirmação da equipe é manual (DIP-R05 a DIP-R07). Motivos e dados extraídos ficam em JSON porque são a saída congelada do leitor, não dado consultado por campo. |
| Classe | N3 |
| Retenção | A VALIDAR INSTITUCIONALMENTE (DP-11); conjunto extenso de histórico acadêmico é alto impacto pela classificação do legado. |
| Origem | Aba ANALISE_HISTORICO de REGRAS_CURRICULARES (execucao_id, analisado_em, registro_id, versao_registro, habilitacao_codigo, ruleset_id, parser_version, arquivo_id, arquivo_nome, arquivo_modificado_em, hash_sha256, status_reconciliacao, resultado, motivos_json, dados_extraidos_json, confirmado, confirmado_em, confirmado_por, observacao, ruleset_revisao, sessao_analise_id). nusp e nome não são copiados: vêm da pessoa do processo. |
| Consumidores | Gerenciador de Diplomas (conferência de requisitos). |
| Atualização | Inserção por DIP.HISTORICO.ANALISAR; confirmação única por DIP.HISTORICO.CONFIRMAR. |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | dip_habilitacoes (analise_confirmada_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `execucao_analise_id` | TEXT | não |  |  | N1 | Execução da análise (agrupa as habilitações de uma mesma leitura); execucao_id do legado. |
| `sessao_analise_id` | TEXT | sim |  |  | N1 | Sessão de análise ligada ao id e à versão do processo (sem preenchimento retroativo no legado). |
| `processo_id` | TEXT | não |  | FK → dip_processos.id | N1 | Processo (registro_id do legado). |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Identidade canônica observada na análise, preservada após incorporação. |
| `pessoa_versao` | INTEGER | não |  |  | N1 | Mudança de cadastro entre análise e confirmação exige nova leitura. |
| `versao_processo` | INTEGER | não |  |  | N1 | Versão do processo analisada. |
| `habilitacao_id` | TEXT | não |  | FK → ins_habilitacoes.id | N0 | Habilitação analisada. |
| `conjunto_id` | TEXT | sim |  | FK → rc_conjuntos.id | N0 | Conjunto de regras usado; NULL quando nenhum ou mais de um ATIVO (sem decisão automática, DIP-R06). |
| `conjunto_revisao` | INTEGER | sim |  |  | N0 | Revisão do conjunto usada. |
| `leitor_versao` | TEXT | não |  |  | N0 | Versão do leitor de PDF (parser_version). |
| `motor_versao` | TEXT | não |  |  | N0 | Motor que avaliou esta análise. |
| `pdfjs_versao` | TEXT | não |  |  | N0 | Biblioteca que extraiu o PDF. |
| `regras_json` | TEXT | não |  |  | N0 | Cópia integral e imutável dos conjuntos candidatos capturados. |
| `resultado_json` | TEXT | não |  |  | N2 | Parecer completo, congelado. |
| `documento_id` | TEXT | sim |  | FK → doc_documentos.id | N1 | Histórico lido (arquivo_id do legado). |
| `arquivo_modificado_em` | TEXT | sim |  |  | N1 | Modificação do arquivo no Drive no momento da leitura. |
| `sha256` | TEXT | sim |  |  | N1 | Resumo do arquivo lido. |
| `reconciliacao` | TEXT | não |  |  | N1 | status_reconciliacao. |
| `resultado` | TEXT | não |  |  | N2 | Resultado; valor ausente nunca vira zero nem cumprido (DIP-R05). |
| `motivos_json` | TEXT | sim |  |  | N2 | Motivos do resultado. |
| `dados_extraidos_json` | TEXT | sim |  |  | N3 | Dados extraídos do histórico. |
| `analisado_em` | TEXT | não |  |  | N1 | Instante (UTC). |
| `confirmado` | INTEGER | não | 0 |  | N1 | Confirmação manual da equipe. |
| `confirmado_em` | TEXT | sim |  |  | N1 | Instante da confirmação. |
| `confirmado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem confirmou. |
| `observacao` | TEXT | sim |  |  | N2 | Observação da confirmação. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `execucao_analise_id`: `length(execucao_analise_id) BETWEEN 8 AND 64`
- `sessao_analise_id`: `sessao_analise_id IS NULL OR length(sessao_analise_id) <= 64`
- `versao_processo`: `typeof(versao_processo) = 'integer' AND versao_processo >= 1`
- `conjunto_revisao`: `conjunto_revisao IS NULL OR conjunto_revisao >= 1`
- `leitor_versao`: `length(leitor_versao) BETWEEN 1 AND 80`
- `arquivo_modificado_em`: `arquivo_modificado_em IS NULL OR arquivo_modificado_em GLOB '????-??-??T??:??:??.???Z'`
- `sha256`: `sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')`
- `reconciliacao`: `reconciliacao IN ('OK', 'ERRO_ASSOCIACAO_DOCUMENTO', 'HABILITACAO_FALTANDO', 'EXTRACAO_INCOMPLETA')`
- `resultado`: `resultado IN ('APTO', 'NAO_APTO', 'CONFERIR')`
- `motivos_json`: `motivos_json IS NULL OR (json_valid(motivos_json) AND length(motivos_json) <= 100000)`
- `dados_extraidos_json`: `dados_extraidos_json IS NULL OR (json_valid(dados_extraidos_json) AND length(dados_extraidos_json) <= 500000)`
- `analisado_em`: `analisado_em GLOB '????-??-??T??:??:??.???Z'`
- `confirmado`: `confirmado IN (0, 1)`
- `confirmado_em`: `confirmado_em IS NULL OR confirmado_em GLOB '????-??-??T??:??:??.???Z'`
- `observacao`: `observacao IS NULL OR length(observacao) <= 2000`
- tabela: `CHECK ((confirmado = 1) = (confirmado_em IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (confirmado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (documento_id) | doc_documentos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (conjunto_id) | rc_conjuntos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (habilitacao_id) | ins_habilitacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (processo_id) | dip_processos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_analises_historico_execucao` | sim | execucao_analise_id, habilitacao_id | — | Uma linha por habilitação e execução. |
| `dip_analises_historico_processo` | não | processo_id, habilitacao_id | — | Chave estrangeira; análises de um processo. |
| `dip_analises_historico_conjunto` | não | conjunto_id | conjunto_id IS NOT NULL | Chave estrangeira. |
| `dip_analises_historico_documento` | não | documento_id | documento_id IS NOT NULL | Chave estrangeira. |
| `dip_analises_historico_confirmador` | não | confirmado_por_pessoa_id | confirmado_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `dip_analises_historico_pessoa` | não | pessoa_id | — | Chave estrangeira; cadastro observado pela análise. |
| `dip_analises_historico_habilitacao` | não | habilitacao_id | — | Chave estrangeira. |

Regras citadas: DIP-R05, DIP-R06, DIP-R07. Decisões pendentes e lacunas citadas: DP-11.

### dip_comunicacoes

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | E-mails enviados ao formando sobre o processo (colação, diploma). Substitui as colunas "E-mail Colação Enviado" e "E-mail Diploma Enviado". |
| Classe | N1 |
| Retenção | A mesma do processo. |
| Origem | Colunas de e-mail enviado da aba Diplomas. |
| Consumidores | Gerenciador (já avisado?). |
| Atualização | Só inserção, com a mensagem; marcação migrada fica sem mensagem. |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `processo_id` | TEXT | não |  | FK → dip_processos.id | N1 | Processo. |
| `finalidade` | TEXT | não |  |  | N1 | Assunto da comunicação. |
| `mensagem_id` | TEXT | sim |  | FK → int_mensagens.id; única | N1 | Mensagem; NULL só em marcação migrada do legado. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC). |
| `origem` | TEXT | não |  |  | N1 | Origem. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `finalidade`: `finalidade IN ('COLACAO', 'DIPLOMA', 'OUTRA')`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`
- `origem`: `origem IN ('EQUIPE', 'MIGRACAO')`
- tabela: `CHECK (origem = 'MIGRACAO' OR mensagem_id IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (mensagem_id) | int_mensagens (id) | 1:1, 0..1 | NO ACTION / NO ACTION |
| (processo_id) | dip_processos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_comunicacoes_processo` | não | processo_id, finalidade | — | Chave estrangeira. |

### dip_notas

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Notas da equipe sobre o processo, só acrescentadas. |
| Classe | N2 |
| Retenção | A mesma do processo. |
| Origem | Novo (no legado, anotações vão para as colunas de status). |
| Consumidores | Gerenciador. |
| Atualização | Só inserção (DIP.NOTA.ACRESCENTAR). |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N1 | Sequencial. |
| `processo_id` | TEXT | não |  | FK → dip_processos.id | N1 | Processo. |
| `texto` | TEXT | não |  |  | N2 | Texto. |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Autor. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `texto`: `length(texto) BETWEEN 1 AND 4000`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (processo_id) | dip_processos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_notas_processo` | não | processo_id, id | — | Chave estrangeira. |
| `dip_notas_autor` | não | autor_pessoa_id | — | Chave estrangeira. |

### dip_signatarios

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Quem assina os documentos gerados (hoje, o(a) Secretário(a) Geral), com gênero para a concordância e período, preservando quem assinava antes. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Aba INFOS de EMISSAO_DIPLOMAS, linha 2, colunas C e D (nome e gênero do(a) Secretário(a) Geral; o legado guarda só o atual). |
| Consumidores | Geração de ofício e certificado. |
| Atualização | DIP.SIGNATARIO.SALVAR: encerra o atual e cria o novo no mesmo batch. |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador (UUID). |
| `cargo` | TEXT | não |  |  | N0 | Cargo que assina. |
| `nome` | TEXT | não |  |  | N1 | Nome como sai no documento (autoridade pública, não necessariamente cadastrada em pes). |
| `genero_gramatical` | TEXT | não |  | FK → pes_generos_gramaticais.codigo | N1 | Concordância do cargo no documento. |
| `inicio_em` | TEXT | não |  |  | N1 | Desde quando vale (UTC). |
| `fim_em` | TEXT | sim |  |  | N1 | Até quando valeu; NULL = atual. |
| `registrado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem registrou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `cargo`: `cargo IN ('SECRETARIO_GERAL')`
- `nome`: `length(nome) BETWEEN 3 AND 300`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (fim_em IS NULL OR inicio_em < fim_em)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (registrado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (genero_gramatical) | pes_generos_gramaticais (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `dip_signatarios_atual` | sim | cargo | fim_em IS NULL | Um signatário atual por cargo. |
| `dip_signatarios_autor` | não | registrado_por_pessoa_id | registrado_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `dip_signatarios_genero` | não | genero_gramatical | — | Chave estrangeira. |

### dip_configuracao

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Modelos de documentos e dados da cerimônia, configurados pela equipe autorizada. |
| Classe | N1 |
| Retenção | Permanente, com histórico na auditoria. |
| Origem | Configuração do operador/equipe; sem identificadores reais no código. |
| Consumidores | Geração documental e convocação. |
| Atualização | DIP.CONFIGURACAO.SALVAR com versão. |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Modelos globais do ambiente. |
| `modelo_certificado` | TEXT | sim |  |  | N1 | ID do modelo Google Docs autorizado. |
| `modelo_oficio` | TEXT | sim |  |  | N1 | ID do modelo Google Docs autorizado. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência dos modelos. |

### dip_cerimonias

| Atributo | Valor |
|---|---|
| Domínio | Diplomas |
| Módulo | dip |
| Finalidade | Dados aprovados da cerimônia por colação; uma mudança na colação atual não altera os dados usados por processos de outra colação. |
| Classe | N0 |
| Retenção | Permanente, com trilha de configuração. |
| Origem | Configuração explícita da equipe, sem inferir o semestre da data. |
| Consumidores | Certificados, ofícios e convocação do período correspondente. |
| Atualização | DIP.CONFIGURACAO.SALVAR com versões de modelo e cerimônia. |
| Exclusão | Nunca. |
| Migration | 0062_dip_processos_diplomas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `periodo_id` | TEXT | não |  | PK; FK → ins_periodos_letivos.id; única | N0 | Colação acadêmica, que pode ter cerimônia no ano seguinte. |
| `data_colacao` | TEXT | sim |  |  | N0 | Data aprovada. |
| `hora_colacao` | TEXT | sim |  |  | N0 | Hora civil de Brasília. |
| `local_colacao` | TEXT | sim |  |  | N0 | Local aprovado. |
| `instrucoes` | TEXT | sim |  |  | N0 | Orientações da convocação. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência da cerimônia. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (periodo_id) | ins_periodos_letivos (id) | 1:1, 0..1 | NO ACTION / NO ACTION |

## 63_doc.sql

Futura migration: `0063_doc_provisorios_e_leituras.sql`. Linhas de referência semeadas: ace_operacoes (2), ace_perfil_operacoes (2), doc_tipo_formatos (5), doc_tipos (3).

### doc_pastas_solicitacoes

| Atributo | Valor |
|---|---|
| Domínio | Documentos |
| Módulo | doc |
| Finalidade | Pasta provisória de cada solicitação, sem presumir a pessoa pelo número informado. |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Primeiro anexo confirmado pelo adaptador. |
| Consumidores | Envio direto e encaminhamento após identificação. |
| Atualização | Módulo doc; apenas inclusão. |
| Exclusão | Nunca. |
| Migration | 0063_doc_provisorios_e_leituras.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido dono. |
| `pasta_id` | TEXT | não |  | FK → doc_pastas.id; única | N1 | Pasta provisória, nunca a de um número declarado. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pasta_id) | doc_pastas (id) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (solicitacao_id) | sol_solicitacoes (id) | 1:1, 0..1 | NO ACTION / NO ACTION |

### doc_leituras

| Atributo | Valor |
|---|---|
| Domínio | Documentos |
| Módulo | doc |
| Finalidade | Autoriza uma leitura privada de arquivo pela equipe; somente o hash do bilhete fica no banco. |
| Classe | N1 |
| Retenção | Trilha técnica da leitura, sem conteúdo do arquivo. |
| Origem | Abertura autorizada de documento do processo. |
| Consumidores | Adaptador institucional, depois de conferir sessão, perfil e prazo. |
| Atualização | Criação pelo módulo doc; consumo único pelo adaptador. |
| Exclusão | Não nesta entrega. |
| Migration | 0063_doc_provisorios_e_leituras.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador da leitura. |
| `documento_id` | TEXT | não |  | FK → doc_documentos.id | N1 | Arquivo autorizado. |
| `operacao_codigo` | TEXT | não |  | FK → ace_operacoes.codigo | N1 | Permissão que precisa continuar vigente no uso. |
| `documento_versao` | INTEGER | não |  |  | N1 | Alteração de vínculo ou estado invalida a leitura pendente. |
| `identidade_id` | TEXT | não |  | FK → ace_identidades.id | N1 | Conta autorizada na emissão. |
| `sessao_id` | TEXT | não |  | FK → ace_sessoes.id | N1 | Sessão que precisa continuar aberta no uso. |
| `token_hash` | TEXT | não |  | única | N1 | SHA-256 do bilhete aleatório. |
| `emitido_em` | TEXT | não |  |  | N1 | Instante do banco. |
| `expira_em` | TEXT | não |  |  | N1 | Prazo exclusivo. |
| `usado_em` | TEXT | sim |  |  | N1 | Consumo único, mesmo que a leitura no Drive falhe. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (sessao_id) | ace_sessoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (identidade_id) | ace_identidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (operacao_codigo) | ace_operacoes (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (documento_id) | doc_documentos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `doc_leituras_documento` | não | documento_id | — | Chave estrangeira; leituras de um documento. |
| `doc_leituras_identidade` | não | identidade_id | — | Chave estrangeira; leituras de uma conta. |
| `doc_leituras_sessao` | não | sessao_id | — | Chave estrangeira; revogação e prazo da sessão. |
| `doc_leituras_operacao` | não | operacao_codigo | — | Chave estrangeira da permissão revalidada no consumo. |

## 64_ec.sql

Futura migration: `0064_ec_estrutura_curricular.sql`. Linhas de referência semeadas: ace_operacoes (11), ace_perfil_operacoes (23), ec_estado (1).

### ec_ajustes_oferta

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Oferta ajustada pela equipe: os vínculos currículo, tipo e período que valem no lugar da oferta do Júpiter inteira, quando ec_ajustes_disciplina.oferta_ajustada = 1 (EC-R14). A lista guardada não é reescrita pela importação: o vínculo de currículo substituído é associado ao sucessor na leitura, pelo serviço da oferta efetiva. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Coluna oferta_ajustada de OFERTA_HABILITACAO (base DISCIPLINAS) e coluna "Oferta ajustada" da aba "Ajustes manuais" (lista de vínculos currículo · tipo · período, no formato interno do legado), uma linha por vínculo. |
| Consumidores | Serviço da oferta efetiva de ec (ficha, filtros, semestre de oferecimento, lista para a grade, envio da grade). |
| Atualização | EC.DISCIPLINA.SALVAR, auditada, que grava a lista inteira junto com a marca oferta_ajustada, no mesmo batch. |
| Exclusão | Por EC.DISCIPLINA.SALVAR, quando a lista muda ou volta à oferta do Júpiter; o antes fica na auditoria. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `disciplina_id` | TEXT | não |  | PK; FK → ec_disciplinas.id | N0 | Disciplina. |
| `curriculo_codigo` | TEXT | não |  | PK; FK → ec_curriculos.codigo | N0 | Currículo do vínculo, como foi gravado; pode já ter sido substituído (EC-R14). Não depende de o Júpiter listar a disciplina nesse currículo. |
| `tipo` | TEXT | não |  |  | N0 | Tipo nesta habilitação. |
| `periodo_ideal` | INTEGER | sim |  |  | N0 | Semestre do curso; NULL = sem período. |
| `alterado_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `alterado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem gravou; NULL na migração. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo`: `tipo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')`
- `periodo_ideal`: `periodo_ideal IS NULL OR (typeof(periodo_ideal) = 'integer' AND periodo_ideal BETWEEN 1 AND 20)`
- `alterado_em`: `alterado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (disciplina_id, curriculo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (alterado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (curriculo_codigo) | ec_curriculos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_ajustes_oferta_curriculo` | não | curriculo_codigo | — | Chave estrangeira; vínculos de um currículo. |
| `ec_ajustes_oferta_autor` | não | alterado_por_pessoa_id | alterado_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: EC-R14. Decisões pendentes e lacunas citadas: —.

### ec_ajustes_disciplina

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Correções da equipe sobre os campos do Júpiter de uma disciplina (campo NULL = vale o do Júpiter, EC-R09), o semestre de oferecimento escolhido na ficha e a marca de oferta ajustada (EC-R14). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba "Ajustes manuais" da ESTRUTURA_CURRICULAR, pela base DISCIPLINAS (nome, departamento, créditos, cargas, versão, semestre de oferecimento, oferta ajustada). O código ajustado vira o código da disciplina, como na migração 1.12.0 (EC-R03); "Excluída" e "Adicionada à grade horária" viram situacao e selecionada_para_grade de ec_disciplinas. |
| Consumidores | ec_vw_disciplinas_efetivas, serviço da oferta efetiva, formulários. |
| Atualização | EC.DISCIPLINA.SALVAR, auditada. |
| Exclusão | Por EC.DISCIPLINA.SALVAR, quando não resta ajuste (voltar aos valores do Júpiter); o antes fica na auditoria. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `disciplina_id` | TEXT | não |  | PK; FK → ec_disciplinas.id; única | N0 | Disciplina ajustada. |
| `departamento` | TEXT | sim |  |  | N0 | Departamento ajustado, sem sobrescrever a origem. |
| `nome` | TEXT | sim |  |  | N0 | Nome ajustado. |
| `departamento_tipo` | TEXT | sim |  |  | N0 | Departamento ajustado (tipo). |
| `departamento_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Departamento ajustado. |
| `creditos_aula` | INTEGER | sim |  |  | N0 | Créditos-aula ajustados. |
| `creditos_trabalho` | INTEGER | sim |  |  | N0 | Créditos-trabalho ajustados. |
| `ch_total` | INTEGER | sim |  |  | N0 | CH total ajustada (h). |
| `ce_estagio` | INTEGER | sim |  |  | N0 | Estágio ajustado. |
| `cp_praticas` | INTEGER | sim |  |  | N0 | Práticas ajustadas. |
| `ext_extensao` | INTEGER | sim |  |  | N0 | Extensão ajustada. |
| `atpa` | INTEGER | sim |  |  | N0 | ATPA ajustada. |
| `versao_jupiter` | INTEGER | sim |  |  | N0 | Versão ajustada. |
| `semestre_oferecimento` | TEXT | sim |  |  | N0 | Semestre escolhido na ficha; prevalece sobre o calculado pela oferta (EC-R07). |
| `oferta_ajustada` | INTEGER | não | 0 |  | N0 | 1 = vale a lista de ec_ajustes_oferta no lugar da oferta do Júpiter inteira; lista vazia = retirada intencional de todas as habilitações (EC-R14). |
| `alterado_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `alterado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem ajustou; NULL na migração. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `nome`: `nome IS NULL OR length(nome) BETWEEN 2 AND 300`
- `departamento_tipo`: `departamento_tipo IS NULL OR departamento_tipo IN ('DEPARTAMENTO', 'INTERDEPARTAMENTAL', 'OUTRA_UNIDADE')`
- `creditos_aula`: `creditos_aula IS NULL OR creditos_aula >= 0`
- `creditos_trabalho`: `creditos_trabalho IS NULL OR creditos_trabalho >= 0`
- `ch_total`: `ch_total IS NULL OR ch_total >= 0`
- `ce_estagio`: `ce_estagio IS NULL OR ce_estagio >= 0`
- `cp_praticas`: `cp_praticas IS NULL OR cp_praticas >= 0`
- `ext_extensao`: `ext_extensao IS NULL OR ext_extensao >= 0`
- `atpa`: `atpa IS NULL OR atpa >= 0`
- `versao_jupiter`: `versao_jupiter IS NULL OR versao_jupiter >= 0`
- `semestre_oferecimento`: `semestre_oferecimento IS NULL OR semestre_oferecimento IN ('PRIMEIRO', 'SEGUNDO', 'AMBOS')`
- `oferta_ajustada`: `oferta_ajustada IN (0, 1)`
- `alterado_em`: `alterado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (departamento_tipo = 'DEPARTAMENTO' OR departamento_id IS NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (alterado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (departamento_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_ajustes_disciplina_departamento` | não | departamento_id | departamento_id IS NOT NULL | Chave estrangeira. |
| `ec_ajustes_disciplina_autor` | não | alterado_por_pessoa_id | alterado_por_pessoa_id IS NOT NULL | Chave estrangeira. |

Regras citadas: EC-R03, EC-R07, EC-R09, EC-R14. Decisões pendentes e lacunas citadas: —.

### ec_importacoes

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Cada importação aplicada de arquivo do Júpiter (CSV ou PDF), com o resumo e a assinatura da prévia confirmada (EC-R10). O arquivo é lido no navegador de quem importa e nunca chega ao servidor: o Worker recebe só os dados extraídos. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Aba Importações da ESTRUTURA_CURRICULAR (id, data e hora, quem importou, arquivo, formato, leitura, modo, currículos, contagens, resumo). |
| Consumidores | Histórico da estrutura, auditoria. |
| Atualização | Só inserção, no batch da aplicação (EC.IMPORTACAO.APLICAR), junto com os dados. |
| Exclusão | Nunca. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | ec_alteracoes_importacao (importacao_id), ec_importacao_curriculos (importacao_id), ec_importacao_partes (importacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID na plataforma; o do legado é preservado na migração). |
| `realizada_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `realizada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem importou; NULL só na migração se o e-mail do legado não for de nenhuma pessoa. |
| `arquivo_nome` | TEXT | não |  |  | N0 | Nome do arquivo lido. |
| `formato` | TEXT | não |  |  | N0 | Formato. |
| `leitura` | TEXT | sim |  |  | N0 | Como o arquivo foi lido (coluna Leitura do legado). |
| `modo` | TEXT | não |  |  | N0 | Completa: o arquivo definiu a estrutura; Complemento: o PDF só acrescentou o que o CSV não tem. |
| `previa_assinatura` | TEXT | não |  | única | N0 | SHA-256 da prévia confirmada; aplicar exige a mesma prévia. |
| `valores_revisados` | INTEGER | não | 0 |  | N0 | Valores que só o PDF traz, lidos por OCR, que quem importou confirmou ter conferido (EC-R15); 0 em CSV e em PDF com texto. |
| `disciplinas` | INTEGER | não | 0 |  | N0 | Contagens do resumo. |
| `novas` | INTEGER | não | 0 |  | N0 | Disciplinas novas. |
| `alteradas` | INTEGER | não | 0 |  | N0 | Alteradas. |
| `sairam` | INTEGER | não | 0 |  | N0 | Saíram da estrutura. |
| `voltaram` | INTEGER | não | 0 |  | N0 | Voltaram. |
| `ofertas_alteradas` | INTEGER | não | 0 |  | N0 | Ofertas alteradas. |
| `requisitos` | INTEGER | não | 0 |  | N0 | Requisitos lidos. |
| `avisos` | INTEGER | não | 0 |  | N0 | Avisos da leitura. |
| `resumo` | TEXT | sim |  |  | N0 | Resumo legível. |
| `detalhes_json` | TEXT | não | '{}' |  | N0 acrescida em 0064_ec_estrutura_curricular.sql | Indicador de livro fragmentado em ec_importacao_partes; leitura de registros antigos mantém o JSON legado. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) BETWEEN 8 AND 64`
- `realizada_em`: `realizada_em GLOB '????-??-??T??:??:??.???Z'`
- `arquivo_nome`: `length(arquivo_nome) BETWEEN 1 AND 255`
- `formato`: `formato IN ('CSV', 'PDF')`
- `leitura`: `leitura IS NULL OR length(leitura) <= 60`
- `modo`: `modo IN ('COMPLETA', 'COMPLEMENTO')`
- `previa_assinatura`: `length(previa_assinatura) = 64 AND previa_assinatura NOT GLOB '*[^0-9a-f]*'`
- `valores_revisados`: `valores_revisados >= 0`
- `disciplinas`: `disciplinas >= 0`
- `novas`: `novas >= 0`
- `alteradas`: `alteradas >= 0`
- `sairam`: `sairam >= 0`
- `voltaram`: `voltaram >= 0`
- `ofertas_alteradas`: `ofertas_alteradas >= 0`
- `requisitos`: `requisitos >= 0`
- `avisos`: `avisos >= 0`
- `resumo`: `resumo IS NULL OR length(resumo) <= 4000`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (realizada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_importacoes_autor` | não | realizada_por_pessoa_id | realizada_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `ec_importacoes_assinatura` | sim | previa_assinatura | — | A mesma prévia não é aplicada duas vezes (EC-R10); a assinatura cobre o estado da base comparado, então reimportar o mesmo arquivo dá outra. |

Regras citadas: EC-R10, EC-R15. Decisões pendentes e lacunas citadas: —.

### ec_importacao_curriculos

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Currículos cobertos por uma importação (a coluna Currículos do legado, normalizada). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba Importações, coluna Currículos. |
| Consumidores | Histórico da estrutura. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `importacao_id` | TEXT | não |  | PK; FK → ec_importacoes.id | N0 | Importação. |
| `curriculo_codigo` | TEXT | não |  | PK; FK → ec_curriculos.codigo | N0 | Currículo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY (importacao_id, curriculo_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (curriculo_codigo) | ec_curriculos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (importacao_id) | ec_importacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_importacao_curriculos_curriculo` | não | curriculo_codigo | — | Chave estrangeira. |

### ec_alteracoes_importacao

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | O que cada importação mudou, campo a campo. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Aba Alterações da ESTRUTURA_CURRICULAR (importação, data e hora, código, nome, o que mudou, habilitação, campo, antes, depois). |
| Consumidores | Histórico da estrutura, conferência. |
| Atualização | Só inserção, na aplicação da importação. |
| Exclusão | Nunca. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `importacao_id` | TEXT | não |  | FK → ec_importacoes.id | N0 | Importação. |
| `disciplina_id` | TEXT | sim |  | FK → ec_disciplinas.id | N0 | Disciplina afetada (NULL em mudança só de currículo). |
| `curriculo_codigo` | TEXT | sim |  | FK → ec_curriculos.codigo | N0 | Currículo afetado, quando a mudança é de oferta. |
| `tipo` | TEXT | não |  |  | N0 | O que mudou (nova, alterada, saiu, voltou, oferta alterada). |
| `campo` | TEXT | sim |  |  | N0 | Campo alterado. |
| `antes` | TEXT | sim |  |  | N0 | Valor anterior. |
| `depois` | TEXT | sim |  |  | N0 | Valor novo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo`: `length(tipo) BETWEEN 3 AND 60`
- `campo`: `campo IS NULL OR length(campo) <= 60`
- `antes`: `antes IS NULL OR length(antes) <= 2000`
- `depois`: `depois IS NULL OR length(depois) <= 2000`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (curriculo_codigo) | ec_curriculos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (importacao_id) | ec_importacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_alteracoes_importacao_importacao` | não | importacao_id | — | Chave estrangeira. |
| `ec_alteracoes_importacao_disciplina` | não | disciplina_id | disciplina_id IS NOT NULL | Chave estrangeira; histórico de uma disciplina. |
| `ec_alteracoes_importacao_curriculo` | não | curriculo_codigo | curriculo_codigo IS NOT NULL | Chave estrangeira. |

### ec_estado

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Revisão da origem e configuração da preparação, com versões separadas. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Operações EC do portal. |
| Consumidores | Estrutura Curricular, catálogo e preparação da grade. |
| Atualização | Módulo ec, com autorização e marca do batch. |
| Exclusão | Nunca. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Registro único. |
| `revisao` | INTEGER | não | 1 |  | N0 | Incrementada por mudanças oficiais. |
| `config_versao` | INTEGER | não | 1 |  | N0 | Controle da configuração. |
| `periodo_grade` | TEXT | sim |  | FK → ins_periodos_letivos.id | N0 | Referência acadêmica da preparação. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (periodo_grade) | ins_periodos_letivos (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_estado_periodo` | não | periodo_grade | periodo_grade IS NOT NULL | Chave estrangeira da referência. |

### ec_revisao_paginas

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Registro da entrega das páginas de valores PDF a quem confirma a importação. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Operações EC do portal. |
| Consumidores | Estrutura Curricular, catálogo e preparação da grade. |
| Atualização | Módulo ec, com autorização e marca do batch. |
| Exclusão | Recibos vencidos são removidos pela próxima revisão. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `identidade_id` | TEXT | não |  | PK; FK → ace_identidades.id | N1 | Conta que recebeu a página. |
| `assinatura` | TEXT | não |  | PK | N1 | Prévia e pacote revisados. |
| `pagina` | INTEGER | não |  | PK | N0 | Página de cem valores. |
| `entregue_em` | TEXT | não |  |  | N1 | Hora de entrega. |
| `expira_em` | TEXT | não |  |  | N1 | Validade de seis horas. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY(identidade_id,assinatura,pagina)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (identidade_id) | ace_identidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ec_revisao_paginas_expiracao` | não | expira_em | — | Expiração dos recibos. |

### ec_importacao_partes

| Atributo | Valor |
|---|---|
| Domínio | Estrutura Curricular |
| Módulo | ec |
| Finalidade | Livro completo da importação em fragmentos, sem truncar mudanças nem exceder o limite de uma célula do D1. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Planejador da importação confirmada. |
| Consumidores | Histórico paginado da estrutura. |
| Atualização | Só inserção no batch EC.IMPORTACAO.APLICAR. |
| Exclusão | Nunca. |
| Migration | 0064_ec_estrutura_curricular.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `importacao_id` | TEXT | não |  | PK; FK → ec_importacoes.id | N0 | Importação. |
| `numero` | INTEGER | não |  | PK | N0 | Ordem do fragmento. |
| `conteudo` | TEXT | não |  |  | N0 | Fragmento de JSON; reconstrução por ordem, sem corte de informação. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- tabela: `PRIMARY KEY(importacao_id,numero)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (importacao_id) | ec_importacoes (id) | N:1, obrigatória | NO ACTION / NO ACTION |

### Visão ec_vw_disciplinas_efetivas

—

### Gatilho ec_disciplinas_b10_insert

AFTER INSERT em `ec_disciplinas`.

### Gatilho ec_disciplinas_b10_delete

AFTER DELETE em `ec_disciplinas`.

### Gatilho ec_disciplinas_b10_update

AFTER UPDATE em `ec_disciplinas`.

### Gatilho ec_curriculos_b10_insert

AFTER INSERT em `ec_curriculos`.

### Gatilho ec_curriculos_b10_delete

AFTER DELETE em `ec_curriculos`.

### Gatilho ec_curriculos_b10_update

AFTER UPDATE em `ec_curriculos`.

### Gatilho ec_ofertas_b10_insert

AFTER INSERT em `ec_ofertas`.

### Gatilho ec_ofertas_b10_delete

AFTER DELETE em `ec_ofertas`.

### Gatilho ec_ofertas_b10_update

AFTER UPDATE em `ec_ofertas`.

### Gatilho ec_requisitos_b10_insert

AFTER INSERT em `ec_requisitos`.

### Gatilho ec_requisitos_b10_delete

AFTER DELETE em `ec_requisitos`.

### Gatilho ec_requisitos_b10_update

AFTER UPDATE em `ec_requisitos`.

### Gatilho ec_ajustes_disciplina_b10_insert

AFTER INSERT em `ec_ajustes_disciplina`.

### Gatilho ec_ajustes_disciplina_b10_update

AFTER UPDATE em `ec_ajustes_disciplina`.

### Gatilho ec_ajustes_disciplina_b10_delete

AFTER DELETE em `ec_ajustes_disciplina`.

### Gatilho ec_ajustes_oferta_b10_insert

AFTER INSERT em `ec_ajustes_oferta`.

### Gatilho ec_ajustes_oferta_b10_update

AFTER UPDATE em `ec_ajustes_oferta`.

### Gatilho ec_ajustes_oferta_b10_delete

AFTER DELETE em `ec_ajustes_oferta`.

### Gatilho ec_codigos_anteriores_b10_insert

AFTER INSERT em `ec_codigos_anteriores`.

### Gatilho ec_codigos_anteriores_b10_update

AFTER UPDATE em `ec_codigos_anteriores`.

### Gatilho ec_codigos_anteriores_b10_delete

AFTER DELETE em `ec_codigos_anteriores`.

## 65_busp.sql

Futura migration: `0065_busp_segunda_via.sql`. Linhas de referência semeadas: ace_operacoes (13), ace_perfil_operacoes (14), ace_perfis (4), busp_configuracao (1), doc_tipo_formatos (9), doc_tipos (3), ins_servicos (1), sis_modulos (1), sol_campos_texto (1), sol_estados (5), sol_tipos (1).

### busp_pedidos

| Atributo | Valor |
|---|---|
| Domínio | Benefícios e serviços |
| Módulo | busp |
| Finalidade | Dados do pedido de 2ª via que não cabem no núcleo: o caso, quem emitiu, quem confirmou o recolhimento e os carimbos de aviso e de cancelamento. |
| Classe | N1 |
| Retenção | A mesma do pedido. Nada é apagado (BUSP-R05). |
| Origem | Aba Pedidos da planilha SEGUNDA_VIA_BUSP do legado, colunas Tipo, Status, Data Emissão/Responsável, Aviso Retirada Enviado, Data Cancelamento/Responsável e Data Confirmação Financeiro. |
| Consumidores | Formulário do aluno, gerenciador do Serviço de Graduação, Painel do BUSP da Contabilidade, Meus pedidos. |
| Atualização | Criação em BUSP.PEDIDO.ENVIAR. Carimbos em BUSP.PEDIDO.EMITIR, BUSP.PEDIDO.CANCELAR, BUSP.PEDIDO.AVISAR e BUSP.FINANCEIRO.CONFIRMAR, no mesmo batch do estado. |
| Exclusão | Não. |
| Migration | 0065_busp_segunda_via.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido. |
| `tipo_codigo` | TEXT | não | 'BUSP' | FK → sol_solicitacoes.tipo_codigo | N0 | Fixo: o pedido é de 2ª via do BUSP. |
| `caso` | TEXT | não |  |  | N0 | Roubo/furto ou perda/extravio. Defeito não é gravado (BUSP-R01). |
| `ensaio` | INTEGER | não | 0 |  | N1 | Pedido de ensaio, sem e-mail. |
| `emitido_em` | TEXT | sim |  |  | N1 | Instante em que a Graduação registrou a emissão (UTC). |
| `emitido_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem registrou a emissão. |
| `aviso_emissao_em` | TEXT | sim |  |  | N1 | Instante em que o aviso de emissão foi para a fila. NULL se a equipe não marcou o aviso. |
| `aviso_retirada_em` | TEXT | sim |  |  | N1 | Último aviso de retirada aceito na fila. O reenvio substitui o carimbo; o anterior fica na auditoria (BUSP-R08). |
| `aviso_retirada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem enviou o último aviso de retirada. |
| `aviso_reenvios` | INTEGER | não | 0 |  | N1 | Quantas vezes o aviso de retirada foi reenviado. |
| `cancelado_em` | TEXT | sim |  |  | N1 | Instante do cancelamento na análise (UTC). |
| `cancelado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem cancelou. |
| `motivo_cancelamento` | TEXT | sim |  |  | N2 | Motivo interno do cancelamento. O aluno não é avisado por e-mail (BUSP-R05). |
| `confirmado_em` | TEXT | sim |  |  | N1 | Instante da confirmação do recolhimento (UTC). |
| `confirmado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem confirmou o recolhimento na Contabilidade (BUSP-R07). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo_codigo`: `tipo_codigo = 'BUSP'`
- `caso`: `caso IN ('ROUBO_FURTO', 'PERDA_EXTRAVIO')`
- `ensaio`: `ensaio IN (0, 1)`
- `emitido_em`: `emitido_em IS NULL OR emitido_em GLOB '????-??-??T??:??:??.???Z'`
- `aviso_emissao_em`: `aviso_emissao_em IS NULL OR aviso_emissao_em GLOB '????-??-??T??:??:??.???Z'`
- `aviso_retirada_em`: `aviso_retirada_em IS NULL OR aviso_retirada_em GLOB '????-??-??T??:??:??.???Z'`
- `aviso_reenvios`: `typeof(aviso_reenvios) = 'integer' AND aviso_reenvios >= 0`
- `cancelado_em`: `cancelado_em IS NULL OR cancelado_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo_cancelamento`: `motivo_cancelamento IS NULL OR length(motivo_cancelamento) BETWEEN 1 AND 1000`
- `confirmado_em`: `confirmado_em IS NULL OR confirmado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`
- tabela: `CHECK ((emitido_em IS NULL) = (emitido_por_pessoa_id IS NULL))`
- tabela: `CHECK ((aviso_retirada_em IS NULL) = (aviso_retirada_por_pessoa_id IS NULL))`
- tabela: `CHECK ((cancelado_em IS NULL) = (cancelado_por_pessoa_id IS NULL))`
- tabela: `CHECK ((confirmado_em IS NULL) = (confirmado_por_pessoa_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (confirmado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (cancelado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (aviso_retirada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (emitido_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `busp_pedidos_tipo` | sim | solicitacao_id, tipo_codigo | — | Chave estrangeira composta com o núcleo. |
| `busp_pedidos_emitido_por` | não | emitido_por_pessoa_id | emitido_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `busp_pedidos_aviso_por` | não | aviso_retirada_por_pessoa_id | aviso_retirada_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `busp_pedidos_cancelado_por` | não | cancelado_por_pessoa_id | cancelado_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `busp_pedidos_confirmado_por` | não | confirmado_por_pessoa_id | confirmado_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `busp_pedidos_caso` | não | caso, solicitacao_id | — | Filas por caso, junto do estado do pedido. |

Regras citadas: BUSP-R01, BUSP-R05, BUSP-R07, BUSP-R08. Decisões pendentes e lacunas citadas: —.

### busp_configuracao

| Atributo | Valor |
|---|---|
| Domínio | Benefícios e serviços |
| Módulo | busp |
| Finalidade | Uma linha só com o que muda sem publicação: e-mail do aviso de perda, taxa, local, horário, prazo e a dica da catraca. O formulário e os e-mails leem daqui; o valor não se repete no código. |
| Classe | N0 |
| Retenção | Permanente. A linha não é apagada; local, horário, prazo e dica podem ficar vazios. |
| Origem | Célula F2 da aba Permissoes e os textos repetidos no formulário legado (achado F13). Em 05/12/2026 o responsável confirmou a taxa de R$ 18,38 para perda ou extravio. Local, horário, prazo e dica nascem vazios. |
| Consumidores | Formulário do aluno, aviso ao Serviço Técnico de Apoio Financeiro, tela de defeito. |
| Atualização | BUSP.CONFIGURACAO.SALVAR, pelo Serviço de Graduação ou pelo administrador. |
| Exclusão | Não. |
| Migration | 0065_busp_segunda_via.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Linha única. |
| `email_financeiro` | TEXT | sim |  |  | N2 | Destino do aviso de perda ou extravio. Vazio: o pedido fica gravado e o gerenciador mostra que o aviso não saiu. |
| `taxa_texto` | TEXT | sim |  |  | N0 | Taxa de perda ou extravio mostrada ao aluno. O inicial é R$ 18,38. Roubo ou furto com boletim que menciona o BUSP é isento e não usa este valor. |
| `local_texto` | TEXT | sim |  |  | N0 | Onde retirar e onde tratar defeito. NULL enquanto a Graduação não informar. |
| `horario_texto` | TEXT | sim |  |  | N0 | Horário do balcão. NULL enquanto a Graduação não informar. |
| `prazo_texto` | TEXT | sim |  |  | N0 | Prazo médio informado ao aluno. NULL enquanto a Graduação não informar. |
| `dica_catraca_texto` | TEXT | sim |  |  | N0 | Dica da catraca. NULL até a Graduação gravar o texto. Não nasce preenchida. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |
| `atualizada_em` | TEXT | não |  |  | N0 | Última gravação (UTC). |
| `atualizada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem gravou por último. NULL na criação da linha. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `id = 1`
- `email_financeiro`: `email_financeiro IS NULL OR (length(email_financeiro) BETWEEN 6 AND 254 AND email_financeiro = lower(email_financeiro) AND instr(email_financeiro, '@') > 1)`
- `taxa_texto`: `taxa_texto IS NULL OR length(taxa_texto) BETWEEN 1 AND 200`
- `local_texto`: `local_texto IS NULL OR length(local_texto) BETWEEN 1 AND 300`
- `horario_texto`: `horario_texto IS NULL OR length(horario_texto) BETWEEN 1 AND 200`
- `prazo_texto`: `prazo_texto IS NULL OR length(prazo_texto) BETWEEN 1 AND 200`
- `dica_catraca_texto`: `dica_catraca_texto IS NULL OR length(dica_catraca_texto) BETWEEN 1 AND 500`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (atualizada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `busp_configuracao_autor` | não | atualizada_por_pessoa_id | atualizada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

## 66_pes_telefones.sql

Futura migration: `0066_pes_telefones.sql`. Linhas de referência semeadas: nenhuma.

## 67_busp_cancelamento.sql

Futura migration: `0067_busp_cancelamento.sql`. Linhas de referência semeadas: ace_operacoes (1).

## 68_mix.sql

Futura migration: `0068_mix_matricula_intercambistas.sql`. Linhas de referência semeadas: ace_operacoes (5), ace_perfil_operacoes (8), ace_perfis (3), ins_servicos (2), sis_modulos (1), sol_estados (2), sol_tipos (1).

### mix_pedidos

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | mix |
| Finalidade | Subtipo do pedido de matrícula dos intercambistas: inclusão ou exclusão, ligado ao serviço da janela correspondente. |
| Classe | N2 |
| Retenção | A mesma do pedido (a validar institucionalmente; nenhuma peça do legado apaga linhas). |
| Origem | Planilha dos pedidos do legado (uma linha por disciplina com o mesmo protocolo). Aqui o envio é um pedido e cada disciplina é um item. |
| Consumidores | mix_itens, formulário do intercambista, gerenciador da equipe, Meus pedidos. |
| Atualização | Só na criação. |
| Exclusão | Não. |
| Migration | 0068_mix_matricula_intercambistas.sql (proposta) |
| Referenciada por | mix_itens (solicitacao_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → sol_solicitacoes.id; única | N1 | Pedido. |
| `tipo_codigo` | TEXT | não | 'MIX' | FK → sol_solicitacoes.tipo_codigo | N0 | Fixo: o pedido é de matrícula de intercambista. |
| `modalidade` | TEXT | não |  |  | N0 | Inclusão ou exclusão, cada uma com a própria janela. |
| `servico_codigo` | TEXT | não |  | FK → ins_servicos.codigo | N0 | Serviço cuja janela autorizou o envio. |
| `ensaio` | INTEGER | não | 0 |  | N1 | 1 = apresentação, sem e-mail. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `tipo_codigo`: `tipo_codigo = 'MIX'`
- `modalidade`: `modalidade IN ('INCLUSAO', 'EXCLUSAO')`
- `ensaio`: `ensaio IN (0, 1)`
- tabela: `FOREIGN KEY (solicitacao_id, tipo_codigo) REFERENCES sol_solicitacoes (id, tipo_codigo)`
- tabela: `CHECK ((modalidade = 'INCLUSAO' AND servico_codigo = 'MIX_INC') OR (modalidade = 'EXCLUSAO' AND servico_codigo = 'MIX_EXC'))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (solicitacao_id, tipo_codigo) | sol_solicitacoes (id, tipo_codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ins_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `mix_pedidos_servico` | não | servico_codigo | — | Chave estrangeira. |

### mix_itens

| Atributo | Valor |
|---|---|
| Domínio | Matrículas e Trancamentos |
| Módulo | mix |
| Finalidade | Cada disciplina do envio, com decisão própria. O identificador nasce na gravação do pedido. |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Colunas H, I, L e M da planilha dos pedidos. O código ou o nome digitado fica em codigo_informado; a comparação usa a chave normalizada. |
| Consumidores | Formulário (lista do próprio aluno), gerenciador, aviso ao aluno. |
| Atualização | Criação no envio; decisão pela equipe, só enquanto pendente. |
| Exclusão | Não. |
| Migration | 0068_mix_matricula_intercambistas.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `solicitacao_id` | TEXT | não |  | PK; FK → mix_pedidos.solicitacao_id | N1 | Pedido. |
| `ordem` | INTEGER | não |  | PK | N1 | Posição no envio. |
| `codigo_informado` | TEXT | não |  |  | N1 | Código ou nome como ficou depois da limpeza. |
| `chave` | TEXT | não |  |  | N1 | Forma comparável: sem acento, minúsculas, espaços simples. |
| `turma` | TEXT | sim |  |  | N1 | Turma, quando informada. |
| `situacao` | TEXT | não | 'PENDENTE' |  | N1 | Decisão da equipe. Pendente, deferido ou indeferido. |
| `decidida_em` | TEXT | sim |  |  | N1 | Instante da decisão (UTC). |
| `decidida_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem decidiu. Nulo em conta de setor sem pessoa. |
| `motivo` | TEXT | sim |  |  | N2 | Motivo do indeferimento, mostrado ao aluno. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista da disciplina. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ordem`: `typeof(ordem) = 'integer' AND ordem BETWEEN 1 AND 15`
- `codigo_informado`: `length(codigo_informado) BETWEEN 1 AND 80`
- `chave`: `length(chave) BETWEEN 1 AND 80`
- `turma`: `turma IS NULL OR length(turma) BETWEEN 1 AND 20`
- `situacao`: `situacao IN ('PENDENTE', 'DEFERIDO', 'INDEFERIDO')`
- `decidida_em`: `decidida_em IS NULL OR decidida_em GLOB '????-??-??T??:??:??.???Z'`
- `motivo`: `motivo IS NULL OR length(motivo) BETWEEN 1 AND 500`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `PRIMARY KEY (solicitacao_id, ordem)`
- tabela: `CHECK ((situacao = 'PENDENTE') = (decidida_em IS NULL))`
- tabela: `CHECK ((situacao = 'INDEFERIDO') = (motivo IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (decidida_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitacao_id) | mix_pedidos (solicitacao_id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `mix_itens_chave` | não | chave, situacao | — | Disciplinas já pedidas da mesma pessoa. |
| `mix_itens_autor` | não | decidida_por_pessoa_id | decidida_por_pessoa_id IS NOT NULL | Chave estrangeira. |

## 69_ins_unidades_setores.sql

Futura migration: `0069_ins_unidades_setores.sql`. Linhas de referência semeadas: ace_operacoes (2), ace_perfil_operacoes (2), ins_tipos_unidade (2).

### Gatilho ins_unidades_sem_exclusao

BEFORE DELETE em `ins_unidades`.

## 70_gh.sql

Futura migration: `0070_gh_grade_horaria.sql`. Linhas de referência semeadas: ace_operacoes (11), ace_perfil_operacoes (22).

### gh_ciclos

| Atributo | Valor |
|---|---|
| Domínio | Planejamento e Grade Horária |
| Módulo | gh |
| Finalidade | Um ciclo de elaboração da grade por semestre letivo: preparação pela Graduação, liberação com prazo de envio e prorrogação. |
| Classe | N1 |
| Retenção | Permanente (é a referência dos horários do mesmo semestre do ano seguinte). |
| Origem | GH.CICLO.CRIAR, a partir da Estrutura Curricular do semestre (§6). Os horários das obrigatórias podem vir do ciclo do mesmo semestre do ano anterior. |
| Consumidores | Telas do docente, da secretaria e da Graduação; operações GH.*. |
| Atualização | Liberação e prorrogação pela Graduação; revisao aumenta a cada mudança nas turmas, encontros, ministrantes, entregas e avais. |
| Exclusão | Não. |
| Migration | 0070_gh_grade_horaria.sql (proposta) |
| Referenciada por | gh_ciclos (horarios_de_ciclo_id), gh_entregas (ciclo_id), gh_publicacoes (ciclo_id), gh_turmas (ciclo_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `periodo_letivo_id` | TEXT | não |  | FK → ins_periodos_letivos.id; única | N0 | Semestre letivo do ciclo (AAAAS); um ciclo por semestre. |
| `situacao` | TEXT | não | 'PREPARACAO' |  | N0 | Preparação pela Graduação ou liberado aos departamentos. |
| `prazo_envio` | TEXT | sim |  |  | N0 | Fim do prazo de envio departamental (UTC); a Graduação pode prorrogar. |
| `liberado_em` | TEXT | sim |  |  | N0 | Primeira liberação (UTC). |
| `liberado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem liberou. |
| `horarios_de_ciclo_id` | TEXT | sim |  | FK → gh_ciclos.id | N0 | Ciclo do mesmo semestre do ano anterior de onde vieram os horários das obrigatórias, quando houve. |
| `revisao` | INTEGER | não | 1 |  | N0 | Aumenta a cada mudança no ciclo; o envio departamental confere a revisão lida. |
| `revisao_fixos` | INTEGER | não | 1 |  | N0 | Aumenta quando muda o horário ou a modalidade de uma obrigatória do Psicólogo; a gravação de optativa confere a revisão lida. |
| `criado_em` | TEXT | não |  |  | N0 | Instante da criação (UTC). |
| `criado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem criou. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista da liberação e da prorrogação. |
| `historico` | INTEGER | não | 0 |  | N0 acrescida em 0071_gh_historico.sql | Grade já realizada, cadastrada pela Graduação como histórico: não é liberada aos departamentos e serve de prévia para o mesmo semestre do ano seguinte. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `situacao`: `situacao IN ('PREPARACAO', 'LIBERADO')`
- `prazo_envio`: `prazo_envio IS NULL OR prazo_envio GLOB '????-??-??T??:??:??.???Z'`
- `liberado_em`: `liberado_em IS NULL OR liberado_em GLOB '????-??-??T??:??:??.???Z'`
- `revisao`: `typeof(revisao) = 'integer' AND revisao >= 1`
- `revisao_fixos`: `typeof(revisao_fixos) = 'integer' AND revisao_fixos >= 1`
- `criado_em`: `criado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `historico`: `historico IN (0, 1)`
- tabela: `CHECK (situacao = 'PREPARACAO' OR (prazo_envio IS NOT NULL AND liberado_em IS NOT NULL))`
- tabela: `CHECK (horarios_de_ciclo_id IS NULL OR horarios_de_ciclo_id <> id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (criado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (horarios_de_ciclo_id) | gh_ciclos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (liberado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (periodo_letivo_id) | ins_periodos_letivos (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_ciclos_liberado_por` | não | liberado_por_pessoa_id | liberado_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `gh_ciclos_criado_por` | não | criado_por_pessoa_id | criado_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `gh_ciclos_horarios_de` | não | horarios_de_ciclo_id | horarios_de_ciclo_id IS NOT NULL | Chave estrangeira. |

### gh_turmas

| Atributo | Valor |
|---|---|
| Domínio | Planejamento e Grade Horária |
| Módulo | gh |
| Finalidade | A turma de uma disciplina no ciclo, com a ficha compartilhada pelos ministrantes: oferta, horários em encontros, vagas por público, marcação de vagas conforme o oferecimento anterior e "turma aberta" no Júpiter. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | GH.CICLO.CRIAR copia da Estrutura Curricular o código, o nome, o grupo, o tipo e o semestre ideal (Formação de Psicólogo como referência, §9.1) e os créditos-aula. A ficha é preenchida pelos ministrantes, conferida pela secretaria e corrigida pela Graduação. |
| Consumidores | Telas do docente, da secretaria e da Graduação; grade visual do ciclo. |
| Atualização | Pelos ministrantes e pela secretaria até o envio do departamento; depois, só pela Graduação (§4). |
| Exclusão | Não. |
| Migration | 0070_gh_grade_horaria.sql (proposta) |
| Referenciada por | gh_avais (turma_id), gh_ministrantes (turma_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `ciclo_id` | TEXT | não |  | FK → gh_ciclos.id | N0 | Ciclo. |
| `disciplina_id` | TEXT | não |  | FK → ec_disciplinas.id | N0 | Disciplina da Estrutura Curricular. |
| `numero` | INTEGER | não | 1 |  | N0 | Turma da disciplina no ciclo; teórica tem uma (§6). Turmas paralelas continuam em aberto. |
| `codigo` | TEXT | não |  |  | N0 | Código da disciplina na criação do ciclo. |
| `nome` | TEXT | não |  |  | N0 | Nome da disciplina na criação do ciclo (com a observação da grade). |
| `grupo` | TEXT | não |  |  | N0 | Grupo da preparação da Estrutura (B10): departamento, interdepartamental 470 ou outras unidades. |
| `departamento_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Departamento dono (PSA, PSC, PSE, PST); NULL nas 470 e nas de outras unidades. |
| `modalidade` | TEXT | sim |  |  | N0 | Marcada pela Graduação antes de liberar; NULL = ainda não marcada. |
| `tipo` | TEXT | sim |  |  | N0 | Tipo de referência (Psicólogo, depois Bacharelado, depois Licenciatura). |
| `periodo_ideal` | INTEGER | sim |  |  | N0 | Semestre ideal de referência, para exibir e filtrar. |
| `tipo_psicologo` | TEXT | sim |  |  | N0 | Tipo na Formação de Psicólogo; NULL = não está no Psicólogo. |
| `periodo_psicologo` | INTEGER | sim |  |  | N0 | Semestre ideal no Psicólogo; usado no conflito (§9.1). |
| `creditos_aula` | INTEGER | sim |  |  | N0 | Créditos-aula: horas semanais da aula (§9.1). |
| `oferta` | TEXT | sim |  |  | N0 | Optativa: será ou não oferecida; NULL = sem resposta. Obrigatória: sempre OFERECIDA (§9.6). |
| `justificativa` | TEXT | sim |  |  | N1 | Motivo da não oferta, levado à CG (§9.6). |
| `encontros_json` | TEXT | não | '[]' |  | N0 | Encontros semanais: [{dia 1–5, inicio, fim em minutos}] (§9.3). |
| `vagas_psicologia` | INTEGER | sim |  |  | N0 | Vagas para alunos de Psicologia; NULL = não informado (não é zero). |
| `vagas_fora` | INTEGER | sim |  |  | N0 | Vagas para alunos de fora. |
| `vagas_intercambistas` | INTEGER | sim |  |  | N0 | Vagas para intercambistas. |
| `vagas_sessenta` | INTEGER | sim |  |  | N0 | Vagas para o Programa 60+. |
| `vagas_conforme_anterior` | INTEGER | não | 0 |  | N0 | "Definir vagas conforme oferecimento anterior": só marcação; os campos de vagas ficam vazios (§9.4). |
| `vagas_registradas_em` | TEXT | sim |  |  | N0 | Quando a Graduação registrou as vagas de uma turma marcada (§9.4). |
| `vagas_registradas_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem registrou essas vagas. |
| `excecao_cg` | INTEGER | não | 0 |  | N0 | Aula na segunda à tarde autorizada pela CG; só a Graduação marca (§9.9). |
| `excecao_cg_registro` | TEXT | sim |  |  | N1 | Referência da autorização da CG (texto livre da Graduação). |
| `turma_aberta` | INTEGER | não | 0 |  | N0 | Graduação já lançou a turma no Júpiter (§2). |
| `turma_aberta_em` | TEXT | sim |  |  | N0 | Quando marcou. |
| `turma_aberta_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem marcou. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista: avisa antes de sobrescrever a alteração de outra pessoa (§9.7). |
| `versao_departamental` | INTEGER | não | 1 |  | N0 | Aumenta só com mudança feita por docente ou secretaria; o aval da 470 é sobre ela (§9.10). |
| `alterada_em` | TEXT | não |  |  | N0 | Última alteração (UTC). |
| `alterada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem alterou por último. |
| `fechada_em` | TEXT | sim |  |  | N0 acrescida em 0080_gh_edicao_no_semestre.sql | Turma fechada pela Graduação depois de oferecida (UTC); sai da grade, e a ficha fica guardada. NULL = não fechada. |
| `fechada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 acrescida em 0080_gh_edicao_no_semestre.sql | Quem fechou. |
| `fechada_motivo` | TEXT | sim |  |  | N1 acrescida em 0080_gh_edicao_no_semestre.sql | Motivo do fechamento; não aparece para os alunos. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `numero`: `typeof(numero) = 'integer' AND numero BETWEEN 1 AND 99`
- `codigo`: `length(codigo) BETWEEN 3 AND 12`
- `nome`: `length(nome) BETWEEN 1 AND 400`
- `grupo`: `grupo IN ('PSA', 'PSC', 'PSE', 'PST', 'INTER', 'OUTRAS')`
- `modalidade`: `modalidade IS NULL OR modalidade IN ('TEORICA', 'PRATICA')`
- `tipo`: `tipo IS NULL OR tipo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')`
- `periodo_ideal`: `periodo_ideal IS NULL OR (typeof(periodo_ideal) = 'integer' AND periodo_ideal BETWEEN 1 AND 20)`
- `tipo_psicologo`: `tipo_psicologo IS NULL OR tipo_psicologo IN ('OBRIGATORIA', 'ELETIVA', 'LIVRE')`
- `periodo_psicologo`: `periodo_psicologo IS NULL OR (typeof(periodo_psicologo) = 'integer' AND periodo_psicologo BETWEEN 1 AND 20)`
- `creditos_aula`: `creditos_aula IS NULL OR (typeof(creditos_aula) = 'integer' AND creditos_aula >= 0)`
- `oferta`: `oferta IS NULL OR oferta IN ('OFERECIDA', 'NAO_OFERECIDA')`
- `justificativa`: `justificativa IS NULL OR length(justificativa) BETWEEN 1 AND 2000`
- `encontros_json`: `json_valid(encontros_json) AND json_type(encontros_json) = 'array' AND json_array_length(encontros_json) <= 5 AND length(encontros_json) <= 400`
- `vagas_psicologia`: `vagas_psicologia IS NULL OR (typeof(vagas_psicologia) = 'integer' AND vagas_psicologia BETWEEN 0 AND 999)`
- `vagas_fora`: `vagas_fora IS NULL OR (typeof(vagas_fora) = 'integer' AND vagas_fora BETWEEN 0 AND 999)`
- `vagas_intercambistas`: `vagas_intercambistas IS NULL OR (typeof(vagas_intercambistas) = 'integer' AND vagas_intercambistas BETWEEN 0 AND 999)`
- `vagas_sessenta`: `vagas_sessenta IS NULL OR (typeof(vagas_sessenta) = 'integer' AND vagas_sessenta BETWEEN 0 AND 999)`
- `vagas_conforme_anterior`: `vagas_conforme_anterior IN (0, 1)`
- `vagas_registradas_em`: `vagas_registradas_em IS NULL OR vagas_registradas_em GLOB '????-??-??T??:??:??.???Z'`
- `excecao_cg`: `excecao_cg IN (0, 1)`
- `excecao_cg_registro`: `excecao_cg_registro IS NULL OR length(excecao_cg_registro) BETWEEN 1 AND 300`
- `turma_aberta`: `turma_aberta IN (0, 1)`
- `turma_aberta_em`: `turma_aberta_em IS NULL OR turma_aberta_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `versao_departamental`: `typeof(versao_departamental) = 'integer' AND versao_departamental >= 1`
- `alterada_em`: `alterada_em GLOB '????-??-??T??:??:??.???Z'`
- `fechada_em`: `fechada_em IS NULL OR fechada_em GLOB '????-??-??T??:??:??.???Z'`
- `fechada_motivo`: `fechada_motivo IS NULL OR (fechada_em IS NOT NULL AND length(fechada_motivo) BETWEEN 1 AND 300)`
- tabela: `UNIQUE (ciclo_id, disciplina_id, numero)`
- tabela: `CHECK (tipo IS NOT 'OBRIGATORIA' OR oferta IS NOT 'NAO_OFERECIDA')`
- tabela: `CHECK (justificativa IS NULL OR oferta = 'NAO_OFERECIDA')`
- tabela: `CHECK (vagas_conforme_anterior = 0 OR (vagas_psicologia IS NULL AND vagas_fora IS NULL AND vagas_intercambistas IS NULL AND vagas_sessenta IS NULL))`
- tabela: `CHECK (turma_aberta = 0 OR vagas_conforme_anterior = 0)`
- tabela: `CHECK ((turma_aberta = 1) = (turma_aberta_em IS NOT NULL))`
- tabela: `CHECK (excecao_cg = 1 OR excecao_cg_registro IS NULL)`
- tabela: `CHECK ((grupo IN ('PSA', 'PSC', 'PSE', 'PST')) OR departamento_id IS NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (fechada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (alterada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (turma_aberta_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (vagas_registradas_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (departamento_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (disciplina_id) | ec_disciplinas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (ciclo_id) | gh_ciclos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_turmas_disciplina` | não | disciplina_id | — | Chave estrangeira. |
| `gh_turmas_departamento` | não | departamento_id | departamento_id IS NOT NULL | Chave estrangeira; turmas de um departamento. |
| `gh_turmas_grupo` | não | ciclo_id, grupo | — | Interdepartamentais e outras unidades do ciclo. |
| `gh_turmas_vagas_por` | não | vagas_registradas_por_pessoa_id | vagas_registradas_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `gh_turmas_aberta_por` | não | turma_aberta_por_pessoa_id | turma_aberta_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `gh_turmas_alterada_por` | não | alterada_por_pessoa_id | alterada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

### gh_ministrantes

| Atributo | Valor |
|---|---|
| Domínio | Planejamento e Grade Horária |
| Módulo | gh |
| Finalidade | Docente que se declarou ministrante da turma (ou que a secretaria registrou), com o departamento do vínculo docente no momento: dá o direito de editar a ficha (§9.7) e define os departamentos que conferem a 470 (§9.10). |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | GH.PARTICIPACAO.SALVAR (o próprio docente), GH.MINISTRANTE.SALVAR (secretaria do departamento) e GH.TURMA.SALVAR (Graduação). |
| Consumidores | Fichas, conferência, avais das 470, lista para o lançamento no Júpiter. |
| Atualização | A retirada marca retirada_em; não apaga a linha. |
| Exclusão | Não. |
| Migration | 0070_gh_grade_horaria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `turma_id` | TEXT | não |  | FK → gh_turmas.id | N0 | Turma. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Docente. |
| `departamento_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Departamento do vínculo docente na declaração. |
| `declarado_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `declarado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem registrou (o próprio docente, a secretaria ou a Graduação). |
| `retirado_em` | TEXT | sim |  |  | N0 | Retirada da declaração (UTC); NULL = vigente. |
| `retirado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem retirou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `declarado_em`: `declarado_em GLOB '????-??-??T??:??:??.???Z'`
- `retirado_em`: `retirado_em IS NULL OR retirado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK ((retirado_em IS NULL) = (retirado_por_pessoa_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (retirado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (declarado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (departamento_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (turma_id) | gh_turmas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_ministrantes_vigente` | sim | turma_id, pessoa_id | retirado_em IS NULL | Uma declaração vigente por docente e turma. |
| `gh_ministrantes_turma` | não | turma_id | — | Chave estrangeira. |
| `gh_ministrantes_pessoa` | não | pessoa_id | — | Chave estrangeira; turmas de um docente. |
| `gh_ministrantes_departamento` | não | departamento_id | departamento_id IS NOT NULL | Chave estrangeira. |
| `gh_ministrantes_declarado_por` | não | declarado_por_pessoa_id | declarado_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `gh_ministrantes_retirado_por` | não | retirado_por_pessoa_id | retirado_por_pessoa_id IS NOT NULL | Chave estrangeira. |

### gh_entregas

| Atributo | Valor |
|---|---|
| Domínio | Planejamento e Grade Horária |
| Módulo | gh |
| Finalidade | Envio da grade conferida de um departamento à Graduação. Depois dele, a entrega fica somente para leitura para a secretaria e os docentes do departamento (§4). |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | GH.ENTREGA.ENVIAR, só pela secretaria do departamento, dentro do prazo e sem pendências (§9.4). |
| Consumidores | Consolidação pela Graduação; trava de edição do departamento. |
| Atualização | Não. |
| Exclusão | Não. |
| Migration | 0070_gh_grade_horaria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `ciclo_id` | TEXT | não |  | PK; FK → gh_ciclos.id | N0 | Ciclo. |
| `departamento_id` | TEXT | não |  | PK; FK → ins_unidades.id | N0 | Departamento que enviou. |
| `enviada_em` | TEXT | não |  |  | N0 | Instante do envio (UTC). |
| `enviada_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Secretaria que enviou. |
| `revisao_ciclo` | INTEGER | não |  |  | N0 | Revisão do ciclo conferida no envio. |
| `turmas` | INTEGER | não |  |  | N0 | Turmas do departamento entregues (contagem do resumo). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `enviada_em`: `enviada_em GLOB '????-??-??T??:??:??.???Z'`
- `revisao_ciclo`: `typeof(revisao_ciclo) = 'integer' AND revisao_ciclo >= 1`
- `turmas`: `typeof(turmas) = 'integer' AND turmas >= 0`
- tabela: `PRIMARY KEY (ciclo_id, departamento_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (enviada_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (departamento_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (ciclo_id) | gh_ciclos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_entregas_departamento` | não | departamento_id | — | Chave estrangeira. |
| `gh_entregas_por` | não | enviada_por_pessoa_id | — | Chave estrangeira. |

### gh_avais

| Atributo | Valor |
|---|---|
| Domínio | Planejamento e Grade Horária |
| Módulo | gh |
| Finalidade | Aval de um departamento representado sobre a versão departamental de uma 470, dado no envio da sua grade (§9.10). |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | GH.ENTREGA.ENVIAR grava um aval para cada 470 em que o departamento está representado pelos ministrantes. |
| Consumidores | Consolidação: a 470 segue quando todos os departamentos representados deram aval e há aval sobre a versão atual. |
| Atualização | Não. |
| Exclusão | Não. |
| Migration | 0070_gh_grade_horaria.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `turma_id` | TEXT | não |  | PK; FK → gh_turmas.id | N0 | Turma 470. |
| `departamento_id` | TEXT | não |  | PK; FK → ins_unidades.id | N0 | Departamento que deu o aval. |
| `versao_departamental` | INTEGER | não |  | PK | N0 | Versão departamental da ficha avalizada. |
| `registrado_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `registrado_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Secretaria que enviou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `versao_departamental`: `typeof(versao_departamental) = 'integer' AND versao_departamental >= 1`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (turma_id, departamento_id, versao_departamental)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (registrado_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (departamento_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (turma_id) | gh_turmas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_avais_departamento` | não | departamento_id | — | Chave estrangeira. |
| `gh_avais_por` | não | registrado_por_pessoa_id | — | Chave estrangeira. |

### Gatilho gh_turmas_revisao_insert

AFTER INSERT em `gh_turmas`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_turmas_revisao_update

AFTER UPDATE em `gh_turmas`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_turmas_sem_exclusao

BEFORE DELETE em `gh_turmas`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_ministrantes_revisao_insert

AFTER INSERT em `gh_ministrantes`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_ministrantes_revisao_update

AFTER UPDATE em `gh_ministrantes`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_ministrantes_sem_exclusao

BEFORE DELETE em `gh_ministrantes`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_entregas_revisao_insert

AFTER INSERT em `gh_entregas`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_entregas_sem_alteracao

BEFORE UPDATE em `gh_entregas`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_entregas_sem_exclusao

BEFORE DELETE em `gh_entregas`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_avais_revisao_insert

AFTER INSERT em `gh_avais`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_avais_sem_alteracao

BEFORE UPDATE em `gh_avais`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

### Gatilho gh_avais_sem_exclusao

BEFORE DELETE em `gh_avais`. A revisão do ciclo muda com qualquer alteração das turmas e do que depende delas. O envio departamental confere a revisão que validou.

## 71_gh_historico.sql

Futura migration: `0071_gh_historico.sql`. Linhas de referência semeadas: ace_operacoes (1), ace_perfil_operacoes (2).

## 72_aud_imutabilidade.sql

Futura migration: `0072_aud_imutabilidade.sql`. Linhas de referência semeadas: nenhuma.

### Gatilho col_versoes_sem_alteracao

BEFORE UPDATE em `col_versoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho col_versoes_sem_exclusao

BEFORE DELETE em `col_versoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho col_versao_habilitacoes_sem_alteracao

BEFORE UPDATE em `col_versao_habilitacoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho col_versao_habilitacoes_sem_exclusao

BEFORE DELETE em `col_versao_habilitacoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho col_documentos_sem_alteracao

BEFORE UPDATE em `col_documentos`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho col_documentos_sem_exclusao

BEFORE DELETE em `col_documentos`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho dip_encaminhamentos_sem_alteracao

BEFORE UPDATE em `dip_encaminhamentos`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho dip_encaminhamentos_sem_exclusao

BEFORE DELETE em `dip_encaminhamentos`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho dip_comunicacoes_sem_alteracao

BEFORE UPDATE em `dip_comunicacoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho dip_comunicacoes_sem_exclusao

BEFORE DELETE em `dip_comunicacoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho dip_notas_sem_alteracao

BEFORE UPDATE em `dip_notas`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho dip_notas_sem_exclusao

BEFORE DELETE em `dip_notas`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho rc_revisoes_sem_alteracao

BEFORE UPDATE em `rc_revisoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho rc_revisoes_sem_exclusao

BEFORE DELETE em `rc_revisoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_cargas_sem_alteracao

BEFORE UPDATE em `ec_cargas`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_cargas_sem_exclusao

BEFORE DELETE em `ec_cargas`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_historico_sem_alteracao

BEFORE UPDATE em `ec_historico`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_historico_sem_exclusao

BEFORE DELETE em `ec_historico`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_importacoes_sem_alteracao

BEFORE UPDATE em `ec_importacoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_importacoes_sem_exclusao

BEFORE DELETE em `ec_importacoes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_importacao_curriculos_sem_alteracao

BEFORE UPDATE em `ec_importacao_curriculos`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_importacao_curriculos_sem_exclusao

BEFORE DELETE em `ec_importacao_curriculos`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_alteracoes_importacao_sem_alteracao

BEFORE UPDATE em `ec_alteracoes_importacao`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_alteracoes_importacao_sem_exclusao

BEFORE DELETE em `ec_alteracoes_importacao`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_importacao_partes_sem_alteracao

BEFORE UPDATE em `ec_importacao_partes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho ec_importacao_partes_sem_exclusao

BEFORE DELETE em `ec_importacao_partes`. Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas, gh_avais) tinham gatilhos; os outros registros declarados "só inserção" dependiam de o Worker ser o único escritor. O Worker não altera nem apaga nenhuma destas tabelas; os gatilhos passam a recusar também um engano de outro escritor (console do D1, script de operação).

### Gatilho sol_eventos_sem_alteracao

BEFORE UPDATE em `sol_eventos`. Só contra alteração: a importação de pessoas do operador (sqlLimpeza em laboratorio/pessoas-reais/importacao.mjs) apaga os pedidos de TRT de teste da conta mestre e das personas fictícias com os eventos, notas e decisões.

### Gatilho sol_notas_sem_alteracao

BEFORE UPDATE em `sol_notas`. Só contra alteração: a importação de pessoas do operador (sqlLimpeza em laboratorio/pessoas-reais/importacao.mjs) apaga os pedidos de TRT de teste da conta mestre e das personas fictícias com os eventos, notas e decisões.

### Gatilho sol_decisoes_identificacao_sem_alteracao

BEFORE UPDATE em `sol_decisoes_identificacao`. Só contra alteração: a importação de pessoas do operador (sqlLimpeza em laboratorio/pessoas-reais/importacao.mjs) apaga os pedidos de TRT de teste da conta mestre e das personas fictícias com os eventos, notas e decisões.

## 73_doc_aluno_abre_anexo.sql

Futura migration: `0073_doc_aluno_abre_anexo.sql`. Linhas de referência semeadas: ace_operacoes (2).

## 74_busp_equipe_abre_anexo.sql

Futura migration: `0074_busp_equipe_abre_anexo.sql`. Linhas de referência semeadas: ace_operacoes (2), ace_perfil_operacoes (3).

## 75_doc_conferencia_no_uso.sql

Futura migration: `0075_doc_conferencia_no_uso.sql`. Linhas de referência semeadas: ace_operacoes (1).

## 76_ins_setores_gerenciador.sql

Futura migration: `0076_ins_setores_gerenciador.sql`. Linhas de referência semeadas: ace_operacoes (1), ace_perfil_operacoes (4).

### Gatilho ins_unidades_exclusao_sem_uso

BEFORE DELETE em `ins_unidades`. A 0069 recusava apagar qualquer unidade. O Caio pediu excluir setor (08/12/2026): só sai a unidade que nada usa; a que já tem vínculo, conta, acesso, curso, disciplina ou registro da grade continua sendo desativada (encerrada_em), como antes. A caixa institucional do próprio setor (ins_contatos_setor) é apagada junto pela operação, antes da unidade.

## 77_ace_areas_permissao.sql

Futura migration: `0077_ace_areas_permissao.sql`. Linhas de referência semeadas: ace_areas_permissao (4), ace_areas_permissao_menus (21), ace_operacoes (4), ace_perfil_operacoes (4).

### ace_areas_permissao

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Áreas que agrupam as permissões na ficha de Pessoas (por exemplo, Atendimento aos alunos). Só apresentação: não concedem nem retiram acesso. |
| Classe | N0 |
| Retenção | Permanente; a área excluída fica marcada (excluida_em) e sai da tela. |
| Origem | Administração mestre, a partir de quatro áreas iniciais semeadas nesta migration. |
| Consumidores | Ficha de Pessoas (permissões ao cadastrar) e tela Gerenciar áreas. |
| Atualização | ACE.AREA.SALVAR, ACE.AREA.EXCLUIR e ACE.AREAS.ORDENAR. |
| Exclusão | Não; ACE.AREA.EXCLUIR marca excluida_em e devolve as permissões da área para "Sem área". |
| Migration | 0077_ace_areas_permissao.sql (proposta) |
| Referenciada por | ace_areas_permissao_menus (area_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `nome` | TEXT | não |  |  | N0 | Nome exibido como título do grupo. |
| `ordem` | INTEGER | não |  |  | N0 | Posição da área na ficha. |
| `criada_em` | TEXT | não |  |  | N0 | Instante da criação (UTC). |
| `atualizada_em` | TEXT | não |  |  | N0 | Instante da última alteração (UTC). |
| `excluida_em` | TEXT | sim |  |  | N0 | Instante da exclusão; NULL = área em uso. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80 AND nome = trim(nome)`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 0`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`
- `excluida_em`: `excluida_em IS NULL OR excluida_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_areas_permissao_nome` | sim | lower(nome) | excluida_em IS NULL | Duas áreas em uso não têm o mesmo nome. |

### ace_areas_permissao_menus

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Acesso |
| Módulo | ace |
| Finalidade | Em que área cada menu do portal aparece na ficha. Menu sem linha ou com area_id NULL aparece em "Sem área". |
| Classe | N0 |
| Retenção | Permanente; a linha muda de área, não é apagada. |
| Origem | Administração mestre, a partir da distribuição inicial semeada nesta migration. |
| Consumidores | Ficha de Pessoas e tela Gerenciar áreas. |
| Atualização | ACE.AREA.SALVAR (move menus para a área ou os devolve para "Sem área") e ACE.AREA.EXCLUIR. |
| Exclusão | Não. |
| Migration | 0077_ace_areas_permissao.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `menu_id` | TEXT | não |  | PK; única | N0 | Identificador do menu do portal (catálogo shared/portal-acessos.mjs). |
| `area_id` | TEXT | sim |  | FK → ace_areas_permissao.id | N0 | Área do menu; NULL = "Sem área". |
| `ordem` | INTEGER | não | 0 |  | N0 | Posição do menu dentro da área. |
| `atualizada_em` | TEXT | não |  |  | N0 | Instante da última mudança (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `menu_id`: `length(menu_id) BETWEEN 2 AND 60 AND menu_id NOT GLOB '*[^a-z0-9-]*'`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 0`
- `atualizada_em`: `atualizada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (area_id) | ace_areas_permissao (id) | N:1, 0..1 | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ace_areas_permissao_menus_area` | não | area_id | area_id IS NOT NULL | Chave estrangeira; menus de uma área. |

## 78_ace_menu_subsistemas.sql

Futura migration: `0078_ace_menu_subsistemas.sql`. Linhas de referência semeadas: nenhuma.

## 79_gh_grade_publicada.sql

Futura migration: `0079_gh_grade_publicada.sql`. Linhas de referência semeadas: ace_operacoes (2), ace_perfil_operacoes (4).

### gh_publicacoes

| Atributo | Valor |
|---|---|
| Domínio | Planejamento e Grade Horária |
| Módulo | gh |
| Finalidade | Grade de um semestre como os alunos a veem: retrato das teóricas oferecidas com horário no momento da publicação. A edição da grade não muda o que já foi publicado. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | GH.GRADE.PUBLICAR, só pela Graduação. |
| Consumidores | Consulta pública da grade (GET /api/catalogo/grade), sem login. |
| Atualização | Só a retirada: publicar de novo retira a anterior. O retrato não muda. |
| Exclusão | Não. |
| Migration | 0079_gh_grade_publicada.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `ciclo_id` | TEXT | não |  | FK → gh_ciclos.id | N0 | Ciclo publicado. |
| `turmas_json` | TEXT | não |  |  | N1 | Retrato: [{codigo, nome, tipo, semestre, grupo, creditos, docentes, encontros: [{dia 1–5, inicio, fim em minutos}]}]. Sem vagas, justificativas nem identificadores. |
| `publicada_em` | TEXT | não |  |  | N0 | Instante (UTC). |
| `publicada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem publicou. |
| `retirada_em` | TEXT | sim |  |  | N0 | Retirada ou troca por publicação nova (UTC); NULL = vigente. |
| `retirada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem retirou ou trocou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `turmas_json`: `json_valid(turmas_json) AND json_type(turmas_json) = 'array' AND json_array_length(turmas_json) > 0`
- `publicada_em`: `publicada_em GLOB '????-??-??T??:??:??.???Z'`
- `retirada_em`: `retirada_em IS NULL OR retirada_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (retirada_em IS NOT NULL OR retirada_por_pessoa_id IS NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (retirada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (publicada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (ciclo_id) | gh_ciclos (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `gh_publicacoes_vigente` | sim | ciclo_id | retirada_em IS NULL | Uma publicação vigente por ciclo. |
| `gh_publicacoes_ciclo` | não | ciclo_id | — | Chave estrangeira. |
| `gh_publicacoes_publicada_por` | não | publicada_por_pessoa_id | publicada_por_pessoa_id IS NOT NULL | Chave estrangeira. |
| `gh_publicacoes_retirada_por` | não | retirada_por_pessoa_id | retirada_por_pessoa_id IS NOT NULL | Chave estrangeira. |

## 80_gh_edicao_no_semestre.sql

Futura migration: `0080_gh_edicao_no_semestre.sql`. Linhas de referência semeadas: ace_operacoes (3), ace_perfil_operacoes (6).

## 81_ate.sql

Futura migration: `0081_ate_cargos_e_configuracao.sql`. Linhas de referência semeadas: ace_operacoes (13), ate_modos_destino (3), ate_orgaos (1), ate_parametros_tipos (1), ate_servicos (11), sis_modulos (1).

### ate_servicos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Serviços que recebem pedidos e podem pertencer a um setor: os sete formulários, com a matrícula de intercambistas separada em inclusão e exclusão, os diplomas, a identificação de cadastro e a etapa financeira do BUSP. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, DIS-R01 e seção 12. |
| Consumidores | Telas Cargos e Serviços e destinos; cálculo do destino previsto; observação do alcance. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | ate_alcances_em_curso (servico_codigo), ate_avisos (servico_codigo), ate_ciclos (servico_codigo), ate_consultas (servico_codigo), ate_destinos (servico_codigo), ate_historico (servico_codigo), ate_itens (servico_codigo), ate_movimentos (servico_codigo), ate_prazos (servico_codigo), ate_servico_setores (servico_codigo), cha_assunto_formularios (servico_codigo), cha_assuntos (codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do serviço (TRT, MIX_INC, BUSP.FINANCEIRO). |
| `nome` | TEXT | não |  |  | N0 | Nome exibido. |
| `menu_id` | TEXT | não |  |  | N0 | Menu do portal que abre o serviço (catálogo shared/portal-acessos.mjs). |
| `lado` | TEXT | sim |  |  | N0 | Lado da 2ª via do BUSP a que o serviço pertence; NULL quando não há segregação (BUSP-R10). |
| `segue_calendario` | INTEGER | não | 0 |  | N0 | 1 = o prazo inicial segue o calendário da cerimônia (colação e diplomas). |
| `setor_inicial_sigla` | TEXT | sim |  |  | N0 | Sigla do setor que atende o serviço enquanto ninguém escolher outro; NULL = o mestre precisa escolher. |
| `ordem` | INTEGER | não |  |  | N0 | Posição na tela. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = fora das telas e do cálculo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_.]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `menu_id`: `length(menu_id) BETWEEN 2 AND 60 AND menu_id NOT GLOB '*[^a-z0-9-]*'`
- `lado`: `lado IS NULL OR lado IN ('GRADUACAO', 'CONTABILIDADE')`
- `segue_calendario`: `segue_calendario IN (0, 1)`
- `setor_inicial_sigla`: `setor_inicial_sigla IS NULL OR length(setor_inicial_sigla) BETWEEN 1 AND 40`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 0`
- `ativo`: `ativo IN (0, 1)`

Regras citadas: BUSP-R10, DIS-R01. Decisões pendentes e lacunas citadas: —.

### ate_modos_destino

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Modos de destino de um pedido novo. Fica em tabela para aceitar outro modo no futuro sem mudar o esquema (DIS-R10). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, DIS-R01 e DIS-R10. |
| Consumidores | ATE.DESTINO.GRAVAR e tela Serviços e destinos. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | ate_destinos (modo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do modo. |
| `nome` | TEXT | não |  |  | N0 | Nome exibido. |
| `exige_pessoa` | INTEGER | não |  |  | N0 | 1 = o destino precisa de uma pessoa. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `exige_pessoa`: `exige_pessoa IN (0, 1)`

Regras citadas: DIS-R01, DIS-R10. Decisões pendentes e lacunas citadas: —.

### ate_parametros_tipos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Parâmetros numéricos que a chefia pode mudar no próprio setor, com o padrão e os limites. A 1A traz só o prazo do setor; os demais entram com a etapa que os usa. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 12.2. |
| Consumidores | ATE.PARAMETRO.GRAVAR e tela Serviços e destinos. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | ate_parametros (parametro_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do parâmetro. |
| `nome` | TEXT | não |  |  | N0 | Nome exibido. |
| `unidade_medida` | TEXT | não |  |  | N0 | Como o número é contado. |
| `padrao` | INTEGER | não |  |  | N0 | Valor usado enquanto o setor não escolher outro. |
| `minimo` | INTEGER | não |  |  | N0 | Menor valor aceito. |
| `maximo` | INTEGER | não |  |  | N0 | Maior valor aceito. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `unidade_medida`: `unidade_medida IN ('DIAS_UTEIS', 'DIAS_CORRIDOS')`
- `padrao`: `typeof(padrao) = 'integer'`
- `minimo`: `typeof(minimo) = 'integer' AND minimo >= 1`
- `maximo`: `typeof(maximo) = 'integer'`
- tabela: `CHECK (minimo <= padrao AND padrao <= maximo)`

### ate_orgaos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Órgãos que dão parecer. A lista existe para o cadastro de pareceristas; o fluxo de pareceres é da etapa 2B. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 6.4. |
| Consumidores | ATE.PARECERISTA.GRAVAR e aba Pareceristas da tela Cargos. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | ate_pareceristas (orgao_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do órgão. |
| `nome` | TEXT | não |  |  | N0 | Nome exibido. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não aceita cadastro novo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 2 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 120`
- `ativo`: `ativo IN (0, 1)`

### ate_servico_setores

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Qual setor atende cada serviço. Uma linha por versão; a vigente tem fim_em NULL. Sem linha, vale o setor inicial do serviço. |
| Classe | N1 |
| Retenção | Permanente: a versão anterior é fechada, nunca apagada. |
| Origem | Novo (arquitetura dos chamados, CFG-R04 e seção 12.1). |
| Consumidores | Telas Cargos e Serviços e destinos; cálculo do destino previsto; observação do alcance. |
| Atualização | Só por ATE.SERVICO.SETOR, no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (definido_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem definiu. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `servico_codigo` | TEXT | não |  | FK → ate_servicos.codigo | N0 | Serviço. |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor que atende. |
| `versao` | INTEGER | não |  |  | N0 | Número da versão do serviço (concorrência otimista). |
| `inicio_em` | TEXT | não |  |  | N0 | Desde quando vale (UTC, relógio do banco). |
| `fim_em` | TEXT | sim |  |  | N0 | Quando outra versão tomou o lugar; NULL = vigente. |
| `definido_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem definiu. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `UNIQUE (servico_codigo, versao)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (definido_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_servico_setores_vigente` | sim | servico_codigo | fim_em IS NULL | Um serviço tem um setor de cada vez. |
| `ate_servico_setores_unidade` | não | unidade_id | — | Chave estrangeira; serviços de um setor. |

Regras citadas: CFG-R04. Decisões pendentes e lacunas citadas: —.

### ate_chefias

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Quem chefia cada setor e quem substitui, com vigência. Início inclusivo e fim exclusivo, pelo relógio do banco (CAR-R01 a CAR-R10). |
| Classe | N1 |
| Retenção | Permanente: encerrar fecha a vigência e nada é apagado. |
| Origem | Novo (arquitetura dos chamados, seção 2.5). |
| Consumidores | Guarda das operações ATE; telas Cargos e Serviços e destinos; trava do Financeiro em ACE.PORTAL.CONFIGURAR; observação do alcance. |
| Atualização | ATE.CHEFIA.GRAVAR, ATE.CHEFIA.SUBSTITUIR e ATE.AFASTAMENTO.GRAVAR (substituição criada com o afastamento), no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | ate_afastamentos (substituicao_id), ate_chefias (titular_chefia_id) |
| Chave estrangeira sem índice (exceção declarada) | (concedida_por_pessoa_id), (encerrada_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem concedeu ou encerrou. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor. |
| `papel` | TEXT | não |  |  | N0 | Titular ou substituta. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem ocupa: sempre uma pessoa (CAR-R09). |
| `titular_chefia_id` | TEXT | sim |  | FK → ate_chefias.id | N0 | Na substituição, a chefia substituída. |
| `nome_exibido` | TEXT | sim |  |  | N1 | Nome do cargo na tela; texto livre, sem efeito em permissão (CAR-R08). NULL na substituição. |
| `inicio_em` | TEXT | não |  |  | N1 | Desde quando vale (UTC), inclusivo. |
| `fim_em` | TEXT | sim |  |  | N1 | Até quando vale (UTC), exclusivo; NULL só na titular, sem término marcado. |
| `encerrada_em` | TEXT | sim |  |  | N1 | Quando alguém encerrou antes da hora; NULL = segue o período. |
| `encerrada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem encerrou. |
| `concedida_em` | TEXT | não |  |  | N1 | Quando foi gravada (UTC). |
| `concedida_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem concedeu. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `papel`: `papel IN ('TITULAR', 'SUBSTITUTA')`
- `nome_exibido`: `nome_exibido IS NULL OR (nome_exibido = trim(nome_exibido) AND length(nome_exibido) BETWEEN 2 AND 80)`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrada_em`: `encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'`
- `concedida_em`: `concedida_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (fim_em IS NULL OR fim_em >= inicio_em)`
- tabela: `CHECK ((papel = 'TITULAR' AND titular_chefia_id IS NULL AND nome_exibido IS NOT NULL) OR (papel = 'SUBSTITUTA' AND titular_chefia_id IS NOT NULL AND fim_em IS NOT NULL AND nome_exibido IS NULL))`
- tabela: `CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL))`
- tabela: `CHECK (encerrada_em IS NULL OR fim_em IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (concedida_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (encerrada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (titular_chefia_id) | ate_chefias (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_chefias_setor` | não | unidade_id, papel, inicio_em | — | Chave estrangeira; chefia em exercício e histórico do setor. |
| `ate_chefias_pessoa` | não | pessoa_id, fim_em | — | Chave estrangeira; cargos de uma pessoa. |
| `ate_chefias_titular` | não | titular_chefia_id | titular_chefia_id IS NOT NULL | Chave estrangeira; substituições de uma chefia. |

Regras citadas: CAR-R01, CAR-R08, CAR-R09, CAR-R10. Decisões pendentes e lacunas citadas: —.

### ate_autorizacoes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Autorizações pontuais dadas a uma pessoa, fora do cargo. Hoje só a de conferir a identidade de externos, que nenhuma operação usa antes da etapa 5. |
| Classe | N1 |
| Retenção | Permanente: encerrar fecha a vigência. |
| Origem | Novo (arquitetura dos chamados, seção 2.5). |
| Consumidores | Aba Autorizações da tela Cargos. |
| Atualização | Só por ATE.AUTORIZACAO.GRAVAR, no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (concedida_por_pessoa_id), (encerrada_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem concedeu ou encerrou. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem recebe: sempre uma pessoa (CAR-R09). |
| `tipo` | TEXT | não |  |  | N0 | O que a pessoa pode fazer. Responder ao solicitante é do parecerista e fica em ate_pareceristas. |
| `inicio_em` | TEXT | não |  |  | N1 | Desde quando vale (UTC), inclusivo. |
| `fim_em` | TEXT | sim |  |  | N1 | Até quando vale (UTC), exclusivo; NULL = sem término marcado. |
| `encerrada_em` | TEXT | sim |  |  | N1 | Quando alguém encerrou antes da hora. |
| `encerrada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem encerrou. |
| `concedida_em` | TEXT | não |  |  | N1 | Quando foi gravada (UTC). |
| `concedida_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem concedeu. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `tipo`: `tipo IN ('CONFERIR_IDENTIDADE')`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrada_em`: `encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'`
- `concedida_em`: `concedida_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (fim_em IS NULL OR fim_em >= inicio_em)`
- tabela: `CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL))`
- tabela: `CHECK (encerrada_em IS NULL OR fim_em IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (concedida_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (encerrada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_autorizacoes_pessoa` | não | pessoa_id, tipo, inicio_em | — | Chave estrangeira; autorizações de uma pessoa. |

Regras citadas: CAR-R09. Decisões pendentes e lacunas citadas: —.

### ate_pareceristas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Quem pode dar parecer por um órgão, com mandato. O parecer vai para a equipe, que responde ao solicitante. A 1A só guarda o cadastro; pedir e dar parecer é da etapa 2B (seção 6.4). |
| Classe | N1 |
| Retenção | Permanente: encerrar fecha a vigência. |
| Origem | Novo (arquitetura dos chamados, seção 6.4). |
| Consumidores | Aba Pareceristas da tela Cargos. |
| Atualização | Só por ATE.PARECERISTA.GRAVAR, no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | ate_pareceristas (titular_id) |
| Chave estrangeira sem índice (exceção declarada) | (cadastrada_por_pessoa_id), (encerrada_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem cadastrou ou encerrou. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `orgao_codigo` | TEXT | não |  | FK → ate_orgaos.codigo | N0 | Órgão. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem dá parecer: sempre uma pessoa (CAR-R09). |
| `condicao` | TEXT | não |  |  | N0 | Titular, ou substituta de uma titular. |
| `titular_id` | TEXT | sim |  | FK → ate_pareceristas.id | N0 | Na substituta, a titular substituída. |
| `afastada_inicio_em` | TEXT | sim |  |  | N1 | Início do afastamento da titular (UTC), inclusivo; sem motivo. |
| `afastada_fim_em` | TEXT | sim |  |  | N1 | Fim do afastamento da titular (UTC), exclusivo. |
| `inicio_em` | TEXT | não |  |  | N1 | Início do mandato (UTC), inclusivo. |
| `fim_em` | TEXT | não |  |  | N1 | Fim do mandato (UTC), exclusivo. |
| `encerrada_em` | TEXT | sim |  |  | N1 | Quando alguém encerrou antes da hora. |
| `encerrada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem encerrou. |
| `cadastrada_em` | TEXT | não |  |  | N1 | Quando foi gravada (UTC). |
| `cadastrada_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem cadastrou. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `condicao`: `condicao IN ('TITULAR', 'SUBSTITUTA')`
- `afastada_inicio_em`: `afastada_inicio_em IS NULL OR afastada_inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `afastada_fim_em`: `afastada_fim_em IS NULL OR afastada_fim_em GLOB '????-??-??T??:??:??.???Z'`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrada_em`: `encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'`
- `cadastrada_em`: `cadastrada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (fim_em >= inicio_em)`
- tabela: `CHECK ((condicao = 'SUBSTITUTA') = (titular_id IS NOT NULL))`
- tabela: `CHECK ((afastada_inicio_em IS NULL) = (afastada_fim_em IS NULL))`
- tabela: `CHECK (afastada_inicio_em IS NULL OR (condicao = 'TITULAR' AND afastada_fim_em > afastada_inicio_em))`
- tabela: `CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (cadastrada_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (encerrada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (titular_id) | ate_pareceristas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (orgao_codigo) | ate_orgaos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_pareceristas_orgao` | não | orgao_codigo, inicio_em | — | Chave estrangeira; pareceristas de um órgão. |
| `ate_pareceristas_pessoa` | não | pessoa_id | — | Chave estrangeira; cadastros de uma pessoa. |
| `ate_pareceristas_titular` | não | titular_id | titular_id IS NOT NULL | Chave estrangeira; substitutas de uma titular. |

Regras citadas: CAR-R09. Decisões pendentes e lacunas citadas: —.

### ate_destinos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Para quem vai o pedido novo de cada serviço, no setor que o atende. Uma linha por versão; sem linha, a chefia distribui (CFG-R02). |
| Classe | N1 |
| Retenção | Permanente: a versão anterior é fechada, nunca apagada. |
| Origem | Novo (arquitetura dos chamados, DIS-R01 a DIS-R03). |
| Consumidores | Tela Serviços e destinos; cálculo do destino previsto; observação do alcance. |
| Atualização | Só por ATE.DESTINO.GRAVAR, no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (modo_codigo), (definido_por_pessoa_id): modo é tabela de referência que não se apaga, e nenhuma consulta procura por quem definiu. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor. |
| `servico_codigo` | TEXT | não |  | FK → ate_servicos.codigo | N0 | Serviço. |
| `modo_codigo` | TEXT | não |  | FK → ate_modos_destino.codigo | N0 | Modo do destino. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa do destino direto; NULL nos outros modos. |
| `versao` | INTEGER | não |  |  | N0 | Número da versão no setor e serviço (concorrência otimista). |
| `inicio_em` | TEXT | não |  |  | N0 | Desde quando vale (UTC, relógio do banco). |
| `fim_em` | TEXT | sim |  |  | N0 | Quando outra versão tomou o lugar; NULL = vigente. |
| `definido_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem definiu. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `UNIQUE (unidade_id, servico_codigo, versao)`
- tabela: `CHECK (modo_codigo NOT IN ('CHEFIA_DISTRIBUI', 'EQUIPE_DO_SETOR') OR pessoa_id IS NULL)`
- tabela: `CHECK (modo_codigo <> 'PESSOA' OR pessoa_id IS NOT NULL)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (definido_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (modo_codigo) | ate_modos_destino (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_destinos_vigente` | sim | unidade_id, servico_codigo | fim_em IS NULL | Um destino vigente por setor e serviço. |
| `ate_destinos_servico` | não | servico_codigo, inicio_em | — | Chave estrangeira; destino de um serviço numa data. |
| `ate_destinos_pessoa` | não | pessoa_id | pessoa_id IS NOT NULL | Chave estrangeira; destinos de uma pessoa. |

Regras citadas: CFG-R02, DIS-R01, DIS-R03. Decisões pendentes e lacunas citadas: —.

### ate_prazos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Prazo de cada serviço no setor. Uma linha por versão; sem linha, vale o do setor ou, em colação e diplomas, o calendário da cerimônia. A contagem dos dias é da etapa 4. |
| Classe | N0 |
| Retenção | Permanente: a versão anterior é fechada, nunca apagada. |
| Origem | Novo (arquitetura dos chamados, PRZ-R01). |
| Consumidores | Tela Serviços e destinos. |
| Atualização | Só por ATE.PRAZO.GRAVAR, no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (servico_codigo), (definido_por_pessoa_id): serviço é tabela de referência que não se apaga, e nenhuma consulta procura por quem definiu. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor. |
| `servico_codigo` | TEXT | não |  | FK → ate_servicos.codigo | N0 | Serviço. |
| `modo` | TEXT | não |  |  | N0 | O do setor, próprio ou calendário da cerimônia. |
| `dias_uteis` | INTEGER | sim |  |  | N0 | Dias úteis do prazo próprio. |
| `versao` | INTEGER | não |  |  | N0 | Número da versão no setor e serviço (concorrência otimista). |
| `inicio_em` | TEXT | não |  |  | N0 | Desde quando vale (UTC, relógio do banco). |
| `fim_em` | TEXT | sim |  |  | N0 | Quando outra versão tomou o lugar; NULL = vigente. |
| `definido_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem definiu. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `modo`: `modo IN ('SETOR', 'PROPRIO', 'CALENDARIO')`
- `dias_uteis`: `dias_uteis IS NULL OR (typeof(dias_uteis) = 'integer' AND dias_uteis BETWEEN 1 AND 365)`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `UNIQUE (unidade_id, servico_codigo, versao)`
- tabela: `CHECK ((modo = 'PROPRIO') = (dias_uteis IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (definido_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_prazos_vigente` | sim | unidade_id, servico_codigo | fim_em IS NULL | Um prazo vigente por setor e serviço. |

Regras citadas: PRZ-R01. Decisões pendentes e lacunas citadas: —.

### ate_parametros

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Parâmetros numéricos do setor. Uma linha por versão; sem linha, vale o padrão de ate_parametros_tipos (CFG-R02). |
| Classe | N0 |
| Retenção | Permanente: a versão anterior é fechada, nunca apagada. |
| Origem | Novo (arquitetura dos chamados, seção 12.2). |
| Consumidores | Tela Serviços e destinos. |
| Atualização | Só por ATE.PARAMETRO.GRAVAR, no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (parametro_codigo), (definido_por_pessoa_id): parâmetro é tabela de referência que não se apaga, e nenhuma consulta procura por quem definiu. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor. |
| `parametro_codigo` | TEXT | não |  | FK → ate_parametros_tipos.codigo | N0 | Parâmetro. |
| `valor` | INTEGER | não |  |  | N0 | Valor escolhido. |
| `versao` | INTEGER | não |  |  | N0 | Número da versão no setor e parâmetro (concorrência otimista). |
| `inicio_em` | TEXT | não |  |  | N0 | Desde quando vale (UTC, relógio do banco). |
| `fim_em` | TEXT | sim |  |  | N0 | Quando outra versão tomou o lugar; NULL = vigente. |
| `definido_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem definiu. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `valor`: `typeof(valor) = 'integer' AND valor >= 1`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `UNIQUE (unidade_id, parametro_codigo, versao)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (definido_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (parametro_codigo) | ate_parametros_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_parametros_vigente` | sim | unidade_id, parametro_codigo | fim_em IS NULL | Um valor vigente por setor e parâmetro. |

Regras citadas: CFG-R02. Decisões pendentes e lacunas citadas: —.

### ate_afastamentos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Períodos em que uma pessoa do setor está fora e quem cobre os pedidos novos dela. Sem motivo, porque é dado pessoal (DIS-R04). |
| Classe | N1 |
| Retenção | Permanente: encerrar fecha a vigência. |
| Origem | Novo (arquitetura dos chamados, DIS-R04 e CAR-R07). |
| Consumidores | Tela Serviços e destinos; cálculo do destino previsto. |
| Atualização | Só por ATE.AFASTAMENTO.GRAVAR, no batch da auditoria. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (registrado_por_pessoa_id), (encerrado_por_pessoa_id): poucas linhas, e nenhuma consulta procura por quem registrou ou encerrou. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador (UUID). |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor em que foi registrado. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem está fora. |
| `cobertura_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem cobre a fila; NULL = os pedidos novos ficam sem responsável. |
| `substituicao_id` | TEXT | sim |  | FK → ate_chefias.id | N0 | Quando quem se afasta é a chefia titular, a substituição que cobre o período (CAR-R07). |
| `inicio_em` | TEXT | não |  |  | N1 | Início (UTC), inclusivo. |
| `fim_em` | TEXT | não |  |  | N1 | Fim (UTC), exclusivo. |
| `encerrado_em` | TEXT | sim |  |  | N1 | Quando alguém encerrou antes da hora. |
| `encerrado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem encerrou. |
| `registrado_em` | TEXT | não |  |  | N1 | Quando foi gravado (UTC). |
| `registrado_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem registrou. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrado_em`: `encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK (fim_em >= inicio_em)`
- tabela: `CHECK (cobertura_pessoa_id IS NULL OR cobertura_pessoa_id <> pessoa_id)`
- tabela: `CHECK ((encerrado_em IS NULL) = (encerrado_por_pessoa_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (registrado_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (encerrado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (substituicao_id) | ate_chefias (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (cobertura_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_afastamentos_setor` | não | unidade_id, fim_em | — | Chave estrangeira; afastamentos atuais do setor. |
| `ate_afastamentos_pessoa` | não | pessoa_id, fim_em | — | Chave estrangeira; ausência de uma pessoa numa data. |
| `ate_afastamentos_cobertura` | não | cobertura_pessoa_id | cobertura_pessoa_id IS NOT NULL | Chave estrangeira; coberturas de uma pessoa. |
| `ate_afastamentos_substituicao` | não | substituicao_id | substituicao_id IS NOT NULL | Chave estrangeira; afastamentos que dependem de uma substituição. |

Regras citadas: CAR-R07, DIS-R04. Decisões pendentes e lacunas citadas: —.

### ate_historico

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Histórico legível de cargos e configuração: quem fez, em que papel, o que era, o que ficou e desde quando vale (CFG-R03, CAR-R06, CAR-R10). A auditoria continua em aud_eventos e aud_alteracoes. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 12.5). |
| Consumidores | Histórico das telas Cargos e Serviços e destinos. |
| Atualização | Só inserção, no batch da operação ATE. |
| Exclusão | Nunca. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (autor_pessoa_id), (servico_codigo), (pessoa_id): a tela lê o histórico pelo setor ou pelo registro; pessoas e serviços não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou; liga com aud_eventos. |
| `registrado_em` | TEXT | não |  |  | N1 | Instante da gravação (UTC, relógio do banco). |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem fez. |
| `papel` | TEXT | não |  |  | N1 | Em que papel fez; SUBSTITUTA = em substituição à chefia. |
| `registro` | TEXT | não |  |  | N0 | O que mudou. |
| `registro_id` | TEXT | não |  |  | N0 | Identificador da linha gravada. |
| `acao` | TEXT | não |  |  | N0 | O que foi feito. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Setor, quando há. |
| `servico_codigo` | TEXT | sim |  | FK → ate_servicos.codigo | N0 | Serviço, quando há. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa de quem trata a mudança, quando há. |
| `anterior_json` | TEXT | sim |  |  | N1 | Valores antes; só códigos, identificadores, datas e o nome do cargo. |
| `novo_json` | TEXT | não |  |  | N1 | Valores depois; só códigos, identificadores, datas e o nome do cargo. |
| `vale_desde` | TEXT | não |  |  | N1 | Desde quando a mudança vale (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- `papel`: `papel IN ('MESTRE', 'TITULAR', 'SUBSTITUTA')`
- `registro`: `registro IN ('CHEFIA', 'SUBSTITUICAO', 'SERVICO_SETOR', 'AUTORIZACAO', 'PARECERISTA', 'DESTINO', 'PRAZO', 'PARAMETRO', 'AFASTAMENTO')`
- `registro_id`: `length(registro_id) = 36 AND registro_id NOT GLOB '*[^0-9a-f-]*' AND substr(registro_id, 9, 1) \|\| substr(registro_id, 14, 1) \|\| substr(registro_id, 19, 1) \|\| substr(registro_id, 24, 1) = '----' AND length(replace(registro_id, '-', '')) = 32`
- `acao`: `acao IN ('INCLUIU', 'ALTEROU', 'ENCERROU', 'INCORPOROU')`
- `anterior_json`: `anterior_json IS NULL OR (json_valid(anterior_json) AND length(anterior_json) <= 2000)`
- `novo_json`: `json_valid(novo_json) AND length(novo_json) <= 2000`
- `vale_desde`: `vale_desde GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_historico_setor` | não | unidade_id, id | — | Chave estrangeira; histórico de um setor, do mais recente para o mais antigo. |
| `ate_historico_registro` | não | registro, registro_id | — | Histórico de um cargo ou configuração. |

Regras citadas: CAR-R06, CAR-R10, CFG-R03. Decisões pendentes e lacunas citadas: —.

### ate_observacoes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Contagem diária do que o alcance futuro (ESC-R01 a ESC-R10) decidiria em cada operação que hoje já responde. Não guarda pedido, pessoa, nome, e-mail nem texto; a última execução leva ao evento da auditoria. |
| Classe | N0 |
| Retenção | Durante a etapa 1A; o expurgo é decidido com a virada da 1B. |
| Origem | Novo (mandato CHAMADOS-IMP-1A01, seção 3.4). |
| Consumidores | ATE.OBSERVACAO.CONSULTAR e aba Observação da tela Cargos. |
| Atualização | Inserção e soma depois da resposta da operação observada, fora do batch dela; uma falha aqui não muda a resposta. |
| Exclusão | Não. |
| Migration | 0081_ate_cargos_e_configuracao.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `dia` | TEXT | não |  | PK | N0 | Dia em Brasília. |
| `operacao_codigo` | TEXT | não |  | PK; FK → ace_operacoes.codigo | N0 | Operação observada. |
| `servico_codigo` | TEXT | não |  | PK | N0 | Serviço do pedido; "-" quando não há um só. |
| `decisao` | TEXT | não |  | PK | N0 | O que o alcance futuro faria. |
| `motivo` | TEXT | não |  | PK | N0 | Código do motivo. |
| `papel` | TEXT | não |  | PK | N0 | Em que condição a conta agiu, sem dizer quem. |
| `resposta_atual` | TEXT | não |  | PK | N0 | O que o portal respondeu de verdade. |
| `quantidade` | INTEGER | não | 1 |  | N0 | Vezes no dia. |
| `primeira_em` | TEXT | não |  |  | N0 | Primeira vez no dia (UTC). |
| `ultima_em` | TEXT | não |  |  | N0 | Última vez no dia (UTC). |
| `ultima_execucao_id` | TEXT | não |  |  | N0 | Última execução contada; leva ao evento restrito da auditoria. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `dia`: `dia GLOB '????-??-??'`
- `servico_codigo`: `length(servico_codigo) BETWEEN 1 AND 40 AND servico_codigo NOT GLOB '*[^A-Z_.-]*'`
- `decisao`: `decisao IN ('PERMITIRIA', 'FILTRARIA', 'RECUSARIA', 'SEM_DADOS', 'JA_NEGADO')`
- `motivo`: `length(motivo) BETWEEN 3 AND 60 AND motivo NOT GLOB '*[^A-Z0-9_]*'`
- `papel`: `papel IN ('MESTRE', 'TITULAR', 'SUBSTITUTA', 'SERVIDOR', 'CONTA_DE_SETOR')`
- `resposta_atual`: `length(resposta_atual) BETWEEN 3 AND 20 AND resposta_atual NOT GLOB '*[^A-Z_]*'`
- `quantidade`: `typeof(quantidade) = 'integer' AND quantidade >= 1`
- `primeira_em`: `primeira_em GLOB '????-??-??T??:??:??.???Z'`
- `ultima_em`: `ultima_em GLOB '????-??-??T??:??:??.???Z'`
- `ultima_execucao_id`: `length(ultima_execucao_id) = 36 AND ultima_execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(ultima_execucao_id, 9, 1) \|\| substr(ultima_execucao_id, 14, 1) \|\| substr(ultima_execucao_id, 19, 1) \|\| substr(ultima_execucao_id, 24, 1) = '----' AND length(replace(ultima_execucao_id, '-', '')) = 32`
- tabela: `PRIMARY KEY (dia, operacao_codigo, servico_codigo, decisao, motivo, papel, resposta_atual)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (operacao_codigo) | ace_operacoes (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_observacoes_operacao` | não | operacao_codigo, dia | — | Chave estrangeira; dias de uma operação. |
| `ate_observacoes_decisao` | não | decisao, dia | — | Recusas previstas por período. |

Regras citadas: ESC-R01, ESC-R10. Decisões pendentes e lacunas citadas: —.

### Visão ate_vw_servico_setor

Setor vigente de cada serviço: a versão aberta ou, sem escolha, o setor inicial do serviço, se ele existir e estiver ativo. setor NULL = o mestre ainda precisa escolher.

### Gatilho ate_chefias_sem_sobreposicao_inclusao

BEFORE INSERT em `ate_chefias`. Duas titulares, ou duas substitutas, não ocupam o mesmo setor no mesmo período (CAR-R01, G-04). Período vazio (encerrado antes de começar) não conta.

### Gatilho ate_chefias_sem_sobreposicao_alteracao

BEFORE UPDATE em `ate_chefias`. Duas titulares, ou duas substitutas, não ocupam o mesmo setor no mesmo período (CAR-R01, G-04). Período vazio (encerrado antes de começar) não conta.

### Gatilho ate_chefias_sem_exclusao

BEFORE DELETE em `ate_chefias`. Duas titulares, ou duas substitutas, não ocupam o mesmo setor no mesmo período (CAR-R01, G-04). Período vazio (encerrado antes de começar) não conta.

### Gatilho ate_historico_sem_alteracao

BEFORE UPDATE em `ate_historico`.

### Gatilho ate_historico_sem_exclusao

BEFORE DELETE em `ate_historico`.

## 82_ate_responsabilidade.sql

Futura migration: `0082_ate_responsabilidade.sql`. Linhas de referência semeadas: ace_operacoes (20), ate_movimentos_tipos (16).

### ate_itens

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Com quem está cada pedido ou processo em cada serviço. Sem linha, o pedido está sem responsável, na versão 0 (ATE-R02). A chave inclui o serviço porque um pedido de 2ª via do BUSP passa por dois serviços, de lados separados, e a identificação de cadastro é outra fila do mesmo pedido. Nunca guarda a situação do pedido (ATE-R12). |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Minha fila, painel da chefia, alcance dos pedidos (ESC-R01). |
| Atualização | Operações ATE de movimentação, sempre com a linha de ate_movimentos no mesmo batch; versão conferida (ATE-R04). |
| Exclusão | Nunca; sem responsável é responsavel_pessoa_id NULL. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `origem` | TEXT | não |  | PK | N0 | Onde o pedido mora: SOL = formulários, DIP = processos de diploma, CHA = chamados (reservado para a etapa 2). |
| `origem_id` | TEXT | não |  | PK | N1 | Pedido ou processo; o serviço confere a existência na mesma gravação. |
| `servico_codigo` | TEXT | não |  | PK; FK → ate_servicos.codigo | N0 | Serviço em que este responsável responde pelo pedido. |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor em que o pedido está neste serviço. |
| `responsavel_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Responsável; NULL = "Sem responsável". |
| `desde_em` | TEXT | não |  |  | N1 | Desde quando está assim (UTC, relógio do banco). |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista; soma 1 a cada movimentação. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `desde_em`: `desde_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `PRIMARY KEY (origem, origem_id, servico_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (responsavel_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_itens_responsavel` | não | responsavel_pessoa_id, servico_codigo | responsavel_pessoa_id IS NOT NULL | Chave estrangeira; fila de uma pessoa. |
| `ate_itens_servico` | não | servico_codigo, responsavel_pessoa_id | — | Chave estrangeira; pedidos de um serviço por responsável. |
| `ate_itens_unidade` | não | unidade_id, servico_codigo | — | Chave estrangeira; pedidos de um setor. |

Regras citadas: ATE-R02, ATE-R04, ATE-R12, ESC-R01. Decisões pendentes e lacunas citadas: —.

### ate_movimentos_tipos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Tipos de movimentação, com o texto que aparece no histórico do pedido. Fica em tabela para crescer sem refazer o banco. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 13.2. |
| Consumidores | Histórico do pedido. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | ate_movimentos (tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código do tipo. |
| `nome` | TEXT | não |  |  | N0 | Texto exibido. |
| `muda_responsavel` | INTEGER | não |  |  | N0 | 0 = só libera ou encerra consulta; o responsável continua o mesmo. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `muda_responsavel`: `muda_responsavel IN (0, 1)`

### ate_lotes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Uma gravação que moveu vários pedidos de uma vez, com o filtro usado e a finalidade. Cada pedido tem a própria linha em ate_movimentos (DIS-R06, HIS-R08). |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Histórico do pedido e do setor. |
| Atualização | Só inserção, no batch da operação em lote. |
| Exclusão | Nunca. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | ate_consultas (lote_id), ate_movimentos (lote_id) |
| Chave estrangeira sem índice (exceção declarada) | (autor_pessoa_id): a tela lê o lote pelo setor; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador, gerado pela tela. |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor dos pedidos; um lote não sai do setor. |
| `finalidade` | TEXT | não |  |  | N0 | Para que serviu. |
| `quantidade` | INTEGER | não |  |  | N0 | Pedidos movidos. |
| `filtro_json` | TEXT | sim |  |  | N1 | Filtro da seleção: serviço, período, situação, etapa. Busca por nome ou número USP entra só como a marca de que foi usada, sem o texto. |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem fez. |
| `registrado_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou; liga com aud_eventos. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `finalidade`: `finalidade IN ('MOVER', 'ANTERIORES_CUIDAR', 'ANTERIORES_CONSULTAR', 'ANTERIORES_RETIRAR', 'DIPLOMAS')`
- `quantidade`: `typeof(quantidade) = 'integer' AND quantidade BETWEEN 1 AND 100`
- `filtro_json`: `filtro_json IS NULL OR (json_valid(filtro_json) AND length(filtro_json) <= 2000)`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_lotes_unidade` | não | unidade_id, registrado_em | — | Chave estrangeira; lotes de um setor, do mais recente para o mais antigo. |

Regras citadas: DIS-R06, HIS-R08. Decisões pendentes e lacunas citadas: —.

### ate_consultas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Liberação só de leitura de um pedido ou processo para uma pessoa, com fim obrigatório. Não torna ninguém responsável (HIS-R05, HIS-R11). |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Alcance dos pedidos (ESC-R01), só em leitura; Pedidos anteriores. |
| Atualização | Inserção na liberação; o encerramento antecipa o fim e registra quem encerrou. |
| Exclusão | Nunca. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | ate_movimentos (consulta_id) |
| Chave estrangeira sem índice (exceção declarada) | (liberada_por_pessoa_id), (encerrada_por_pessoa_id): quem liberou ou encerrou é lido a partir da linha; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador. |
| `origem` | TEXT | não |  |  | N0 | Onde o pedido mora, como em ate_itens. |
| `origem_id` | TEXT | não |  |  | N1 | Pedido ou processo. |
| `servico_codigo` | TEXT | não |  | FK → ate_servicos.codigo | N0 | Serviço liberado. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem pode consultar. |
| `inicio_em` | TEXT | não |  |  | N1 | Início, inclusivo (UTC). |
| `fim_em` | TEXT | não |  |  | N1 | Fim, exclusivo (UTC). Encerrada antes de valer, fim = início. |
| `liberada_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem liberou. |
| `lote_id` | TEXT | sim |  | FK → ate_lotes.id | N0 | Lote da liberação, quando houve. |
| `encerrada_em` | TEXT | sim |  |  | N1 | Quando a chefia encerrou antes da data; NULL = terminou ou vai terminar sozinha. |
| `encerrada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem encerrou. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em GLOB '????-??-??T??:??:??.???Z' AND fim_em >= inicio_em`
- `encerrada_em`: `encerrada_em IS NULL OR encerrada_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK ((encerrada_em IS NULL) = (encerrada_por_pessoa_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (encerrada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (lote_id) | ate_lotes (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (liberada_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_consultas_pessoa` | não | pessoa_id, servico_codigo, fim_em | — | Chave estrangeira; o que uma pessoa pode consultar agora. |
| `ate_consultas_item` | não | origem, origem_id, servico_codigo | — | Liberações de um pedido. |
| `ate_consultas_servico` | não | servico_codigo | — | Chave estrangeira. |
| `ate_consultas_lote` | não | lote_id | lote_id IS NOT NULL | Chave estrangeira. |

Regras citadas: ESC-R01, HIS-R05, HIS-R11. Decisões pendentes e lacunas citadas: —.

### ate_movimentos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Histórico de mãos e de setores de cada pedido: quem era, quem ficou, de que setor saiu e em que setor ficou, quem fez, em que cargo e com qual autoridade. A última linha até uma conclusão diz com quem e em que setor o pedido estava, sem olhar a lotação atual de ninguém (ATE-R06, D-62). |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 13.2; CHAMADOS-ARQ-02, seção 3.1). |
| Consumidores | Histórico do pedido, visão ate_vw_conclusoes e, na etapa 2, avaliação e relatórios. |
| Atualização | Só inserção, no batch da movimentação. |
| Exclusão | Nunca. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | ate_movimentos (desfaz_id) |
| Chave estrangeira sem índice (exceção declarada) | (tipo_codigo), (servico_codigo), (de_pessoa_id), (para_pessoa_id), (unidade_origem_id), (unidade_destino_id), (autor_pessoa_id), (consulta_id), (desfaz_id), (evento_seq): o histórico é lido pelo pedido ou pela sequência; nenhuma dessas linhas se apaga. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `origem` | TEXT | não |  |  | N0 | Onde o pedido mora, como em ate_itens. |
| `origem_id` | TEXT | não |  |  | N1 | Pedido ou processo. |
| `servico_codigo` | TEXT | não |  | FK → ate_servicos.codigo | N0 | Serviço. |
| `versao` | INTEGER | não |  |  | N1 | Versão do item depois desta linha. |
| `tipo_codigo` | TEXT | não |  | FK → ate_movimentos_tipos.codigo | N0 | O que aconteceu. |
| `de_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Responsável antes; NULL = sem responsável ou primeira entrada. |
| `para_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Responsável depois; NULL = sem responsável. |
| `unidade_origem_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Setor de onde saiu; NULL só na primeira entrada do pedido no serviço. |
| `unidade_destino_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor em que ficou, no momento da movimentação. É referência, e não a lotação de quem atende. |
| `autor_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem fez; NULL quando foi o próprio sistema. |
| `cargo` | TEXT | sim |  |  | N1 | Cargo em exercício do autor no setor do serviço, naquele momento; SUBSTITUTA = em substituição à chefia (CAR-R06). |
| `autoridade` | TEXT | não |  |  | N1 | O que permitiu o ato; o mesmo valor do evento da execução. |
| `recado` | TEXT | sim |  |  | N2 | Recado a quem recebe, opcional. Interno: não aparece para quem pediu. |
| `lote_id` | TEXT | sim |  | FK → ate_lotes.id | N0 | Lote, quando houve. |
| `consulta_id` | TEXT | sim |  | FK → ate_consultas.id | N0 | Liberação de consulta, nos tipos de consulta. |
| `desfaz_id` | INTEGER | sim |  | FK → ate_movimentos.id | N0 | Movimentação desfeita, no tipo DESFAZIMENTO. |
| `ocorrido_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou; liga com aud_eventos. |
| `evento_seq` | INTEGER | não |  | FK → aud_eventos.seq | N0 | Número do evento em aud_eventos (seq). É a mesma numeração dos eventos do pedido e decide a ordem entre mover e concluir, mesmo com horários iguais. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `cargo`: `cargo IS NULL OR cargo IN ('TITULAR', 'SUBSTITUTA')`
- `autoridade`: `autoridade IN ('RESPONSAVEL', 'CHEFIA', 'EQUIPE', 'MESTRE', 'SISTEMA')`
- `recado`: `recado IS NULL OR length(trim(recado)) BETWEEN 1 AND 1000`
- `ocorrido_em`: `ocorrido_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `UNIQUE (origem, origem_id, servico_codigo, versao)`
- tabela: `CHECK (autoridade = 'SISTEMA' OR autor_pessoa_id IS NOT NULL)`
- tabela: `CHECK (autoridade <> 'CHEFIA' OR cargo IS NOT NULL)`
- tabela: `CHECK (unidade_origem_id IS NOT NULL OR (versao = 1 AND de_pessoa_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (evento_seq) | aud_eventos (seq) | N:1, obrigatória | NO ACTION / NO ACTION |
| (desfaz_id) | ate_movimentos (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (consulta_id) | ate_consultas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (lote_id) | ate_lotes (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (autor_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_destino_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_origem_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (para_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (de_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (tipo_codigo) | ate_movimentos_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_movimentos_item` | não | origem, origem_id, servico_codigo, evento_seq | — | Histórico de um pedido na ordem da auditoria. |
| `ate_movimentos_lote` | não | lote_id | lote_id IS NOT NULL | Chave estrangeira; pedidos de um lote. |
| `ate_movimentos_execucao` | não | execucao_id | — | Movimentações de uma execução. |

Regras citadas: ATE-R06, CAR-R06. Decisões pendentes e lacunas citadas: —.

### ate_avisos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Liga um aviso por e-mail à equipe ao pedido e à pessoa que o motivaram. É por aqui que o aviso que ainda não saiu é cancelado quando o pedido muda de mãos (AVI-R11). Os avisos a quem pediu continuam em sol_notificacoes e dip_comunicacoes. |
| Classe | N1 |
| Retenção | A mesma da mensagem. |
| Origem | Novo (arquitetura dos chamados, regra AVI-R11). |
| Consumidores | Movimentações e reserva de tarefas do adaptador. |
| Atualização | Só inclusão, na gravação que cria a mensagem. Na etapa 1B nenhuma operação cria esses avisos. |
| Exclusão | Nunca. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `mensagem_id` | TEXT | não |  | PK; FK → int_mensagens.id; única | N1 | Mensagem (pertence a um único pedido e a uma única pessoa). |
| `origem` | TEXT | não |  |  | N0 | Onde o pedido mora, como em ate_itens. |
| `origem_id` | TEXT | não |  |  | N1 | Pedido ou processo. |
| `servico_codigo` | TEXT | não |  | FK → ate_servicos.codigo | N0 | Serviço em que a pessoa responde pelo pedido. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | A quem o aviso é dirigido. |
| `criado_em` | TEXT | não |  |  | N1 | Instante (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `criado_em`: `criado_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (mensagem_id) | int_mensagens (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_avisos_item` | não | origem, origem_id, servico_codigo, pessoa_id | — | Avisos de um pedido, conferidos a cada movimentação. |
| `ate_avisos_pessoa` | não | pessoa_id | — | Chave estrangeira. |
| `ate_avisos_servico` | não | servico_codigo | — | Chave estrangeira. |

Regras citadas: AVI-R11. Decisões pendentes e lacunas citadas: —.

### ate_viradas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Quando as filas entraram em vigor e quando voltaram atrás. Vale a última linha. A contagem de abertos por serviço no instante da virada permite provar que nenhum pedido se perdeu. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 18.4). |
| Consumidores | Operações ATE da etapa 1B; "Abertos antes da virada" (HIS-R01). |
| Atualização | Só inserção, pela operação ATE.VIRADA.GRAVAR, só pelo mestre. |
| Exclusão | Nunca. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (autor_pessoa_id): a tabela tem poucas linhas; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `versao` | INTEGER | não |  | PK | N0 | Sequencial; também é a versão que a tela confere. |
| `ligada` | INTEGER | não |  |  | N0 | 1 = filas em vigor; 0 = comportamento anterior, com as atribuições guardadas. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `contagem_json` | TEXT | não |  |  | N0 | Abertos por serviço no instante, só números. |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem fez. |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou; liga com aud_eventos. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `versao`: `versao >= 1`
- `ligada`: `ligada IN (0, 1)`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`
- `contagem_json`: `json_valid(contagem_json) AND length(contagem_json) <= 4000`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: HIS-R01. Decisões pendentes e lacunas citadas: —.

### ate_alcances_em_curso

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | A decisão de alcance da execução em curso, tomada uma vez por serviço no instante do banco. A guarda, a classificação, o evento, as escritas e as leituras do mesmo batch leem daqui, para que a autoridade que permitiu o ato seja uma só (ESC-R01, ressalva 03). |
| Classe | N1 |
| Retenção | Nenhuma: a linha só existe dentro do batch. |
| Origem | Novo (mandato da etapa 1B). |
| Consumidores | Unidade de trabalho do Worker (worker/banco/unidade.mjs). |
| Atualização | Só inserção, logo depois da marca. |
| Exclusão | Pela penúltima instrução do mesmo batch; se uma instrução falha, o rollback a desfaz. |
| Migration | 0082_ate_responsabilidade.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (servico_codigo), (unidade_id), (pessoa_id): a linha não sobrevive ao batch. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `execucao_id` | TEXT | não |  | PK | N0 | Execução em curso. |
| `servico_codigo` | TEXT | não |  | PK; FK → ate_servicos.codigo | N0 | Serviço decidido. |
| `unidade_id` | TEXT | sim |  | FK → ins_unidades.id | N0 | Setor vigente do serviço. |
| `pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Pessoa da conta; NULL em conta de setor. |
| `cargo` | TEXT | sim |  |  | N1 | Cargo em exercício nesse setor. |
| `autoridade` | TEXT | sim |  |  | N1 | O que permite; NULL = não alcança. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- `cargo`: `cargo IS NULL OR cargo IN ('TITULAR', 'SUBSTITUTA')`
- `autoridade`: `autoridade IS NULL OR autoridade IN ('RESPONSAVEL', 'CHEFIA', 'EQUIPE', 'CONSULTA', 'MESTRE')`
- tabela: `PRIMARY KEY (execucao_id, servico_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: ESC-R01. Decisões pendentes e lacunas citadas: —.

### Visão ate_vw_fila

Pedidos de cada serviço, com a situação lida do próprio pedido (ATE-R01, ATE-R12): FAZER = pede ação da equipe, ESPERA = aberto sem pedir ação, CONCLUIDO. A 2ª via do BUSP aparece em dois serviços, cada um com a própria situação, e a identificação (pendente ou já decidida pela equipe) é outra fila do mesmo pedido. A coluna classe só serve para achar os abertos pelo índice: todo pedido aberto ou em espera é ABERTA, e quem decide é situacao. Os CAST deixam cada coluna com o mesmo tipo nas partes da união; sem isso o banco lê a visão inteira para achar os pedidos de uma pessoa. São cinco partes, o máximo que o D1 aceita numa união.

### Visão ate_vw_conclusoes

Cada conclusão de cada serviço, com o setor e o responsável daquele momento (SA-01, ressalva 06). A ordem é a de aud_eventos.seq: vale a última movimentação até a conclusão. Sem movimentação, o setor é o que o serviço tinha naquela data, e não há responsável individual. Quem reabre e conclui de novo gera outra linha; a primeira não muda.

### Gatilho ate_itens_sem_exclusao

BEFORE DELETE em `ate_itens`.

### Gatilho ate_lotes_sem_alteracao

BEFORE UPDATE em `ate_lotes`.

### Gatilho ate_lotes_sem_exclusao

BEFORE DELETE em `ate_lotes`.

### Gatilho ate_consultas_sem_exclusao

BEFORE DELETE em `ate_consultas`.

### Gatilho ate_movimentos_sem_alteracao

BEFORE UPDATE em `ate_movimentos`.

### Gatilho ate_movimentos_sem_exclusao

BEFORE DELETE em `ate_movimentos`.

### Gatilho ate_avisos_sem_alteracao

BEFORE UPDATE em `ate_avisos`.

### Gatilho ate_avisos_sem_exclusao

BEFORE DELETE em `ate_avisos`.

### Gatilho ate_viradas_sem_alteracao

BEFORE UPDATE em `ate_viradas`.

### Gatilho ate_viradas_sem_exclusao

BEFORE DELETE em `ate_viradas`.

## 83_cha.sql

Futura migration: `0083_cha_chamados.sql`. Linhas de referência semeadas: ace_areas_permissao_menus (1), ace_operacoes (35), ate_avaliacao_entradas (1), ate_avaliacao_perguntas (1), ate_avisos_modos (3), ate_desfechos (6), ate_movimentos_tipos (2), ate_parametros_tipos (3), ate_servicos (7), cha_assunto_formularios (2), cha_assuntos (7), cha_autores_tipos (4), cha_canais (5), cha_eventos_tipos (20), cha_naturezas (5), cha_origens (3), doc_finalidades_pasta (1), sis_modulos (1).

### ins_dias_sem_expediente

| Atributo | Valor |
|---|---|
| Domínio | Núcleo — Institucional |
| Módulo | ins |
| Finalidade | Dias sem expediente, um calendário só para todos os setores. Sábado e domingo não entram aqui. Usado na conta de dias úteis (PRZ-R03). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Cálculo de prazo do módulo ate; tela Cargos. |
| Atualização | INS.DIAS.GRAVAR, só pelo mestre; retirar preenche retirado_em e não apaga. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador. |
| `dia` | TEXT | não |  |  | N0 | Data no calendário de Brasília. |
| `descricao` | TEXT | não |  |  | N0 | Feriado, recesso ou outro motivo institucional. |
| `cadastrado_em` | TEXT | não |  |  | N0 | Instante (UTC, relógio do banco). |
| `cadastro_execucao_id` | TEXT | não |  |  | N0 | Execução que cadastrou; aud_eventos diz quem foi. |
| `retirado_em` | TEXT | sim |  |  | N0 | Quando saiu do calendário; NULL = vale. |
| `retirada_execucao_id` | TEXT | sim |  |  | N0 | Execução que retirou; aud_eventos diz quem foi. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `dia`: `dia GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `descricao`: `length(trim(descricao)) BETWEEN 2 AND 120`
- `cadastrado_em`: `cadastrado_em GLOB '????-??-??T??:??:??.???Z'`
- `cadastro_execucao_id`: `length(cadastro_execucao_id) = 36 AND cadastro_execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(cadastro_execucao_id, 9, 1) \|\| substr(cadastro_execucao_id, 14, 1) \|\| substr(cadastro_execucao_id, 19, 1) \|\| substr(cadastro_execucao_id, 24, 1) = '----' AND length(replace(cadastro_execucao_id, '-', '')) = 32`
- `retirado_em`: `retirado_em IS NULL OR retirado_em GLOB '????-??-??T??:??:??.???Z'`
- `retirada_execucao_id`: `retirada_execucao_id IS NULL OR (length(retirada_execucao_id) = 36 AND retirada_execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(retirada_execucao_id, 9, 1) \|\| substr(retirada_execucao_id, 14, 1) \|\| substr(retirada_execucao_id, 19, 1) \|\| substr(retirada_execucao_id, 24, 1) = '----' AND length(replace(retirada_execucao_id, '-', '')) = 32)`
- tabela: `CHECK ((retirado_em IS NULL) = (retirada_execucao_id IS NULL))`

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ins_dias_sem_expediente_dia` | sim | dia | retirado_em IS NULL | Uma linha em vigor por dia; busca do cálculo de prazo. |

Regras citadas: PRZ-R03. Decisões pendentes e lacunas citadas: —.

### ate_desfechos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Como um atendimento terminou. Fica em cada ciclo, e não no pedido, para que reabrir não troque o que já aconteceu (D-62, CHAMADOS-ARQ-02, seção 3.2). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 4.3. |
| Consumidores | Ciclos, conversa e avaliação. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | ate_ciclos (desfecho_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto para a equipe. |
| `nome_publico` | TEXT | não |  |  | N0 | Texto que quem pediu lê. |
| `avaliavel` | INTEGER | não |  |  | N0 | 1 = quem pediu pode avaliar (SAT-R02). |
| `equipe_escolhe` | INTEGER | não |  |  | N0 | 1 = a equipe escolhe ao concluir; 0 = só o sistema grava. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `nome_publico`: `length(trim(nome_publico)) BETWEEN 2 AND 80`
- `avaliavel`: `avaliavel IN (0, 1)`
- `equipe_escolhe`: `equipe_escolhe IN (0, 1)`

Regras citadas: SAT-R02. Decisões pendentes e lacunas citadas: —.

### ate_ciclos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Cada abertura e cada reabertura de um atendimento, com início, primeira resposta, prazo e conclusão próprios. Reabrir cria o ciclo seguinte; o anterior não muda mais. Vale para qualquer origem; na etapa 2 só os chamados têm ciclo. |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Novo (arquitetura dos chamados, seções 5.1 e 13.2). |
| Consumidores | Prazo, cobrança, fila, avaliação e relatórios. |
| Atualização | Enquanto aberto, só a primeira resposta, o prazo (pausa ou dia sem expediente, com o valor antigo em ate_prazos_historico) e a conclusão. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | ate_cobrancas (origem, origem_id, ciclo), ate_pausas (origem, origem_id, ciclo), ate_prazos_historico (origem, origem_id, ciclo), ate_previsoes (origem, origem_id, ciclo) |
| Chave estrangeira sem índice (exceção declarada) | (servico_codigo), (desfecho_codigo): o ciclo é lido pelo pedido; nenhuma dessas linhas se apaga. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `origem` | TEXT | não |  | PK | N0 | Onde o pedido mora, como em ate_itens. |
| `origem_id` | TEXT | não |  | PK | N1 | Pedido ou processo. |
| `numero` | INTEGER | não |  | PK | N1 | 1 na abertura; soma 1 a cada reabertura. |
| `servico_codigo` | TEXT | não |  | FK → ate_servicos.codigo | N0 | Serviço que deu o prazo, no início do ciclo. |
| `inicio_em` | TEXT | não |  |  | N1 | Abertura ou reabertura (UTC, relógio do banco). |
| `prazo_dias` | INTEGER | sim |  |  | N1 | Dias úteis prometidos no início; NULL = segue o calendário da cerimônia, sem data. |
| `prazo_original` | TEXT | sim |  |  | N1 | Data prometida no início. Não muda. |
| `prazo_em` | TEXT | sim |  |  | N1 | Data prometida em vigor, depois de pausas e de dias sem expediente. Em pausa, guarda a última. |
| `primeira_resposta_em` | TEXT | sim |  |  | N1 | Primeira mensagem da equipe ou do parecerista neste ciclo. |
| `encerrado_em` | TEXT | sim |  |  | N1 | Conclusão; NULL = ciclo aberto. |
| `desfecho_codigo` | TEXT | sim |  | FK → ate_desfechos.codigo | N1 | Como terminou. |
| `reabrir_ate` | TEXT | sim |  |  | N1 | Último dia em que responder reabre, com o valor do setor na conclusão. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `numero`: `typeof(numero) = 'integer' AND numero >= 1`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `prazo_dias`: `prazo_dias IS NULL OR (typeof(prazo_dias) = 'integer' AND prazo_dias BETWEEN 1 AND 365)`
- `prazo_original`: `prazo_original IS NULL OR prazo_original GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `prazo_em`: `prazo_em IS NULL OR prazo_em GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `primeira_resposta_em`: `primeira_resposta_em IS NULL OR primeira_resposta_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrado_em`: `encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'`
- `reabrir_ate`: `reabrir_ate IS NULL OR reabrir_ate GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- tabela: `PRIMARY KEY (origem, origem_id, numero)`
- tabela: `CHECK ((encerrado_em IS NULL) = (desfecho_codigo IS NULL))`
- tabela: `CHECK (reabrir_ate IS NULL OR encerrado_em IS NOT NULL)`
- tabela: `CHECK ((prazo_dias IS NULL) = (prazo_original IS NULL) AND (prazo_dias IS NULL) = (prazo_em IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (desfecho_codigo) | ate_desfechos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_ciclos_aberto` | sim | origem, origem_id | encerrado_em IS NULL | Um ciclo aberto por pedido. |
| `ate_ciclos_prazo` | não | prazo_em | encerrado_em IS NULL AND prazo_em IS NOT NULL | Prazos abertos: vencimento e recálculo por dia sem expediente. |
| `ate_ciclos_encerrado` | não | origem, encerrado_em | encerrado_em IS NOT NULL | Conclusões de um período. |

### ate_pausas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Cada período em que o prazo ficou parado à espera de quem pediu, com os dias úteis que faltavam (PRZ-R07). |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Prazo e relatórios. |
| Atualização | Inserção no começo; o fim é preenchido uma vez. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `origem` | TEXT | não |  | PK; FK → ate_ciclos.origem | N0 | Onde o pedido mora. |
| `origem_id` | TEXT | não |  | PK; FK → ate_ciclos.origem_id | N1 | Pedido ou processo. |
| `ciclo` | INTEGER | não |  | PK; FK → ate_ciclos.numero | N1 | Ciclo pausado. |
| `numero` | INTEGER | não |  | PK | N1 | Ordem da pausa no ciclo. |
| `inicio_em` | TEXT | não |  |  | N1 | Quando parou (UTC). |
| `saldo_dias` | INTEGER | sim |  |  | N1 | Dias úteis que faltavam para o prazo; NULL = o prazo já tinha vencido, ou o pedido não tem data. |
| `saldo_previsao` | INTEGER | sim |  |  | N1 | O mesmo para a previsão informada; NULL = não havia, ou já tinha passado. |
| `fim_em` | TEXT | sim |  |  | N1 | Quando voltou a contar; NULL = parado agora. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `numero`: `typeof(numero) = 'integer' AND numero >= 1`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `saldo_dias`: `saldo_dias IS NULL OR (typeof(saldo_dias) = 'integer' AND saldo_dias >= 0)`
- `saldo_previsao`: `saldo_previsao IS NULL OR (typeof(saldo_previsao) = 'integer' AND saldo_previsao >= 0)`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `PRIMARY KEY (origem, origem_id, ciclo, numero)`
- tabela: `FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero)`
- tabela: `CHECK (fim_em IS NULL OR fim_em >= inicio_em)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (origem, origem_id, ciclo) | ate_ciclos (origem, origem_id, numero) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_pausas_aberta` | sim | origem, origem_id | fim_em IS NULL | Uma pausa aberta por pedido; as pausas não se sobrepõem. |

Regras citadas: PRZ-R07. Decisões pendentes e lacunas citadas: —.

### ate_previsoes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Nova data informada pela equipe, com a frase a quem pediu. Vale a última do ciclo. A data prometida no início não se apaga (PRZ-R14). |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Página do pedido, cobrança e fila. |
| Atualização | Só inserção: pela equipe, ou pelo sistema na volta de uma pausa. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (autor_pessoa_id): lida pelo pedido; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `origem` | TEXT | não |  | PK; FK → ate_ciclos.origem | N0 | Onde o pedido mora. |
| `origem_id` | TEXT | não |  | PK; FK → ate_ciclos.origem_id | N1 | Pedido ou processo. |
| `ciclo` | INTEGER | não |  | PK; FK → ate_ciclos.numero | N1 | Ciclo. |
| `numero` | INTEGER | não |  | PK | N1 | Ordem no ciclo. |
| `data` | TEXT | não |  |  | N1 | Nova data, um dia útil. |
| `frase` | TEXT | sim |  |  | N2 | Motivo que quem pediu lê; NULL quando a data só andou por causa de uma pausa. |
| `motivo` | TEXT | não |  |  | N0 | INFORMADA pela equipe; RETOMADA = a mesma previsão, recalculada na volta da pausa. |
| `autor_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem informou; NULL na retomada. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou; liga com aud_eventos. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `numero`: `typeof(numero) = 'integer' AND numero >= 1`
- `data`: `data GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `frase`: `frase IS NULL OR length(trim(frase)) BETWEEN 1 AND 500`
- `motivo`: `motivo IN ('INFORMADA', 'RETOMADA')`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `PRIMARY KEY (origem, origem_id, ciclo, numero)`
- tabela: `FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero)`
- tabela: `CHECK ((motivo = 'INFORMADA') = (frase IS NOT NULL) AND (motivo = 'INFORMADA') = (autor_pessoa_id IS NOT NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (origem, origem_id, ciclo) | ate_ciclos (origem, origem_id, numero) | N:1, obrigatória | NO ACTION / NO ACTION |
| (autor_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |

Regras citadas: PRZ-R14. Decisões pendentes e lacunas citadas: —.

### ate_cobrancas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Cada "Cobrar resposta" de quem pediu, só com o prazo vencido e fora do intervalo do setor (PRZ-R13). |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Ordem da fila, página do pedido e relatórios. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `origem` | TEXT | não |  | PK; FK → ate_ciclos.origem | N0 | Onde o pedido mora. |
| `origem_id` | TEXT | não |  | PK; FK → ate_ciclos.origem_id | N1 | Pedido ou processo. |
| `ciclo` | INTEGER | não |  | PK; FK → ate_ciclos.numero | N1 | Ciclo cobrado. |
| `numero` | INTEGER | não |  | PK | N1 | Ordem no ciclo. |
| `proxima_em` | TEXT | não |  |  | N1 | Primeiro dia em que cabe nova cobrança, com o intervalo do setor naquele momento. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `numero`: `typeof(numero) = 'integer' AND numero >= 1`
- `proxima_em`: `proxima_em GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `PRIMARY KEY (origem, origem_id, ciclo, numero)`
- tabela: `FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (origem, origem_id, ciclo) | ate_ciclos (origem, origem_id, numero) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: PRZ-R13. Decisões pendentes e lacunas citadas: —.

### ate_prazos_historico

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Cada mudança da data prometida de um ciclo aberto, com o valor antigo e o motivo (PRZ-R04, PRZ-R07). |
| Classe | N1 |
| Retenção | A mesma do pedido. |
| Origem | Novo (arquitetura dos chamados, seção 5.1). |
| Consumidores | Histórico do pedido e relatórios. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `origem` | TEXT | não |  | FK → ate_ciclos.origem | N0 | Onde o pedido mora. |
| `origem_id` | TEXT | não |  | FK → ate_ciclos.origem_id | N1 | Pedido ou processo. |
| `ciclo` | INTEGER | não |  | FK → ate_ciclos.numero | N1 | Ciclo. |
| `prazo_anterior` | TEXT | não |  |  | N1 | Data que valia. |
| `prazo_novo` | TEXT | não |  |  | N1 | Data que passou a valer. |
| `motivo` | TEXT | não |  |  | N0 | Por que mudou. |
| `registrado_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `prazo_anterior`: `prazo_anterior GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `prazo_novo`: `prazo_novo GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `motivo`: `motivo IN ('RETOMADA', 'DIA_SEM_EXPEDIENTE')`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `FOREIGN KEY (origem, origem_id, ciclo) REFERENCES ate_ciclos (origem, origem_id, numero)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (origem, origem_id, ciclo) | ate_ciclos (origem, origem_id, numero) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_prazos_historico_ciclo` | não | origem, origem_id, ciclo, id | — | Chave estrangeira; mudanças de um pedido na ordem. |

Regras citadas: PRZ-R04, PRZ-R07. Decisões pendentes e lacunas citadas: —.

### ate_avaliacao_perguntas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Texto da pergunta de avaliação em cada versão. A avaliação guarda a versão que a pessoa leu. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | CHAMADOS-ARQ-02, seções 3.4 e 5. |
| Consumidores | Página do pedido e leitura das avaliações. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | ate_avaliacoes (pergunta_versao) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `versao` | INTEGER | não |  | PK | N0 | Versão do texto. |
| `pergunta` | TEXT | não |  |  | N0 | Em português. |
| `pergunta_en` | TEXT | não |  |  | N0 | Em inglês. |
| `ativa` | INTEGER | não | 1 |  | N0 | 1 = é a que a tela mostra. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `versao`: `versao >= 1`
- `pergunta`: `length(pergunta) BETWEEN 5 AND 200`
- `pergunta_en`: `length(pergunta_en) BETWEEN 5 AND 200`
- `ativa`: `ativa IN (0, 1)`

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_avaliacao_perguntas_ativa` | sim | ativa | ativa = 1 | Uma versão em uso. |

### ate_avaliacao_entradas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Por onde a avaliação chegou. Entrada nova é uma linha, sem refazer a tabela das avaliações (D-69). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | CHAMADOS-ARQ-02, seção 3.6. |
| Consumidores | ate_avaliacoes. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | ate_avaliacoes (entrada_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto exibido. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`

### ate_avaliacoes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Nota de 1 a 5 e comentário de quem pediu, um por conclusão. Guarda só o fato: identidade, responsável, setor, assunto e desfecho são lidos do próprio pedido, pela visão das conclusões. Nunca aparece na ficha, na fila, nos avisos, na busca nem na auditoria (SAT-R12). |
| Classe | N2 |
| Retenção | A mesma do pedido. |
| Origem | Novo (CHAMADOS-ARQ-02, seção 3.4; D-59 a D-69). |
| Consumidores | Lista e planilha da chefia; resumo do próprio servidor; a própria pessoa. |
| Atualização | Só inserção, por quem pediu. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (entrada_codigo), (pergunta_versao): listas pequenas, que não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador. |
| `origem` | TEXT | não |  |  | N0 | Origem administrativa do que foi avaliado, como em ate_itens. Não é o canal por onde o pedido entrou. |
| `origem_id` | TEXT | não |  |  | N1 | Pedido avaliado. |
| `ciclo` | INTEGER | não |  |  | N1 | Conclusão avaliada. |
| `nota` | INTEGER | não |  |  | N2 | De 1 a 5. Quem não responde não gera linha. |
| `comentario` | TEXT | sim |  |  | N2 | Opcional, sempre tratado como texto. |
| `avaliado_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `pergunta_versao` | INTEGER | não |  | FK → ate_avaliacao_perguntas.versao | N0 | Texto que a pessoa leu. |
| `entrada_codigo` | TEXT | não |  | FK → ate_avaliacao_entradas.codigo | N0 | Por onde a avaliação chegou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `origem`: `origem IN ('SOL', 'DIP', 'CHA')`
- `origem_id`: `length(origem_id) = 36 AND origem_id NOT GLOB '*[^0-9a-f-]*' AND substr(origem_id, 9, 1) \|\| substr(origem_id, 14, 1) \|\| substr(origem_id, 19, 1) \|\| substr(origem_id, 24, 1) = '----' AND length(replace(origem_id, '-', '')) = 32`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `nota`: `typeof(nota) = 'integer' AND nota BETWEEN 1 AND 5`
- `comentario`: `comentario IS NULL OR length(trim(comentario)) BETWEEN 1 AND 1000`
- `avaliado_em`: `avaliado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `UNIQUE (origem, origem_id, ciclo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (entrada_codigo) | ate_avaliacao_entradas (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pergunta_versao) | ate_avaliacao_perguntas (versao) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `ate_avaliacoes_data` | não | avaliado_em | — | Avaliações de um período. |

Regras citadas: SAT-R12. Decisões pendentes e lacunas citadas: —.

### ate_avisos_modos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | O que quem pediu fica sabendo quando o pedido muda de mãos (arquitetura, seção 7.2). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 7.2. |
| Consumidores | ate_avisos_setor; página do pedido. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | ate_avisos_setor (transferencia_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto exibido. |
| `ordem` | INTEGER | não |  |  | N0 | Posição na tela. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 0`

### ate_avisos_setor

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Escolhas de aviso de cada setor: o que quem pediu fica sabendo na transferência e o resumo diário à chefia. Vale a versão mais nova do setor; sem linha, valem "Vê no pedido" e resumo desligado (AVI-R13). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seções 7.2 e 12.2). |
| Consumidores | Transferência, resumo diário e configurações do setor. |
| Atualização | Só inserção: cada mudança é uma versão nova. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (transferencia_codigo), (definido_por_pessoa_id): poucas linhas; nenhuma se apaga. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `unidade_id` | TEXT | não |  | PK; FK → ins_unidades.id | N0 | Setor. |
| `versao` | INTEGER | não |  | PK | N0 | Versão no setor. |
| `transferencia_codigo` | TEXT | não |  | FK → ate_avisos_modos.codigo | N0 | O que quem pediu fica sabendo. |
| `resumo_diario` | INTEGER | não |  |  | N0 | 1 = um e-mail por dia útil à chefia, se houver pedido parado sem responsável. |
| `definido_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem definiu. |
| `papel` | TEXT | não |  |  | N1 | Em que papel. |
| `definido_em` | TEXT | não |  |  | N0 | Desde quando vale (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `resumo_diario`: `resumo_diario IN (0, 1)`
- `papel`: `papel IN ('MESTRE', 'TITULAR', 'SUBSTITUTA')`
- `definido_em`: `definido_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `PRIMARY KEY (unidade_id, versao)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (definido_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (transferencia_codigo) | ate_avisos_modos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: AVI-R13. Decisões pendentes e lacunas citadas: —.

### ate_resumos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | ate |
| Finalidade | Dia em que o resumo de "Sem responsável" foi preparado para cada setor. Impede um segundo no mesmo dia (AVI-R13). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 7.3). |
| Consumidores | ATE.ROTINA.RESUMIR. |
| Atualização | Só inserção, pela rotina. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `unidade_id` | TEXT | não |  | PK; FK → ins_unidades.id | N0 | Setor. |
| `dia` | TEXT | não |  | PK | N0 | Dia útil, no calendário de Brasília. |
| `quantidade` | INTEGER | não |  |  | N0 | Pedidos parados que o resumo contou. |
| `registrado_em` | TEXT | não |  |  | N0 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução da rotina. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `dia`: `dia GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `quantidade`: `typeof(quantidade) = 'integer' AND quantidade >= 1`
- `registrado_em`: `registrado_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `PRIMARY KEY (unidade_id, dia)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: AVI-R13. Decisões pendentes e lacunas citadas: —.

### cha_entradas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | A chave dos chamados, em três posições: DESLIGADA, EQUIPE (a equipe configura, registra e atende) e ABERTA (quem pede também abre). Sem linha, desligada. Vale a última. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 18.4). |
| Consumidores | Todas as operações do módulo; textos dos e-mails a quem pede. |
| Atualização | Só inserção, por CHA.ENTRADA.GRAVAR, só pelo mestre. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (autor_pessoa_id): poucas linhas; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `versao` | INTEGER | não |  | PK | N0 | Sequencial; também é a versão que a tela confere. |
| `posicao` | TEXT | não |  |  | N0 | Posição da chave. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem fez. |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `versao`: `versao >= 1`
- `posicao`: `posicao IN ('DESLIGADA', 'EQUIPE', 'ABERTA')`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |

### cha_sequencias_protocolo

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Último número de protocolo de cada semestre (CHA-AAAAS-NNNNN). Número usado não volta. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 13.2); não depende de sol_tipos. |
| Consumidores | Abertura e registro de chamado. |
| Atualização | Soma 1 na gravação do chamado. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `periodo_chave` | TEXT | não |  | PK; única | N0 | Ano e semestre da abertura, no calendário de Brasília. |
| `ultimo_numero` | INTEGER | não |  |  | N0 | Último número dado. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `periodo_chave`: `length(periodo_chave) = 5 AND periodo_chave GLOB '[0-9][0-9][0-9][0-9][12]'`
- `ultimo_numero`: `typeof(ultimo_numero) = 'integer' AND ultimo_numero BETWEEN 0 AND 99999`

### cha_origens

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Quem abriu o chamado e por onde. Entrada nova é uma linha, sem refazer a tabela dos chamados (D-69). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 13.2; CHAMADOS-ARQ-02, seção 3.6. |
| Consumidores | cha_chamados. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_chamados (origem_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto exibido à equipe. |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = nenhuma operação aceita ainda. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `ativo`: `ativo IN (0, 1)`

### cha_canais

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Por onde chegou o pedido que a equipe registrou. Opcional na tela. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 13.2. |
| Consumidores | cha_chamados. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_chamados (canal_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto exibido. |
| `ordem` | INTEGER | não |  |  | N0 | Posição na tela. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`
- `ordem`: `typeof(ordem) = 'integer' AND ordem >= 0`

### cha_autores_tipos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | De que lado vem cada mensagem da conversa. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 13.2. |
| Consumidores | cha_mensagens. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_mensagens (autor_tipo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto exibido. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`

### cha_naturezas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | O que cada mensagem é na conversa: abertura, resposta, pergunta, complemento ou reabertura. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seção 13.2. |
| Consumidores | cha_mensagens. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_mensagens (natureza_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto exibido. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 80`

### cha_eventos_tipos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Tipos de acontecimento de um chamado, com o texto do histórico da equipe e se quem pediu vê a linha. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Arquitetura dos chamados, seções 4.4 e 13.2. |
| Consumidores | cha_eventos. |
| Atualização | Só por migration. |
| Exclusão | Não. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_eventos (tipo_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; única | N0 | Código. |
| `nome` | TEXT | não |  |  | N0 | Texto no histórico da equipe. |
| `nome_publico` | TEXT | sim |  |  | N0 | Texto que quem pediu lê; NULL = só a equipe vê. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `length(codigo) BETWEEN 3 AND 40 AND codigo NOT GLOB '*[^A-Z_]*'`
- `nome`: `length(trim(nome)) BETWEEN 2 AND 120`
- `nome_publico`: `nome_publico IS NULL OR length(trim(nome_publico)) BETWEEN 2 AND 120`

### cha_assuntos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Do que trata um chamado. Cada assunto é também um serviço de ate_servicos, com o nome, o setor, o destino e o prazo; aqui ficam a orientação e o público. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seções 12.3 e 13.2). |
| Consumidores | Tela "Outros assuntos", registro pela equipe e configurações do setor. |
| Atualização | CHA.ASSUNTO.GRAVAR, pela chefia em exercício no setor do assunto ou pelo mestre; versão conferida. |
| Exclusão | Nunca; assunto fora de uso fica com ativo = 0. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_assunto_formularios (assunto_codigo), cha_assunto_pessoas (assunto_codigo), cha_chamados (assunto_codigo), cha_classificacoes (assunto_novo), cha_classificacoes (assunto_anterior), cha_eventos (assunto_codigo), cha_prontas (assunto_codigo) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `codigo` | TEXT | não |  | PK; FK → ate_servicos.codigo; única | N0 | Código do serviço, com o prefixo CHA. É o que vai no endereço da tela. |
| `orientacao` | TEXT | sim |  |  | N0 | O que a pessoa lê antes de escrever. |
| `publico` | TEXT | não |  |  | N0 | CADASTRO = quem tem cadastro; TODOS = também quem não tem, a partir da etapa 5; EQUIPE = só para classificar. |
| `restrito` | INTEGER | não | 0 |  | N0 | 1 = só as pessoas de cha_assunto_pessoas podem receber. |
| `fixo` | INTEGER | não | 0 |  | N0 | 1 = existe sempre e não se desativa (CHA-R04). |
| `ativo` | INTEGER | não | 1 |  | N0 | 0 = não se escolhe mais; os pedidos que o usam continuam. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |
| `alterado_em` | TEXT | não |  |  | N0 | Última mudança (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `codigo`: `codigo GLOB 'CHA.[A-Z]*'`
- `orientacao`: `orientacao IS NULL OR length(trim(orientacao)) BETWEEN 2 AND 600`
- `publico`: `publico IN ('CADASTRO', 'TODOS', 'EQUIPE')`
- `restrito`: `restrito IN (0, 1)`
- `fixo`: `fixo IN (0, 1)`
- `ativo`: `ativo IN (0, 1)`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `alterado_em`: `alterado_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK (fixo = 0 OR (ativo = 1 AND restrito = 0 AND publico = 'TODOS'))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (codigo) | ate_servicos (codigo) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_assuntos_fixo` | sim | fixo | fixo = 1 | Um assunto que existe sempre. |

Regras citadas: CHA-R04. Decisões pendentes e lacunas citadas: —.

### cha_assunto_formularios

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Formulários próprios que a tela oferece antes de abrir um chamado do assunto (CHA-R05). |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 12.3). |
| Consumidores | Tela "Outros assuntos". |
| Atualização | CHA.ASSUNTO.GRAVAR troca a lista do assunto. |
| Exclusão | Sim, na troca da lista; a trilha de alterações guarda o que havia. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `assunto_codigo` | TEXT | não |  | PK; FK → cha_assuntos.codigo | N0 | Assunto. |
| `servico_codigo` | TEXT | não |  | PK; FK → ate_servicos.codigo | N0 | Formulário oferecido. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `servico_codigo`: `servico_codigo IN ('TRT', 'TRP', 'EXC', 'HAB', 'MIX_INC', 'MIX_EXC', 'COL', 'BUSP')`
- tabela: `PRIMARY KEY (assunto_codigo, servico_codigo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (servico_codigo) | ate_servicos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (assunto_codigo) | cha_assuntos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_assunto_formularios_servico` | não | servico_codigo | — | Chave estrangeira. |

Regras citadas: CHA-R05. Decisões pendentes e lacunas citadas: —.

### cha_assunto_pessoas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Quem pode receber os pedidos de um assunto restrito. Limita, não dá permissão: a pessoa continua precisando do acesso ao serviço. |
| Classe | N1 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Alcance e destinos dos chamados. |
| Atualização | Inserção ao incluir; a retirada preenche o fim. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (incluida_por_pessoa_id), (retirada_por_pessoa_id): lida pelo assunto; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador. |
| `assunto_codigo` | TEXT | não |  | FK → cha_assuntos.codigo | N0 | Assunto restrito. |
| `pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem pode receber. |
| `inicio_em` | TEXT | não |  |  | N1 | Desde quando (UTC). |
| `incluida_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem incluiu. |
| `fim_em` | TEXT | sim |  |  | N1 | Quando saiu; NULL = vale. |
| `retirada_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem retirou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `inicio_em`: `inicio_em GLOB '????-??-??T??:??:??.???Z'`
- `fim_em`: `fim_em IS NULL OR fim_em GLOB '????-??-??T??:??:??.???Z'`
- tabela: `CHECK ((fim_em IS NULL) = (retirada_por_pessoa_id IS NULL))`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (retirada_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (incluida_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (assunto_codigo) | cha_assuntos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_assunto_pessoas_vigente` | sim | assunto_codigo, pessoa_id | fim_em IS NULL | Uma inclusão em vigor por pessoa e assunto. |
| `cha_assunto_pessoas_pessoa` | não | pessoa_id | — | Chave estrangeira. |

### cha_chamados

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Cada pedido de "Outros assuntos", aberto por quem pede ou registrado pela equipe. Fonte única da situação. Não usa sol_solicitacoes. O desfecho fica no ciclo (ate_ciclos), e a conversa, em cha_mensagens. |
| Classe | N2 |
| Retenção | A mesma dos demais pedidos (a validar institucionalmente); nada se apaga. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Pedidos de quem pediu, conversa da equipe, filas e avaliação. |
| Atualização | Operações CHA, sempre com a versão conferida e um evento em cha_eventos. |
| Exclusão | Nunca (PRZ-R18). |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_chamados (principal_id), cha_classificacoes (chamado_id), cha_eventos (chamado_id), cha_internos_documentos (chamado_id), cha_mensagens (chamado_id), cha_notas_internas (chamado_id), cha_notificacoes (chamado_id), cha_pastas (chamado_id), cha_verificacoes (chamado_id), cha_vistos (chamado_id) |
| Chave estrangeira sem índice (exceção declarada) | (origem_codigo), (canal_codigo), (registrado_por_pessoa_id): listas pequenas ou lidas a partir da linha; nada disso se apaga. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador, usado no endereço da página. |
| `protocolo` | TEXT | não |  | única | N1 | CHA-AAAAS-NNNNN. |
| `chave_envio` | TEXT | não |  | única | N1 | Chave da tela: repetir o envio devolve o mesmo pedido (CHA-R02). |
| `envio_impressao` | TEXT | não |  |  | N1 | Impressão do conteúdo enviado, para reconhecer a repetição. |
| `origem_codigo` | TEXT | não |  | FK → cha_origens.codigo | N0 | Quem abriu e por onde. Não é a origem administrativa das filas, que aqui é sempre CHA. |
| `canal_codigo` | TEXT | sim |  | FK → cha_canais.codigo | N0 | Por onde chegou o que a equipe registrou. |
| `solicitante_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem pediu, quando tem cadastro. |
| `identidade_id` | TEXT | sim |  | FK → ace_identidades.id | N1 | Conta que abriu; NULL no registro pela equipe. |
| `nome_informado` | TEXT | sim |  |  | N2 | Nome digitado pela equipe para quem não tem cadastro. |
| `email_contato` | TEXT | sim |  |  | N2 | Contato de quem não tem cadastro, se foi informado. Não recebe aviso automático (AVI-R06). |
| `registrado_por_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem digitou, no registro pela equipe. Nunca é quem pediu. |
| `assunto_codigo` | TEXT | não |  | FK → cha_assuntos.codigo | N0 | Assunto atual; as trocas ficam em cha_classificacoes. |
| `resumo` | TEXT | não |  |  | N2 | Uma linha. Não vai a e-mail, log nem título de página (CHA-R16). |
| `situacao` | TEXT | não |  |  | N1 | As quatro situações da seção 4.1. |
| `area_aguardada` | TEXT | sim |  |  | N1 | Área que se espera agora, se foi informada; cada espera fica também no evento. |
| `lembrete_em` | TEXT | sim |  |  | N1 | Dia em que o pedido volta a "Para fazer" por conta própria. |
| `aguardando_desde` | TEXT | sim |  |  | N1 | Desde quando espera (UTC). |
| `ciclo` | INTEGER | não | 1 |  | N1 | Ciclo atual, em ate_ciclos. |
| `ultima_mensagem` | INTEGER | não | 0 |  | N1 | Número da última mensagem; a resposta confere este número (CHA-R09). |
| `principal_id` | TEXT | sim |  | FK → cha_chamados.id | N1 | Pedido principal, quando este foi encerrado como duplicado. Só a equipe vê. |
| `relacionado_origem` | TEXT | sim |  |  | N0 | Onde mora o pedido sobre o qual se pergunta. |
| `relacionado_id` | TEXT | sim |  |  | N1 | Pedido sobre o qual se pergunta, ou o anterior já fechado (PRZ-R16). |
| `recebido_em` | TEXT | não |  |  | N1 | Abertura (UTC, relógio do banco). |
| `situacao_alterada_em` | TEXT | não |  |  | N1 | Última mudança de situação (UTC). |
| `encerrado_em` | TEXT | sim |  |  | N1 | Conclusão em vigor; volta a NULL ao reabrir. |
| `versao` | INTEGER | não | 1 |  | N1 | Concorrência otimista; soma 1 a cada mudança. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `protocolo`: `length(protocolo) = 15 AND protocolo GLOB 'CHA-?????-?????' AND substr(protocolo, 5, 5) \|\| substr(protocolo, 11, 5) NOT GLOB '*[^0-9]*'`
- `chave_envio`: `length(chave_envio) = 36 AND chave_envio NOT GLOB '*[^0-9a-f-]*' AND substr(chave_envio, 9, 1) \|\| substr(chave_envio, 14, 1) \|\| substr(chave_envio, 19, 1) \|\| substr(chave_envio, 24, 1) = '----' AND length(replace(chave_envio, '-', '')) = 32`
- `envio_impressao`: `length(envio_impressao) = 64`
- `nome_informado`: `nome_informado IS NULL OR length(trim(nome_informado)) BETWEEN 2 AND 200`
- `email_contato`: `email_contato IS NULL OR (length(email_contato) BETWEEN 3 AND 254 AND email_contato LIKE '%_@_%')`
- `resumo`: `length(trim(resumo)) BETWEEN 3 AND 120`
- `situacao`: `situacao IN ('ABERTO', 'AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA', 'ENCERRADO')`
- `area_aguardada`: `area_aguardada IS NULL OR length(trim(area_aguardada)) BETWEEN 2 AND 120`
- `lembrete_em`: `lembrete_em IS NULL OR lembrete_em GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'`
- `aguardando_desde`: `aguardando_desde IS NULL OR aguardando_desde GLOB '????-??-??T??:??:??.???Z'`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `ultima_mensagem`: `typeof(ultima_mensagem) = 'integer' AND ultima_mensagem >= 0`
- `principal_id`: `principal_id IS NULL OR principal_id <> id`
- `relacionado_origem`: `relacionado_origem IS NULL OR relacionado_origem IN ('SOL', 'DIP', 'CHA')`
- `relacionado_id`: `relacionado_id IS NULL OR (length(relacionado_id) = 36 AND relacionado_id NOT GLOB '*[^0-9a-f-]*' AND substr(relacionado_id, 9, 1) \|\| substr(relacionado_id, 14, 1) \|\| substr(relacionado_id, 19, 1) \|\| substr(relacionado_id, 24, 1) = '----' AND length(replace(relacionado_id, '-', '')) = 32)`
- `recebido_em`: `recebido_em GLOB '????-??-??T??:??:??.???Z'`
- `situacao_alterada_em`: `situacao_alterada_em GLOB '????-??-??T??:??:??.???Z'`
- `encerrado_em`: `encerrado_em IS NULL OR encerrado_em GLOB '????-??-??T??:??:??.???Z'`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- tabela: `CHECK ((situacao = 'ENCERRADO') = (encerrado_em IS NOT NULL))`
- tabela: `CHECK ((situacao IN ('AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA')) = (aguardando_desde IS NOT NULL))`
- tabela: `CHECK (situacao = 'AGUARDANDO_AREA' OR (area_aguardada IS NULL AND lembrete_em IS NULL))`
- tabela: `CHECK ((relacionado_origem IS NULL) = (relacionado_id IS NULL))`
- tabela: `CHECK (solicitante_pessoa_id IS NOT NULL OR nome_informado IS NOT NULL)`
- tabela: `CHECK ((origem_codigo = 'EQUIPE') = (registrado_por_pessoa_id IS NOT NULL))`
- tabela: `CHECK (canal_codigo IS NULL OR origem_codigo = 'EQUIPE')`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (principal_id) | cha_chamados (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (assunto_codigo) | cha_assuntos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (registrado_por_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (identidade_id) | ace_identidades (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (solicitante_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (canal_codigo) | cha_canais (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (origem_codigo) | cha_origens (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_chamados_solicitante` | não | solicitante_pessoa_id, recebido_em | solicitante_pessoa_id IS NOT NULL | Chave estrangeira; pedidos de uma pessoa. |
| `cha_chamados_conta` | não | identidade_id, recebido_em | identidade_id IS NOT NULL | Chave estrangeira; pedidos de uma conta. |
| `cha_chamados_assunto` | não | assunto_codigo, situacao, recebido_em | — | Chave estrangeira; fila de um assunto. |
| `cha_chamados_abertos` | não | recebido_em | situacao <> 'ENCERRADO' | Abertos, para as filas e a trava de desligar. |
| `cha_chamados_encerrados` | não | encerrado_em | situacao = 'ENCERRADO' | Concluídos de um período. |
| `cha_chamados_lembrete` | não | lembrete_em | situacao = 'AGUARDANDO_AREA' | Esperas de outra área, para a rotina do lembrete. |
| `cha_chamados_principal` | não | principal_id | principal_id IS NOT NULL | Chave estrangeira; duplicados de um pedido. |
| `cha_chamados_relacionado` | não | relacionado_origem, relacionado_id | relacionado_id IS NOT NULL | Perguntas sobre um pedido. |

Regras citadas: AVI-R06, CHA-R02, CHA-R09, CHA-R16, PRZ-R16, PRZ-R18. Decisões pendentes e lacunas citadas: —.

### cha_mensagens

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | A conversa pública de cada chamado, numerada. Tudo o que está aqui quem pediu lê; nota interna fica em outra tabela. |
| Classe | N2 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Página do pedido e conversa da equipe. |
| Atualização | Só inserção (CHA-R06). |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_eventos (mensagem_id), cha_mensagem_documentos (mensagem_id), cha_mensagem_prontas (mensagem_id) |
| Chave estrangeira sem índice (exceção declarada) | (autor_tipo), (natureza_codigo), (autor_pessoa_id): a conversa é lida pelo chamado; nenhuma dessas linhas se apaga. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador, a que os arquivos se ligam. |
| `chamado_id` | TEXT | não |  | FK → cha_chamados.id | N1 | Chamado. |
| `numero` | INTEGER | não |  |  | N1 | Ordem na conversa. |
| `ciclo` | INTEGER | não |  |  | N1 | Ciclo em que foi escrita. |
| `autor_tipo` | TEXT | não |  | FK → cha_autores_tipos.codigo | N1 | De que lado vem. |
| `autor_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem escreveu; NULL para conta sem cadastro e para o sistema. Quem pediu nunca lê o nome de quem atende (AVI-R12). |
| `funcao_publica` | TEXT | sim |  |  | N0 | O que quem pediu lê no lugar do nome. |
| `natureza_codigo` | TEXT | não |  | FK → cha_naturezas.codigo | N1 | O que a mensagem é. |
| `texto` | TEXT | não |  |  | N2 | Texto da mensagem. |
| `enviada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou; liga com aud_eventos. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `numero`: `typeof(numero) = 'integer' AND numero >= 1`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `funcao_publica`: `funcao_publica IS NULL OR length(trim(funcao_publica)) BETWEEN 2 AND 120`
- `texto`: `length(trim(texto)) >= 1 AND length(texto) <= 4000`
- `enviada_em`: `enviada_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `UNIQUE (chamado_id, numero)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (natureza_codigo) | cha_naturezas (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (autor_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (autor_tipo) | cha_autores_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (chamado_id) | cha_chamados (id) | N:1, obrigatória | NO ACTION / NO ACTION |

Regras citadas: AVI-R12, CHA-R06. Decisões pendentes e lacunas citadas: —.

### cha_mensagem_documentos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Arquivos de cada mensagem pública. Arquivo sem linha aqui não chega a quem pediu (CHA-R08). |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Conversa, pasta do Drive e leitura de arquivo. |
| Atualização | Só inserção, na gravação da mensagem. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `documento_id` | TEXT | não |  | PK; FK → doc_documentos.id; única | N1 | Arquivo. |
| `mensagem_id` | TEXT | não |  | FK → cha_mensagens.id | N1 | Mensagem que o levou. |
| `natureza` | TEXT | não | 'PESSOAL' |  | N1 | PESSOAL é o padrão; COMUM = modelo ou orientação (CHA-R18). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `natureza`: `natureza IN ('PESSOAL', 'COMUM')`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (mensagem_id) | cha_mensagens (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (documento_id) | doc_documentos (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_mensagem_documentos_mensagem` | não | mensagem_id | — | Chave estrangeira; arquivos de uma mensagem. |

Regras citadas: CHA-R08, CHA-R18. Decisões pendentes e lacunas citadas: —.

### cha_internos_documentos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Arquivos de trabalho da equipe num chamado. Nenhuma operação de quem pediu lê esta tabela. Usada a partir da etapa 3. |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seções 8.4 e 13.2). |
| Consumidores | Conversa da equipe. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (anexado_por_pessoa_id): lida pelo chamado; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `documento_id` | TEXT | não |  | PK; FK → doc_documentos.id; única | N1 | Arquivo. |
| `chamado_id` | TEXT | não |  | FK → cha_chamados.id | N1 | Chamado. |
| `anexado_por_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem anexou. |
| `anexado_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `anexado_em`: `anexado_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (anexado_por_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (chamado_id) | cha_chamados (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (documento_id) | doc_documentos (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_internos_documentos_chamado` | não | chamado_id | — | Chave estrangeira; arquivos internos de um chamado. |

### cha_notas_internas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Notas que só a equipe lê. Não tem coluna de visibilidade de propósito: nenhuma consulta pode torná-la pública (CHA-R07). |
| Classe | N2 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Conversa da equipe. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (autor_pessoa_id): lida pelo chamado; pessoas não se apagam. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N1 | Identificador. |
| `chamado_id` | TEXT | não |  | FK → cha_chamados.id | N1 | Chamado. |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem escreveu. |
| `texto` | TEXT | não |  |  | N2 | Texto da nota. |
| `registrada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `texto`: `length(trim(texto)) >= 1 AND length(texto) <= 4000`
- `registrada_em`: `registrada_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (chamado_id) | cha_chamados (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_notas_internas_chamado` | não | chamado_id, registrada_em | — | Chave estrangeira; notas de um chamado na ordem. |

Regras citadas: CHA-R07. Decisões pendentes e lacunas citadas: —.

### cha_eventos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Tudo o que aconteceu com cada chamado, na ordem da auditoria. É o histórico e o ponto de comparação de "mudou algo". Nunca leva texto de mensagem nem de nota. |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Histórico, visão das conclusões, novidades e relatórios. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (tipo_codigo), (assunto_codigo), (ator_pessoa_id), (mensagem_id), (evento_seq): o histórico é lido pelo chamado; nenhuma dessas linhas se apaga. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `chamado_id` | TEXT | não |  | FK → cha_chamados.id | N1 | Chamado. |
| `tipo_codigo` | TEXT | não |  | FK → cha_eventos_tipos.codigo | N1 | O que aconteceu. |
| `situacao_anterior` | TEXT | sim |  |  | N1 | Situação antes; NULL na abertura. |
| `situacao_nova` | TEXT | não |  |  | N1 | Situação depois. |
| `assunto_codigo` | TEXT | não |  | FK → cha_assuntos.codigo | N0 | Assunto naquele momento. |
| `ciclo` | INTEGER | não |  |  | N1 | Ciclo naquele momento. |
| `versao` | INTEGER | não |  |  | N1 | Versão do chamado depois do acontecimento. |
| `mensagem_id` | TEXT | sim |  | FK → cha_mensagens.id | N1 | Mensagem gravada junto, se houve. |
| `detalhe` | TEXT | sim |  |  | N1 | Área aguardada, data informada ou motivo do envio que falhou. Nunca texto de mensagem. |
| `ator_pessoa_id` | TEXT | sim |  | FK → pes_pessoas.id | N1 | Quem fez; NULL para conta sem cadastro e para o sistema. |
| `cargo` | TEXT | sim |  |  | N1 | Cargo em exercício de quem fez, no setor do assunto. |
| `autoridade` | TEXT | não |  |  | N1 | O que permitiu o ato. |
| `ocorrido_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |
| `evento_seq` | INTEGER | não |  | FK → aud_eventos.seq | N0 | Número do evento na auditoria; dá a ordem entre mover e concluir. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `situacao_anterior`: `situacao_anterior IS NULL OR situacao_anterior IN ('ABERTO', 'AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA', 'ENCERRADO')`
- `situacao_nova`: `situacao_nova IN ('ABERTO', 'AGUARDANDO_SOLICITANTE', 'AGUARDANDO_AREA', 'ENCERRADO')`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `detalhe`: `detalhe IS NULL OR length(trim(detalhe)) BETWEEN 1 AND 200`
- `cargo`: `cargo IS NULL OR cargo IN ('TITULAR', 'SUBSTITUTA')`
- `autoridade`: `autoridade IN ('SOLICITANTE', 'RESPONSAVEL', 'CHEFIA', 'EQUIPE', 'MESTRE', 'PARECERISTA', 'SISTEMA')`
- `ocorrido_em`: `ocorrido_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (evento_seq) | aud_eventos (seq) | N:1, obrigatória | NO ACTION / NO ACTION |
| (ator_pessoa_id) | pes_pessoas (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (mensagem_id) | cha_mensagens (id) | N:1, 0..1 | NO ACTION / NO ACTION |
| (assunto_codigo) | cha_assuntos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (tipo_codigo) | cha_eventos_tipos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (chamado_id) | cha_chamados (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_eventos_chamado` | não | chamado_id, id | — | Chave estrangeira; histórico de um chamado na ordem. |
| `cha_eventos_conclusoes` | não | ocorrido_em | situacao_nova = 'ENCERRADO' | Conclusões de um período. |

### cha_classificacoes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Cada troca de assunto de um chamado, com o anterior e o novo. Não altera ciclo nem prazo (CHA-R12). |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Histórico do chamado e relatórios. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |
| Chave estrangeira sem índice (exceção declarada) | (assunto_anterior), (assunto_novo), (autor_pessoa_id), (evento_seq): lida pelo chamado; nada disso se apaga. |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `chamado_id` | TEXT | não |  | FK → cha_chamados.id | N1 | Chamado. |
| `assunto_anterior` | TEXT | não |  | FK → cha_assuntos.codigo | N0 | Antes. |
| `assunto_novo` | TEXT | não |  | FK → cha_assuntos.codigo | N0 | Depois. |
| `autor_pessoa_id` | TEXT | não |  | FK → pes_pessoas.id | N1 | Quem trocou. |
| `ocorrido_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução que gravou. |
| `evento_seq` | INTEGER | não |  | FK → aud_eventos.seq | N0 | Número do evento na auditoria. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ocorrido_em`: `ocorrido_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`
- tabela: `CHECK (assunto_anterior <> assunto_novo)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (evento_seq) | aud_eventos (seq) | N:1, obrigatória | NO ACTION / NO ACTION |
| (autor_pessoa_id) | pes_pessoas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (assunto_novo) | cha_assuntos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (assunto_anterior) | cha_assuntos (codigo) | N:1, obrigatória | NO ACTION / NO ACTION |
| (chamado_id) | cha_chamados (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_classificacoes_chamado` | não | chamado_id, id | — | Chave estrangeira; trocas de um chamado na ordem. |

Regras citadas: CHA-R12. Decisões pendentes e lacunas citadas: —.

### cha_notificacoes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Liga cada e-mail a quem pediu ao chamado e ao ciclo que o motivaram. É por aqui que se sabe se o aviso saiu, se falhou e a qual conclusão pertence o convite de avaliação (ressalvas 01 e 02). |
| Classe | N1 |
| Retenção | A mesma da mensagem. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Conversa da equipe, reenvio e leitura das avaliações. |
| Atualização | Só inserção, na gravação que cria a mensagem. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `mensagem_id` | TEXT | não |  | PK; FK → int_mensagens.id; única | N1 | Mensagem de e-mail. |
| `chamado_id` | TEXT | não |  | FK → cha_chamados.id | N1 | Chamado. |
| `finalidade` | TEXT | não |  |  | N0 | Qual aviso é (RECIBO, RESPOSTA, PERGUNTA, CONCLUSAO...). |
| `ciclo` | INTEGER | não |  |  | N1 | Ciclo do aviso. |
| `criada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `finalidade`: `length(finalidade) BETWEEN 3 AND 40 AND finalidade NOT GLOB '*[^A-Z_]*'`
- `ciclo`: `typeof(ciclo) = 'integer' AND ciclo >= 1`
- `criada_em`: `criada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (chamado_id) | cha_chamados (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (mensagem_id) | int_mensagens (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_notificacoes_chamado` | não | chamado_id, finalidade, ciclo | — | Chave estrangeira; avisos de um chamado. |

### cha_pastas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | A pasta do Drive de cada chamado, uma por chamado, criada no primeiro arquivo e fora das pastas dos alunos. |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seções 8.3 e 13.2). |
| Consumidores | Envio de arquivo. |
| Atualização | Só inserção, na conclusão do primeiro arquivo. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `chamado_id` | TEXT | não |  | PK; FK → cha_chamados.id; única | N1 | Chamado. |
| `pasta_id` | TEXT | não |  | FK → doc_pastas.id; única | N1 | Pasta. |

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pasta_id) | doc_pastas (id) | 1:1, obrigatória | NO ACTION / NO ACTION |
| (chamado_id) | cha_chamados (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

### cha_vistos

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Até que mensagem alguém da equipe já abriu, para mostrar "Resposta nova" e "Complemento". Não é indicador de produção e não guarda quem abriu. |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seção 13.2). |
| Consumidores | Fila. |
| Atualização | Só cresce, quando a equipe abre a conversa. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `chamado_id` | TEXT | não |  | PK; FK → cha_chamados.id; única | N1 | Chamado. |
| `ultima_mensagem` | INTEGER | não |  |  | N1 | Última mensagem aberta. |
| `visto_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `ultima_mensagem`: `typeof(ultima_mensagem) = 'integer' AND ultima_mensagem >= 1`
- `visto_em`: `visto_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (chamado_id) | cha_chamados (id) | 1:1, obrigatória | NO ACTION / NO ACTION |

### cha_prontas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Respostas prontas de cada setor, inseridas no rascunho pela equipe. Mudar uma não altera mensagem já enviada. |
| Classe | N0 |
| Retenção | Permanente. |
| Origem | Novo (arquitetura dos chamados, seções 12.2 e 13.2). |
| Consumidores | Conversa da equipe e configurações do setor. |
| Atualização | CHA.PRONTA.GRAVAR, pela chefia em exercício ou pelo mestre; versão conferida. |
| Exclusão | Nunca; fora de uso fica com ativa = 0. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | cha_mensagem_prontas (pronta_id) |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | TEXT | não |  | PK; única | N0 | Identificador. |
| `unidade_id` | TEXT | não |  | FK → ins_unidades.id | N0 | Setor. |
| `titulo` | TEXT | não |  |  | N0 | Nome na lista. |
| `texto` | TEXT | não |  |  | N0 | Texto inserido. |
| `assunto_codigo` | TEXT | sim |  | FK → cha_assuntos.codigo | N0 | Assunto em que aparece primeiro; NULL = todos. |
| `ativa` | INTEGER | não | 1 |  | N0 | 0 = não aparece mais. |
| `versao` | INTEGER | não | 1 |  | N0 | Concorrência otimista. |
| `alterada_em` | TEXT | não |  |  | N0 | Última mudança (UTC). |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `id`: `length(id) = 36 AND id NOT GLOB '*[^0-9a-f-]*' AND substr(id, 9, 1) \|\| substr(id, 14, 1) \|\| substr(id, 19, 1) \|\| substr(id, 24, 1) = '----' AND length(replace(id, '-', '')) = 32`
- `titulo`: `length(trim(titulo)) BETWEEN 2 AND 80`
- `texto`: `length(trim(texto)) >= 1 AND length(texto) <= 4000`
- `ativa`: `ativa IN (0, 1)`
- `versao`: `typeof(versao) = 'integer' AND versao >= 1`
- `alterada_em`: `alterada_em GLOB '????-??-??T??:??:??.???Z'`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (assunto_codigo) | cha_assuntos (codigo) | N:1, 0..1 | NO ACTION / NO ACTION |
| (unidade_id) | ins_unidades (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_prontas_setor` | não | unidade_id, ativa | — | Chave estrangeira; respostas de um setor. |
| `cha_prontas_assunto` | não | assunto_codigo | assunto_codigo IS NOT NULL | Chave estrangeira. |

### cha_mensagem_prontas

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Quais respostas prontas entraram no rascunho de uma mensagem enviada, e em que versão. Serve para conhecer a demanda, não para medir servidor (D-69). |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (CHAMADOS-ARQ-02, seção 3.5). |
| Consumidores | Relatórios. |
| Atualização | Só inserção, na gravação da mensagem. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `mensagem_id` | TEXT | não |  | PK; FK → cha_mensagens.id | N1 | Mensagem enviada. |
| `pronta_id` | TEXT | não |  | PK; FK → cha_prontas.id | N0 | Resposta pronta usada. |
| `pronta_versao` | INTEGER | não |  |  | N0 | Versão do texto naquele momento. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `pronta_versao`: `typeof(pronta_versao) = 'integer' AND pronta_versao >= 1`
- tabela: `PRIMARY KEY (mensagem_id, pronta_id)`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (pronta_id) | cha_prontas (id) | N:1, obrigatória | NO ACTION / NO ACTION |
| (mensagem_id) | cha_mensagens (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_mensagem_prontas_pronta` | não | pronta_id | — | Chave estrangeira. |

### cha_verificacoes

| Atributo | Valor |
|---|---|
| Domínio | Atendimento |
| Módulo | cha |
| Finalidade | Cada verificação contra robôs aceita num chamado que passou do ritmo. A contagem recomeça dali (CMP-R09). |
| Classe | N1 |
| Retenção | A mesma do chamado. |
| Origem | Novo (arquitetura dos chamados, seção 5.3). |
| Consumidores | Controle de ritmo dos envios de quem pediu. |
| Atualização | Só inserção. |
| Exclusão | Nunca. |
| Migration | 0083_cha_chamados.sql (proposta) |
| Referenciada por | — |

| Coluna | Tipo | Nulo | Padrão | Chave | Classe | Descrição |
|---|---|---|---|---|---|---|
| `id` | INTEGER | não |  | PK | N0 | Sequencial. |
| `chamado_id` | TEXT | não |  | FK → cha_chamados.id | N1 | Chamado. |
| `verificada_em` | TEXT | não |  |  | N1 | Instante (UTC, relógio do banco). |
| `execucao_id` | TEXT | não |  |  | N0 | Execução do envio. |

**Restrições (CHECK, UNIQUE e chaves compostas):**

- `verificada_em`: `verificada_em GLOB '????-??-??T??:??:??.???Z'`
- `execucao_id`: `length(execucao_id) = 36 AND execucao_id NOT GLOB '*[^0-9a-f-]*' AND substr(execucao_id, 9, 1) \|\| substr(execucao_id, 14, 1) \|\| substr(execucao_id, 19, 1) \|\| substr(execucao_id, 24, 1) = '----' AND length(replace(execucao_id, '-', '')) = 32`

| Chave estrangeira | Referencia | Cardinalidade | Ao excluir / atualizar |
|---|---|---|---|
| (chamado_id) | cha_chamados (id) | N:1, obrigatória | NO ACTION / NO ACTION |

| Índice | Único | Colunas | Condição | Motivo |
|---|---|---|---|---|
| `cha_verificacoes_chamado` | não | chamado_id, verificada_em | — | Chave estrangeira; última verificação de um chamado. |

Regras citadas: CMP-R09. Decisões pendentes e lacunas citadas: —.

### Visão ate_vw_fila

Os pedidos de cada serviço, agora com os chamados. É a mesma visão da etapa 1B, com mais uma origem. O D1 aceita cinco partes numa união: a quinta passa a reunir diplomas e chamados numa subconsulta. Na situação do chamado, aguardar quem pediu ou outra área é ESPERA; vencido o prazo ou chegado o lembrete, a rotina devolve o pedido a "Para fazer". Os CASTs deixam cada coluna com o mesmo tipo em todas as partes: sem isso, a busca por um pedido leria todos (conferido em ate_painel).

### Visão ate_vw_conclusoes

Cada conclusão de cada serviço, com o setor e o responsável daquele momento, agora também a de cada ciclo dos chamados. A coluna ciclo diz qual conclusão do chamado é; nas outras origens fica vazia até a etapa 4. Reabrir, mudar o assunto ou transferir depois não muda a linha da primeira conclusão (ressalva 06).

### Gatilho ins_dias_sem_expediente_sem_exclusao

BEFORE DELETE em `ins_dias_sem_expediente`.

### Gatilho ate_ciclos_encerrado_nao_muda

BEFORE UPDATE em `ate_ciclos`.

### Gatilho ate_ciclos_inicio_nao_muda

BEFORE UPDATE em `ate_ciclos`.

### Gatilho ate_ciclos_sem_exclusao

BEFORE DELETE em `ate_ciclos`.

### Gatilho ate_pausas_so_fecha

BEFORE UPDATE em `ate_pausas`.

### Gatilho ate_pausas_sem_exclusao

BEFORE DELETE em `ate_pausas`.

### Gatilho ate_previsoes_sem_alteracao

BEFORE UPDATE em `ate_previsoes`.

### Gatilho ate_previsoes_sem_exclusao

BEFORE DELETE em `ate_previsoes`.

### Gatilho ate_cobrancas_sem_alteracao

BEFORE UPDATE em `ate_cobrancas`.

### Gatilho ate_cobrancas_sem_exclusao

BEFORE DELETE em `ate_cobrancas`.

### Gatilho ate_prazos_historico_sem_alteracao

BEFORE UPDATE em `ate_prazos_historico`.

### Gatilho ate_prazos_historico_sem_exclusao

BEFORE DELETE em `ate_prazos_historico`.

### Gatilho ate_avaliacoes_sem_alteracao

BEFORE UPDATE em `ate_avaliacoes`.

### Gatilho ate_avaliacoes_sem_exclusao

BEFORE DELETE em `ate_avaliacoes`.

### Gatilho ate_avisos_setor_sem_alteracao

BEFORE UPDATE em `ate_avisos_setor`.

### Gatilho ate_avisos_setor_sem_exclusao

BEFORE DELETE em `ate_avisos_setor`.

### Gatilho ate_resumos_sem_alteracao

BEFORE UPDATE em `ate_resumos`.

### Gatilho ate_resumos_sem_exclusao

BEFORE DELETE em `ate_resumos`.

### Gatilho cha_entradas_sem_alteracao

BEFORE UPDATE em `cha_entradas`.

### Gatilho cha_entradas_sem_exclusao

BEFORE DELETE em `cha_entradas`.

### Gatilho cha_sequencias_protocolo_so_cresce

BEFORE UPDATE em `cha_sequencias_protocolo`.

### Gatilho cha_sequencias_protocolo_sem_exclusao

BEFORE DELETE em `cha_sequencias_protocolo`.

### Gatilho cha_assuntos_sem_exclusao

BEFORE DELETE em `cha_assuntos`.

### Gatilho cha_assunto_pessoas_sem_exclusao

BEFORE DELETE em `cha_assunto_pessoas`.

### Gatilho cha_chamados_entrada_nao_muda

BEFORE UPDATE em `cha_chamados`.

### Gatilho cha_chamados_sem_exclusao

BEFORE DELETE em `cha_chamados`.

### Gatilho cha_mensagens_sem_alteracao

BEFORE UPDATE em `cha_mensagens`.

### Gatilho cha_mensagens_sem_exclusao

BEFORE DELETE em `cha_mensagens`.

### Gatilho cha_mensagem_documentos_sem_alteracao

BEFORE UPDATE em `cha_mensagem_documentos`.

### Gatilho cha_mensagem_documentos_sem_exclusao

BEFORE DELETE em `cha_mensagem_documentos`.

### Gatilho cha_internos_documentos_sem_alteracao

BEFORE UPDATE em `cha_internos_documentos`.

### Gatilho cha_internos_documentos_sem_exclusao

BEFORE DELETE em `cha_internos_documentos`.

### Gatilho cha_notas_internas_sem_alteracao

BEFORE UPDATE em `cha_notas_internas`.

### Gatilho cha_notas_internas_sem_exclusao

BEFORE DELETE em `cha_notas_internas`.

### Gatilho cha_eventos_sem_alteracao

BEFORE UPDATE em `cha_eventos`.

### Gatilho cha_eventos_sem_exclusao

BEFORE DELETE em `cha_eventos`.

### Gatilho cha_classificacoes_sem_alteracao

BEFORE UPDATE em `cha_classificacoes`.

### Gatilho cha_classificacoes_sem_exclusao

BEFORE DELETE em `cha_classificacoes`.

### Gatilho cha_notificacoes_sem_alteracao

BEFORE UPDATE em `cha_notificacoes`.

### Gatilho cha_notificacoes_sem_exclusao

BEFORE DELETE em `cha_notificacoes`.

### Gatilho cha_pastas_sem_alteracao

BEFORE UPDATE em `cha_pastas`.

### Gatilho cha_pastas_sem_exclusao

BEFORE DELETE em `cha_pastas`.

### Gatilho cha_prontas_sem_exclusao

BEFORE DELETE em `cha_prontas`.

### Gatilho cha_mensagem_prontas_sem_alteracao

BEFORE UPDATE em `cha_mensagem_prontas`.

### Gatilho cha_mensagem_prontas_sem_exclusao

BEFORE DELETE em `cha_mensagem_prontas`.

### Gatilho cha_verificacoes_sem_alteracao

BEFORE UPDATE em `cha_verificacoes`.

### Gatilho cha_verificacoes_sem_exclusao

BEFORE DELETE em `cha_verificacoes`.
