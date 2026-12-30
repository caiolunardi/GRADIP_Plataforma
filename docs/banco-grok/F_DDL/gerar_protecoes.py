#!/usr/bin/env python3
"""Gera 20_protecoes.sql a partir dos arquivos DDL 0x/1x.

Regras geradas (INV-04, INV-05, INV-10):
  * APPEND_ONLY: UPDATE e DELETE proibidos.
  * SEM_DELETE: toda tabela de negócio não listada em DELETE_PERMITIDO.
  * VERSAO: tabela com coluna `versao` exige NEW.versao = OLD.versao + 1 em todo UPDATE.
  * Restrições específicas de UPDATE (pes_identificador, int_tentativa, aud_dicionario_evento).
"""
import glob, re, os
AQUI = os.path.dirname(os.path.abspath(__file__))
APPEND_ONLY = ["sol_historico_estado", "sol_versao", "sol_comentario", "sol_item_disciplina",
               "col_historico_etapa", "col_decisao_cadastro", "aud_evento", "aud_alteracao", "aud_selo",
               "reg_analise_historico", "aca_importacao_alteracao", "mig_linha_origem"]
DELETE_PERMITIDO = {"sys_idempotencia",              # expurgo por expira_em
                    "grd_oferta_docente",            # edição da grade (imutável após publicação: trigger abaixo)
                    "grd_horario",                   # idem (trigger específico em 09_grd.sql)
                    "reg_grupo", "reg_requisito_numerico", "reg_regra_disciplina",  # só em RASCUNHO (05_reg.sql)
                    "aca_oferta_curricular", "aca_requisito",  # só via importação ativada (registrada em aca_importacao_alteracao)
                    "sol_habilitacao_pedida"}        # parte do conteúdo versionado; alteração auditada
tabelas, com_versao = [], set()
for f in sorted(glob.glob(os.path.join(AQUI, "[01][0-9]_*.sql"))):
    sql = open(f, encoding="utf-8").read()
    for m in re.finditer(r"CREATE TABLE (\w+) \((.*?)\n\);", sql, re.S):
        tabelas.append(m.group(1))
        if re.search(r"^\s+versao\s+INTEGER", m.group(2), re.M):
            com_versao.add(m.group(1))
out = ["-- GERADO por gerar_protecoes.py — não editar à mão.",
       f"-- Tabelas: {len(tabelas)}; append-only: {len(APPEND_ONLY)}; com versão: {len(com_versao)}.", ""]
for t in tabelas:
    if t in APPEND_ONLY:
        out += [f"CREATE TRIGGER trg_{t}_sem_update BEFORE UPDATE ON {t} BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;",
                f"CREATE TRIGGER trg_{t}_sem_delete BEFORE DELETE ON {t} BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;"]
    elif t not in DELETE_PERMITIDO:
        out.append(f"CREATE TRIGGER trg_{t}_sem_delete BEFORE DELETE ON {t} BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;")
    if t in com_versao and t not in APPEND_ONLY:
        out.append(f"CREATE TRIGGER trg_{t}_versao BEFORE UPDATE ON {t} WHEN NEW.versao IS NOT OLD.versao + 1 "
                   f"BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;")
out += ["",
 "-- pes_identificador: tipo/valor/pessoa imutáveis; encerramento uma única vez",
 "CREATE TRIGGER trg_pes_identificador_imutavel BEFORE UPDATE ON pes_identificador",
 "WHEN NEW.tipo IS NOT OLD.tipo OR NEW.valor_normalizado IS NOT OLD.valor_normalizado OR NEW.pessoa_id IS NOT OLD.pessoa_id",
 "  OR NEW.valido_desde IS NOT OLD.valido_desde OR (OLD.valido_ate IS NOT NULL AND NEW.valido_ate IS NOT OLD.valido_ate)",
 "BEGIN SELECT RAISE(ABORT, 'CAMPO_IMUTAVEL'); END;",
 "-- int_tentativa: só fecha uma vez",
 "CREATE TRIGGER trg_int_tentativa_fecha_uma_vez BEFORE UPDATE ON int_tentativa",
 "WHEN OLD.terminado_em IS NOT NULL OR NEW.job_id IS NOT OLD.job_id OR NEW.numero IS NOT OLD.numero",
 "BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;",
 "-- aud_dicionario_evento: código e categoria nunca mudam (AUD-04)",
 "CREATE TRIGGER trg_aud_dicionario_imutavel BEFORE UPDATE ON aud_dicionario_evento",
 "WHEN NEW.codigo IS NOT OLD.codigo OR NEW.categoria IS NOT OLD.categoria",
 "BEGIN SELECT RAISE(ABORT, 'CAMPO_IMUTAVEL'); END;",
 "-- grd_oferta_docente: imutável após publicação",
 "CREATE TRIGGER trg_grd_oferta_docente_imutavel_i BEFORE INSERT ON grd_oferta_docente",
 "WHEN (SELECT g.situacao FROM grd_oferta o JOIN grd_grade g ON g.id = o.grade_id WHERE o.id = NEW.oferta_id) IN ('PUBLICADA','ENCERRADA')",
 "BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;",
 "CREATE TRIGGER trg_grd_oferta_docente_imutavel_d BEFORE DELETE ON grd_oferta_docente",
 "WHEN (SELECT g.situacao FROM grd_oferta o JOIN grd_grade g ON g.id = o.grade_id WHERE o.id = OLD.oferta_id) IN ('PUBLICADA','ENCERRADA')",
 "BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;",
 "-- sol_habilitacao_pedida: só enquanto a solicitação está no estado inicial",
 "CREATE TRIGGER trg_sol_habilitacao_pedida_d BEFORE DELETE ON sol_habilitacao_pedida",
 "WHEN (SELECT s.estado_codigo FROM sol_solicitacao s WHERE s.id = OLD.solicitacao_id) IS NOT",
 "     (SELECT t.estado_inicial FROM sol_solicitacao s JOIN sol_tipo t ON t.codigo = s.tipo_codigo WHERE s.id = OLD.solicitacao_id)",
 "BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;", ""]
open(os.path.join(AQUI, "20_protecoes.sql"), "w", encoding="utf-8").write("\n".join(out))
print(f"tabelas={len(tabelas)} append_only={len(APPEND_ONLY)} com_versao={len(com_versao)} delete_permitido={len(DELETE_PERMITIDO)}")
