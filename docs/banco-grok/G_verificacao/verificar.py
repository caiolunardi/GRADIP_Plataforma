#!/usr/bin/env python3
"""Verificações da Fase 6 — executar: python3 verificar.py  (gera saida_verificacao.txt e resultado.json)
Somente dados sintéticos; SQLite local (dialeto D1). Nenhum recurso de nuvem."""
import sys, os, json, time, threading, csv, sqlite3, statistics, platform, traceback
from lib import criar_banco, conectar, batch, agora, novo_id, sha256, canon, ErroBanco, contagem_linhas, hash_esquema, AQUI
from dados_sinteticos import semear, T0
import servico as S

RES = []; SAIDA = []
def log(s=""): print(s); SAIDA.append(s)
def caso(cid, cat, desc):
    def deco(fn):
        def run():
            t = time.perf_counter()
            try:
                det = fn(); ok = True
            except AssertionError as e:
                ok, det = False, f"ASSERT: {e}"
            except Exception as e:
                ok, det = False, f"EXCECAO: {type(e).__name__}: {e}\n{traceback.format_exc(limit=3)}"
            ms = (time.perf_counter() - t) * 1000
            RES.append({"id": cid, "categoria": cat, "descricao": desc, "ok": ok, "detalhe": det, "ms": round(ms, 1)})
            log(f"[{'PASS' if ok else 'FAIL'}] {cid} ({cat}) {desc}" + (f" — {det}" if det else ""))
        run.cid = cid; REG.append(run); return run
    return deco
REG = []

def espera(codigo, fn, *a, **k):
    try:
        fn(*a, **k)
    except ErroBanco as e:
        assert e.codigo == codigo, f"esperado {codigo}, obtido {e.codigo}"
        return e.codigo
    except sqlite3.Error as e:
        cod = str(e).split()[0] if str(e).split()[0] in ("UNIQUE", "CHECK", "FOREIGN", "NOT") else str(e)
        assert cod == codigo, f"esperado {codigo}, obtido {e}"
        return cod
    raise AssertionError(f"esperado erro {codigo}, mas não houve erro")

def ex(c, sql, p=()):
    return batch(c, [(sql, p)])

def novo():
    c = criar_banco(); ids = semear(c); return c, ids

def sub_exc(c, ids, aluno_idx=0, chave=None, itens=None, confirmado=False):
    itens = itens if itens is not None else [{"disciplina_id": ids["disciplinas"][0], "turma": "T1"}]
    return S.submeter(c, ids["alunos"][aluno_idx], "EXCLUSAO_DISCIPLINAS", "2027-1", {"obs": "sintético"}, chave or ("k-" + novo_id()),
                      itens=itens, detalhe=("sol_det_exclusao", {"ano_ingresso": 2024, "concluira_no_semestre": 0, "observacoes": None}), confirmado=confirmado)

# ============================ INTEGRIDADE ============================
@caso("V-INT-01", "integridade", "DDL completo carrega e PRAGMA foreign_key_check/integrity_check limpos")
def _():
    c, ids = novo()
    assert c.execute("PRAGMA foreign_key_check").fetchall() == []
    assert c.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
    n = {t: c.execute(f"SELECT count(*) FROM sqlite_master WHERE type='{t}' AND name NOT LIKE 'sqlite_%'").fetchone()[0] for t in ("table", "trigger", "view", "index")}
    return f"objetos={n}"

@caso("V-INT-02", "integridade", "nº USP não numérico é recusado (CHECK)")
def _():
    c, ids = novo()
    return espera("CHECK", ex, c, "INSERT INTO pes_identificador (id, pessoa_id, tipo, valor_normalizado, origem, valido_desde, criado_em) VALUES (?,?,'NUSP','12A45','MANUAL',?,?)",
                  (novo_id(), ids["alunos"][0], T0, T0))

@caso("V-INT-03", "integridade", "e-mail com maiúsculas é recusado (normalização obrigatória)")
def _():
    c, ids = novo()
    return espera("CHECK", ex, c, "INSERT INTO pes_identificador (id, pessoa_id, tipo, valor_normalizado, origem, valido_desde, criado_em) VALUES (?,?,'EMAIL_SECUNDARIO','Fulano@Exemplo.invalid','MANUAL',?,?)",
                  (novo_id(), ids["alunos"][0], T0, T0))

@caso("V-INT-04", "integridade", "identificador vigente duplicado (mesmo nº USP em 2 pessoas) é recusado — corrige PES-02")
def _():
    c, ids = novo()
    return espera("UNIQUE", ex, c, "INSERT INTO pes_identificador (id, pessoa_id, tipo, valor_normalizado, origem, valido_desde, criado_em) VALUES (?,?,'NUSP','9900001','MANUAL',?,?)",
                  (novo_id(), ids["alunos"][1], T0, T0))

@caso("V-INT-05", "integridade", "identificador encerrado libera o valor para nova vigência (troca de e-mail com histórico)")
def _():
    c, ids = novo()
    iid = c.execute("SELECT id FROM pes_identificador WHERE valor_normalizado='aluno0001@exemplo.invalid'").fetchone()[0]
    batch(c, [("UPDATE pes_identificador SET valido_ate=?, encerrado_por=?, motivo_encerramento='troca sintética' WHERE id=?", (agora(), ids["admin"], iid)),
              ("INSERT INTO pes_identificador (id, pessoa_id, tipo, valor_normalizado, uso_login, origem, valido_desde, criado_em) VALUES (?,?,'EMAIL_USP','aluno0001@exemplo.invalid',1,'DECISAO_CADASTRO',?,?)",
               (novo_id(), ids["alunos"][1], agora(), agora()))])
    n = c.execute("SELECT count(*) FROM pes_identificador WHERE valor_normalizado='aluno0001@exemplo.invalid'").fetchone()[0]
    assert n == 2; return "2 linhas (1 encerrada + 1 vigente)"

@caso("V-INT-06", "integridade", "janela com fecha_em <= abre_em é recusada; janelas sobrepostas do mesmo tipo são recusadas")
def _():
    c, ids = novo()
    a = espera("CHECK", ex, c, "INSERT INTO per_janela (id,tipo_codigo,semestre_id,finalidade,abre_em,fecha_em,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?)",
               (novo_id(), "TRANCAMENTO_TOTAL", "2027-2", "SUBMISSAO", "2031-08-10T00:00:00.000Z", "2031-08-01T00:00:00.000Z", T0, T0))
    ex(c, "INSERT INTO per_janela (id,tipo_codigo,semestre_id,finalidade,abre_em,fecha_em,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?)",
       (novo_id(), "TRANCAMENTO_TOTAL", "2027-2", "SUBMISSAO", "2031-08-01T00:00:00.000Z", "2031-08-10T00:00:00.000Z", T0, T0))
    b = espera("JANELA_SOBREPOSTA", ex, c, "INSERT INTO per_janela (id,tipo_codigo,semestre_id,finalidade,abre_em,fecha_em,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?)",
               (novo_id(), "TRANCAMENTO_TOTAL", "2027-2", "SUBMISSAO", "2031-08-05T00:00:00.000Z", "2031-08-15T00:00:00.000Z", T0, T0))
    return f"{a}, {b}"

@caso("V-INT-07", "integridade", "código de disciplina único entre não substituídas; substituída libera o código")
def _():
    c, ids = novo()
    e = espera("UNIQUE", ex, c, "INSERT INTO aca_disciplina (id,codigo,nome,universo,situacao,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?)",
               (novo_id(), "SNT0001", "Dup", "IP", "ATIVA", T0, T0))
    nova = novo_id()
    batch(c, [("INSERT INTO aca_disciplina (id,codigo,nome,universo,situacao,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?)", (nova, "SNT9001", "Nova", "IP", "ATIVA", T0, T0)),
              ("UPDATE aca_disciplina SET situacao='SUBSTITUIDA', substituida_por_id=?, versao=versao+1 WHERE codigo='SNT0001'", (nova,)),
              ("INSERT INTO aca_disciplina (id,codigo,nome,universo,situacao,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?)", (novo_id(), "SNT0001", "Reuso", "IP", "ATIVA", T0, T0))])
    return f"{e}; reuso após substituição OK"

@caso("V-INT-08", "integridade", "semestre com formato inválido e protocolo fora do padrão são recusados")
def _():
    c, ids = novo()
    a = espera("CHECK", ex, c, "INSERT INTO aca_semestre (id, ano, periodo) VALUES ('27/1', 2027, 1)")
    b = espera("CHECK", ex, c, """INSERT INTO sol_solicitacao (id,tipo_codigo,solicitante_id,semestre_id,protocolo,estado_codigo,submetida_em,atualizado_por,criado_em,atualizado_em)
                                VALUES (?,?,?,?,?,?,?,?,?,?)""", (novo_id(), "TRANCAMENTO_TOTAL", ids["alunos"][0], "2027-1", "TTO-27-1", "PENDENTE", T0, ids["alunos"][0], T0, T0))
    return f"{a}, {b}"

@caso("V-INT-09", "integridade", "todos os padrões GLOB/LIKE do DDL cabem no limite de 50 bytes do D1 (o limite é emulado em lib.conectar)")
def _():
    import re, glob as g
    grandes = []
    for f in sorted(g.glob(os.path.join(AQUI, "..", "F_DDL", "*.sql"))) + [os.path.join(AQUI, "..", "J_modulo_ficticio", "reserva_sala_estudo.sql")]:
        for m in re.finditer(r"(GLOB|LIKE)\s+'([^']*)'", open(f, encoding="utf-8").read()):
            if len(m.group(2).encode()) > 50: grandes.append((os.path.basename(f), m.group(2)))
    c = conectar()
    e = espera("LIKE or GLOB pattern too complex", lambda: c.execute("SELECT 'x' GLOB '[A-Z]*-[0-9][0-9][0-9][0-9][12]-[0-9][0-9][0-9][0-9][0-9]'").fetchall())
    assert grandes == [], grandes
    return f"padrões > 50 bytes: 0; padrão antigo do protocolo (57 bytes) reproduz o erro do D1: '{e}'"

# ============================ RELACIONAMENTOS ============================
@caso("V-REL-01", "relacionamentos", "estado de outro tipo é recusado (FK composta tipo×estado, INV-02)")
def _():
    c, ids = novo()
    return espera("FOREIGN", ex, c, """INSERT INTO sol_solicitacao (id,tipo_codigo,solicitante_id,semestre_id,protocolo,estado_codigo,submetida_em,origem,atualizado_por,criado_em,atualizado_em)
                VALUES (?,?,?,?,?,?,?,'MIGRACAO',?,?,?)""", (novo_id(), "TRANCAMENTO_TOTAL", ids["alunos"][0], "2027-1", "TTO-20271-00999", "RECEBIDO", T0, ids["alunos"][0], T0, T0))

@caso("V-REL-02", "relacionamentos", "solicitante inexistente é recusado (FK)")
def _():
    c, ids = novo()
    return espera("FOREIGN", ex, c, """INSERT INTO sol_solicitacao (id,tipo_codigo,solicitante_id,semestre_id,protocolo,estado_codigo,submetida_em,atualizado_por,criado_em,atualizado_em)
                VALUES (?,?,?,?,?,?,?,?,?,?)""", (novo_id(), "TRANCAMENTO_TOTAL", novo_id(), "2027-1", "TTO-20271-00998", "PENDENTE", T0, ids["admin"], T0, T0))

@caso("V-REL-03", "relacionamentos", "fluxo completo: pedido com 3 disciplinas, histórico automático, visão de pendências")
def _():
    c, ids = novo()
    r = sub_exc(c, ids, itens=[{"disciplina_id": d, "turma": "T1"} for d in ids["disciplinas"][:2]] + [{"codigo": "EXT0001", "nome": "Fora do cadastro", "turma": "T9"}])
    n_it = c.execute("SELECT count(*) FROM sol_item_disciplina WHERE solicitacao_id=?", (r["id"],)).fetchone()[0]
    pend = dict(c.execute("SELECT tipo_codigo, pendentes FROM sol_pendencias_por_tipo").fetchall())
    hist = c.execute("SELECT count(*) FROM sol_historico_estado WHERE solicitacao_id=?", (r["id"],)).fetchone()[0]
    assert n_it == 3 and pend["EXCLUSAO_DISCIPLINAS"] == 1 and hist == 1 and r["protocolo"] == "EXC-20271-00001"
    return f"protocolo={r['protocolo']} itens={n_it} historico={hist} pendentes={pend['EXCLUSAO_DISCIPLINAS']}"

@caso("V-REL-04", "relacionamentos", "grade: visão pública filtra prática/não oferecida; visão de conflitos detecta eletiva × obrigatória")
def _():
    c, ids = novo()
    g = novo_id(); d = ids["disciplinas"]
    # d[0] obrigatória sem.1; d[10] eletiva sem.1 (i=11 -> (10)%5+1 = 1); d[1] obrigatória sem.2
    o = [novo_id() for _ in range(4)]
    cmds = [("INSERT INTO grd_grade (id, semestre_id, situacao, criado_em, atualizado_em) VALUES (?,?,?,?,?)", (g, "2027-1", "RASCUNHO", T0, T0))]
    for oid, did, mod, ofe in [(o[0], d[0], "TEORICA", 1), (o[1], d[10], "TEORICA", 1), (o[2], d[1], "PRATICA", 1), (o[3], d[2], "TEORICA", 0)]:
        cmds.append(("INSERT INTO grd_oferta (id,grade_id,disciplina_id,turma,unidade_id,modalidade,sera_oferecida,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?,?)",
                     (oid, g, did, "T1", ids["dep_a"], mod, ofe, T0, T0)))
    cmds += [("INSERT INTO grd_horario (id,oferta_id,dia_semana,inicio,fim) VALUES (?,?,?,?,?)", (novo_id(), o[0], 2, "08:00", "10:00")),
             ("INSERT INTO grd_horario (id,oferta_id,dia_semana,inicio,fim) VALUES (?,?,?,?,?)", (novo_id(), o[1], 2, "09:00", "11:00")),
             ("INSERT INTO grd_horario (id,oferta_id,dia_semana,inicio,fim) VALUES (?,?,?,?,?)", (novo_id(), o[3], 3, "14:00", "16:00"))]
    batch(c, cmds)
    conf = c.execute("SELECT count(*) FROM vw_grade_conflito WHERE grade_id=?", (g,)).fetchone()[0]
    ex(c, "UPDATE grd_grade SET situacao='EM_PREENCHIMENTO', versao=versao+1 WHERE id=?", (g,))
    ex(c, "UPDATE grd_grade SET situacao='EM_REVISAO', versao=versao+1 WHERE id=?", (g,))
    ex(c, "UPDATE grd_grade SET situacao='PUBLICADA', publicada_em=?, versao=versao+1 WHERE id=?", (agora(), g))
    pub = c.execute("SELECT count(*) FROM vw_grade_publica WHERE semestre_id='2027-1'").fetchone()[0]
    assert conf == 1 and pub == 2, (conf, pub)
    return f"conflitos={conf} linhas_publicas={pub}"

# ============================ NEGATIVOS ============================
@caso("V-NEG-01", "negativos", "transição não cadastrada (CONCLUIDO→CANCELADO) é recusada pelo gatilho")
def _():
    c, ids = novo(); r = sub_exc(c, ids); S.transicionar(c, ids["operador"], r["id"], "CONCLUIDO", 1, "k-" + novo_id())
    return espera("TRANSICAO_INVALIDA", ex, c, "UPDATE sol_solicitacao SET estado_codigo='CANCELADO', versao=versao+1 WHERE id=?", (r["id"],))

@caso("V-NEG-02", "negativos", "indeferir sem motivo é recusado (exige_motivo)")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    return espera("MOTIVO_OBRIGATORIO", S.transicionar, c, ids["operador"], r["id"], "INDEFERIDO", 1, "k-" + novo_id())

@caso("V-NEG-03", "negativos", "pedido criado fora do estado inicial do tipo é recusado")
def _():
    c, ids = novo()
    return espera("ESTADO_INICIAL_INVALIDO", ex, c, """INSERT INTO sol_solicitacao (id,tipo_codigo,solicitante_id,semestre_id,protocolo,estado_codigo,submetida_em,atualizado_por,criado_em,atualizado_em)
                VALUES (?,?,?,?,?,?,?,?,?,?)""", (novo_id(), "TRANCAMENTO_TOTAL", ids["alunos"][0], "2027-1", "TTO-20271-00001", "CONCLUIDO", T0, ids["alunos"][0], T0, T0))

@caso("V-NEG-04", "negativos", "7ª disciplina num tipo com limite 6 é recusada; disciplina repetida é recusada")
def _():
    c, ids = novo()
    a = espera("LIMITE_ITENS", sub_exc, c, ids, itens=[{"disciplina_id": d, "turma": "T1"} for d in ids["disciplinas"][:7]])
    b = espera("UNIQUE", sub_exc, c, ids, itens=[{"disciplina_id": ids["disciplinas"][0], "turma": "T1"}, {"disciplina_id": ids["disciplinas"][0], "turma": "T2"}])
    assert c.execute("SELECT count(*) FROM sol_solicitacao").fetchone()[0] == 0
    return f"{a}, {b}; 0 solicitações gravadas"

@caso("V-NEG-05", "negativos", "UPDATE/DELETE em histórico, versão e auditoria são recusados (append-only)")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    out = [espera("APPEND_ONLY", ex, c, "UPDATE sol_historico_estado SET motivo='x'"),
           espera("APPEND_ONLY", ex, c, "DELETE FROM sol_versao"),
           espera("APPEND_ONLY", ex, c, "UPDATE aud_evento SET resultado='ERRO'"),
           espera("APPEND_ONLY", ex, c, "DELETE FROM aud_evento")]
    return ", ".join(out)

@caso("V-NEG-06", "negativos", "DELETE físico de solicitação e de pessoa é recusado (corrige COL-04/REG-03)")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    return ", ".join([espera("EXCLUSAO_FISICA_PROIBIDA", ex, c, "DELETE FROM sol_solicitacao WHERE id=?", (r["id"],)),
                      espera("EXCLUSAO_FISICA_PROIBIDA", ex, c, "DELETE FROM pes_pessoa WHERE id=?", (ids["sem_papel"],))])

@caso("V-NEG-07", "negativos", "UPDATE sem incrementar versao é recusado")
def _():
    c, ids = novo()
    return espera("VERSAO_NAO_INCREMENTADA", ex, c, "UPDATE pes_pessoa SET nome_civil='Outro Nome' WHERE id=?", (ids["alunos"][0],))

@caso("V-NEG-08", "negativos", "ruleset: dois ATIVOS no mesmo currículo recusado; ATIVO imutável; ATIVO→RASCUNHO recusado")
def _():
    c, ids = novo(); r1, r2 = novo_id(), novo_id()
    batch(c, [("INSERT INTO reg_ruleset (id,curriculo_id,revisao,status,criado_em,atualizado_em) VALUES (?,?,1,'RASCUNHO',?,?)", (r1, ids["curriculo"], T0, T0)),
              ("INSERT INTO reg_requisito_numerico (id,ruleset_id,criterio,operador,valor,descricao) VALUES (?,?,'CREDITOS_AULA','>=',200,'sintético')", (novo_id(), r1)),
              ("UPDATE reg_ruleset SET status='ATIVO', ativado_em=?, ativado_por=?, versao=versao+1 WHERE id=?", (T0, ids["admin"], r1)),
              ("INSERT INTO reg_ruleset (id,curriculo_id,revisao,status,criado_em,atualizado_em) VALUES (?,?,2,'RASCUNHO',?,?)", (r2, ids["curriculo"], T0, T0))])
    a = espera("UNIQUE", ex, c, "UPDATE reg_ruleset SET status='ATIVO', ativado_em=?, versao=versao+1 WHERE id=?", (T0, r2))
    b = espera("RULESET_IMUTAVEL", ex, c, "DELETE FROM reg_requisito_numerico WHERE ruleset_id=?", (r1,))
    d = espera("TRANSICAO_INVALIDA", ex, c, "UPDATE reg_ruleset SET status='RASCUNHO', versao=versao+1 WHERE id=?", (r1,))
    # troca correta no mesmo batch: inativa r1 e ativa r2
    batch(c, [("UPDATE reg_ruleset SET status='INATIVO', versao=versao+1 WHERE id=?", (r1,)),
              ("UPDATE reg_ruleset SET status='ATIVO', ativado_em=?, ativado_por=?, versao=versao+1 WHERE id=?", (T0, ids["admin"], r2))])
    return f"{a}, {b}, {d}; troca atômica INATIVO/ATIVO OK"

@caso("V-NEG-09", "negativos", "grade publicada é imutável; prática com horário fixo recusada; submissão ratificada imutável")
def _():
    c, ids = novo(); g, o = novo_id(), novo_id()
    batch(c, [("INSERT INTO grd_grade (id, semestre_id, situacao, publicada_em, criado_em, atualizado_em) VALUES (?,?,?,?,?,?)", (g, "2027-2", "RASCUNHO", None, T0, T0)),
              ("INSERT INTO grd_oferta (id,grade_id,disciplina_id,turma,unidade_id,modalidade,sera_oferecida,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?,?)",
               (o, g, ids["disciplinas"][0], "P1", ids["dep_a"], "PRATICA", 1, T0, T0))])
    a = espera("PRATICA_SEM_HORARIO_FIXO", ex, c, "INSERT INTO grd_horario (id,oferta_id,dia_semana,inicio,fim) VALUES (?,?,1,'08:00','10:00')", (novo_id(), o))
    s = novo_id()
    batch(c, [("UPDATE grd_grade SET situacao='EM_PREENCHIMENTO', versao=versao+1 WHERE id=?", (g,)),
              ("INSERT INTO grd_submissao (id,grade_id,unidade_id,numero,situacao,conteudo_sha256,enviado_por,enviado_em,conferido_por,ratificado_por,ratificado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
               (s, g, ids["dep_a"], 1, "RATIFICADA", "a" * 64, ids["operador"], T0, ids["operador"], ids["admin"], T0)),
              ("UPDATE grd_grade SET situacao='EM_REVISAO', versao=versao+1 WHERE id=?", (g,)),
              ("UPDATE grd_grade SET situacao='PUBLICADA', publicada_em=?, versao=versao+1 WHERE id=?", (T0, g))])
    b = espera("GRADE_IMUTAVEL", ex, c, "UPDATE grd_oferta SET vagas=10, versao=versao+1 WHERE id=?", (o,))
    d = espera("SUBMISSAO_RATIFICADA_IMUTAVEL", ex, c, "UPDATE grd_submissao SET situacao='ENVIADA', versao=versao+1 WHERE id=?", (s,))
    e = espera("TRANSICAO_INVALIDA", ex, c, "UPDATE grd_grade SET situacao='RASCUNHO', versao=versao+1 WHERE id=?", (g,))
    return f"{a}, {b}, {d}, {e}"

@caso("V-NEG-10", "negativos", "documento com mime não permitido ou acima do limite é recusado")
def _():
    c, ids = novo()
    sql = "INSERT INTO doc_arquivo (id,tipo_codigo,nome_arquivo,mime,bytes,sha256,classificacao,situacao,enviado_por,criado_em) VALUES (?,?,?,?,?,?,?,?,?,?)"
    a = espera("DOCUMENTO_INVALIDO", ex, c, sql, (novo_id(), "COLACAO_DOCUMENTO", "x.exe", "application/x-msdownload", 100, "b" * 64, 3, "AGUARDANDO_UPLOAD", ids["alunos"][0], T0))
    b = espera("DOCUMENTO_INVALIDO", ex, c, sql, (novo_id(), "COLACAO_DOCUMENTO", "x.pdf", "application/pdf", 10485761, "b" * 64, 3, "AGUARDANDO_UPLOAD", ids["alunos"][0], T0))
    ex(c, sql, (novo_id(), "COLACAO_DOCUMENTO", "x.pdf", "application/pdf", 10485760, "b" * 64, 3, "AGUARDANDO_UPLOAD", ids["alunos"][0], T0))
    return f"{a}, {b}; 10 MB exatos aceito"

@caso("V-NEG-11", "negativos", "colação: HISTORICO→COLACAO sem decisão humana recusado; devolução sem motivo recusada")
def _():
    c, ids = novo(); col, p = novo_id(), novo_id()
    batch(c, [("INSERT INTO col_colacao (id, semestre_id, situacao, criado_em, atualizado_em) VALUES (?,?,?,?,?)", (col, "2027-1", "ABERTA", T0, T0)),
              ("INSERT INTO col_processo (id,colacao_id,pessoa_id,etapa,atualizado_por,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?)",
               (p, col, ids["alunos"][0], "DADOS_PESSOAIS", ids["operador"], T0, T0)),
              ("UPDATE col_processo SET etapa='HISTORICO', dados_pessoais_ok_em=?, versao=versao+1 WHERE id=?", (T0, p))])
    a = espera("DECISAO_HISTORICO_AUSENTE", ex, c, "UPDATE col_processo SET etapa='COLACAO', versao=versao+1 WHERE id=?", (p,))
    b = espera("MOTIVO_OBRIGATORIO", ex, c, "UPDATE col_processo SET etapa='DADOS_PESSOAIS', versao=versao+1 WHERE id=?", (p,))
    ex(c, "UPDATE col_processo SET etapa='COLACAO', decisao_historico='CUMPRE', versao=versao+1 WHERE id=?", (p,))
    h = c.execute("SELECT count(*) FROM col_historico_etapa WHERE processo_id=?", (p,)).fetchone()[0]
    assert h == 3; return f"{a}, {b}; histórico de etapas={h}"

@caso("V-NEG-12", "negativos", "selo fora de ordem / encadeamento quebrado é recusado")
def _():
    c, ids = novo(); sub_exc(c, ids); S.selar(c)
    ev = c.execute("SELECT id FROM aud_evento").fetchone()[0]
    e2 = novo_id()
    ex(c, "INSERT INTO aud_evento (id,codigo,ator_tipo,entidade_tipo,resultado,correlacao_id,origem,ocorrido_em,criado_em) VALUES (?,?,?,?,?,?,?,?,?)",
       (e2, "AUDITORIA.SELAR", "SISTEMA", "aud_selo", "OK", "c", "CRON", agora(), agora()))
    a = espera("SELO_FORA_DE_ORDEM", ex, c, "INSERT INTO aud_selo (seq,evento_id,hash_anterior,hash,selado_em) VALUES (5,?,?,?,?)", (e2, "0" * 64, "c" * 64, T0))
    b = espera("SELO_FORA_DE_ORDEM", ex, c, "INSERT INTO aud_selo (seq,evento_id,hash_anterior,hash,selado_em) VALUES (2,?,?,?,?)", (e2, "d" * 64, "c" * 64, T0))
    return f"{a}, {b}"

@caso("V-NEG-13", "negativos", "aluno não pode publicar comentário INTERNO; atribuição GLOBAL com escopo é recusada; papel inexistente é recusado")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    a = espera("CHECK", ex, c, "INSERT INTO sol_comentario (id,solicitacao_id,autor_id,autor_tipo,visibilidade,texto,criado_em) VALUES (?,?,?,?,?,?,?)",
               (novo_id(), r["id"], ids["alunos"][0], "ALUNO", "INTERNO", "x", T0))
    b = espera("CHECK", ex, c, "INSERT INTO ace_atribuicao (id,pessoa_id,papel_codigo,escopo_tipo,escopo_ref,valido_desde,motivo,concedido_em) VALUES (?,?,?,?,?,?,?,?)",
               (novo_id(), ids["sem_papel"], "EQUIPE_LEITOR", "GLOBAL", "x", T0, "teste", T0))
    d = espera("FOREIGN", ex, c, "INSERT INTO ace_atribuicao (id,pessoa_id,papel_codigo,escopo_tipo,valido_desde,motivo,concedido_em) VALUES (?,?,?,?,?,?,?)",
               (novo_id(), ids["sem_papel"], "PERFIL_DESCONHECIDO", "GLOBAL", T0, "teste", T0))
    return f"{a}, {b}, {d}"

@caso("V-NEG-14", "negativos", "campos de identidade do pedido e do identificador são imutáveis")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    a = espera("CAMPO_IMUTAVEL", ex, c, "UPDATE sol_solicitacao SET solicitante_id=?, versao=versao+1 WHERE id=?", (ids["alunos"][1], r["id"]))
    b = espera("CAMPO_IMUTAVEL", ex, c, "UPDATE pes_identificador SET valor_normalizado='9999999' WHERE tipo='NUSP' AND valor_normalizado='9900001'")
    return f"{a}, {b}"

@caso("V-NEG-15", "negativos", "transição inválida de job (CONCLUIDO→EM_EXECUCAO) é recusada")
def _():
    c, ids = novo(); sub_exc(c, ids)
    j = S.reservar_jobs(c, "exec-1")[0]; S.concluir_job(c, "exec-1", j, {"ok": True}, ids["executor"])
    return espera("TRANSICAO_INVALIDA", ex, c, "UPDATE int_job SET estado='EM_EXECUCAO', lease_dono='x', lease_ate=?, versao=versao+1 WHERE id=?", (agora(60), j))

# ============================ ATOMICIDADE / ROLLBACK ============================
@caso("V-ATO-01", "rollback", "falha na auditoria (código inexistente) desfaz a transição inteira — corrige AUD-02")
def _():
    c, ids = novo(); r = sub_exc(c, ids); antes = contagem_linhas(c)
    e = espera("FOREIGN", S.transicionar, c, ids["operador"], r["id"], "CONCLUIDO", 1, "k-" + novo_id(), falhar_auditoria=True)
    depois = contagem_linhas(c)
    est = c.execute("SELECT estado_codigo, versao FROM sol_solicitacao WHERE id=?", (r["id"],)).fetchone()
    assert antes == depois and est == ("PENDENTE", 1), (est,)
    return f"{e}; estado={est}; contagem de linhas idêntica em {len(antes)} tabelas"

@caso("V-ATO-02", "rollback", "asserção de janela fechada aborta submissão sem resíduo (nem seq de protocolo, nem job, nem idempotência)")
def _():
    c, ids = novo()
    ex(c, "UPDATE per_janela SET ativa=0, versao=versao+1 WHERE tipo_codigo='TRANCAMENTO_TOTAL'")
    antes = contagem_linhas(c)
    e = espera("JANELA_FECHADA", S.submeter, c, ids["alunos"][0], "TRANCAMENTO_TOTAL", "2027-1", {}, "k-" + novo_id(),
               detalhe=("sol_det_trancamento_total", {"ano_ingresso": 2024, "email_contato_id": None, "justificativa": None}))
    assert contagem_linhas(c) == antes
    return f"{e}; zero linhas novas"

@caso("V-ATO-03", "rollback", "falha no último comando (detalhe inválido) desfaz pedido, versão, itens, evento e job")
def _():
    c, ids = novo(); antes = contagem_linhas(c)
    e = espera("CHECK", S.submeter, c, ids["alunos"][0], "TRANCAMENTO_PARCIAL", "2027-1", {}, "k-" + novo_id(),
               itens=[{"disciplina_id": ids["disciplinas"][0], "turma": "T1"}],
               detalhe=("sol_det_trancamento_parcial", {"creditos_matriculados": 150, "ficara_abaixo_minimo": 0, "concluira_no_semestre": 0, "justificativa": None}))
    assert contagem_linhas(c) == antes
    return f"{e}; zero linhas novas"

@caso("V-ATO-04", "rollback", "sys_assercao nunca persiste linha (visão + INSTEAD OF) e assegura ok=1 sem efeito")
def _():
    c, ids = novo()
    ex(c, "INSERT INTO sys_assercao(ok, codigo) VALUES (1, 'CONFLITO_VERSAO')")
    n = c.execute("SELECT count(*) FROM sys_assercao").fetchone()[0]
    codes = [espera(k, ex, c, "INSERT INTO sys_assercao(ok, codigo) VALUES (0, ?)", (k,)) for k in ("CONFLITO_VERSAO", "JANELA_FECHADA", "NAO_AUTORIZADO", "DUPLICIDADE")]
    g = espera("ASSERCAO_FALHOU", ex, c, "INSERT INTO sys_assercao(ok, codigo) VALUES (0, 'OUTRO')")
    assert n == 0; return f"linhas={n}; códigos propagados: {codes + [g]}"

# ============================ IDEMPOTÊNCIA ============================
@caso("V-IDEM-01", "idempotencia", "repetir submissão com a mesma chave devolve a mesma resposta e não cria 2º pedido")
def _():
    c, ids = novo(); k = "k-" + novo_id()
    r1 = sub_exc(c, ids, chave=k); r2 = sub_exc(c, ids, chave=k)
    n = c.execute("SELECT count(*) FROM sol_solicitacao").fetchone()[0]
    assert r1["id"] == r2["id"] and r1["protocolo"] == r2["protocolo"] and r2["repetida"] and n == 1
    return f"protocolo={r1['protocolo']} repetida={r2['repetida']} pedidos={n}"

@caso("V-IDEM-02", "idempotencia", "mesma chave com corpo diferente é recusada")
def _():
    c, ids = novo(); k = "k-" + novo_id(); sub_exc(c, ids, chave=k)
    return espera("IDEMPOTENCIA_CORPO_DIFERENTE", sub_exc, c, ids, chave=k, itens=[{"disciplina_id": ids["disciplinas"][3], "turma": "T1"}])

@caso("V-IDEM-03", "idempotencia", "job duplicado (tipo, chave) é recusado; concluir job 2x é idempotente")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    e = espera("UNIQUE", ex, c, "INSERT INTO int_job (id,tipo,chave_idempotencia,payload_json,estado,disponivel_em,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?)",
               (novo_id(), "EMAIL_RECIBO", "recibo:" + r["id"], "{}", "PENDENTE", T0, T0, T0))
    j = S.reservar_jobs(c, "exec-1")[0]
    a = S.concluir_job(c, "exec-1", j, {"ok": True}, ids["executor"]); b = S.concluir_job(c, "exec-1", j, {"ok": True}, ids["executor"])
    ev = c.execute("SELECT count(*) FROM aud_evento WHERE codigo='INTEGRACAO.JOB_CONCLUIR'").fetchone()[0]
    assert not a["repetida"] and b["repetida"] and ev == 1
    return f"{e}; 2ª conclusão repetida={b['repetida']}; eventos={ev}"

@caso("V-IDEM-04", "idempotencia", "repetir transição com a mesma chave não altera versão de novo")
def _():
    c, ids = novo(); r = sub_exc(c, ids); k = "k-" + novo_id()
    a = S.transicionar(c, ids["operador"], r["id"], "CONCLUIDO", 1, k); b = S.transicionar(c, ids["operador"], r["id"], "CONCLUIDO", 1, k)
    v = c.execute("SELECT versao FROM sol_solicitacao WHERE id=?", (r["id"],)).fetchone()[0]
    assert v == 2 and b["repetida"]; return f"versao={v} repetida={b['repetida']}"

# ============================ SEGURANÇA / AUTORIZAÇÃO ============================
@caso("V-SEG-01", "seguranca", "sem atribuição = sem acesso (negação por padrão); leitor não trata; operador trata")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    assert not S.pode(c, ids["sem_papel"], "solicitacao.ler")
    a = espera("NAO_AUTORIZADO", S.transicionar, c, ids["leitor"], r["id"], "CONCLUIDO", 1, "k-" + novo_id())
    b = espera("NAO_AUTORIZADO", S.transicionar, c, ids["sem_papel"], r["id"], "CONCLUIDO", 1, "k-" + novo_id())
    S.transicionar(c, ids["operador"], r["id"], "CONCLUIDO", 1, "k-" + novo_id())
    return f"sem_papel: pode()=False; leitor: {a}; sem_papel: {b}; operador: OK"

@caso("V-SEG-02", "seguranca", "escopo por tipo: operador de EXCLUSAO não trata TRANCAMENTO_TOTAL")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    rt = S.submeter(c, ids["alunos"][1], "TRANCAMENTO_TOTAL", "2027-1", {}, "k-" + novo_id(), detalhe=("sol_det_trancamento_total", {"ano_ingresso": 2024, "email_contato_id": None, "justificativa": None}))
    S.transicionar(c, ids["operador_exc"], r["id"], "CONCLUIDO", 1, "k-" + novo_id())
    return espera("NAO_AUTORIZADO", S.transicionar, c, ids["operador_exc"], rt["id"], "CONCLUIDO", 1, "k-" + novo_id())

@caso("V-SEG-03", "seguranca", "revogação tem efeito imediato na próxima requisição (autorização dentro do batch)")
def _():
    c, ids = novo(); r = sub_exc(c, ids)
    ex(c, "UPDATE ace_atribuicao SET revogado_em=?, revogado_por=?, versao=versao+1 WHERE id=?", (agora(), ids["admin"], ids["atrib_operador_exc"]))
    return espera("NAO_AUTORIZADO", S.transicionar, c, ids["operador_exc"], r["id"], "CONCLUIDO", 1, "k-" + novo_id())

@caso("V-SEG-04", "seguranca", "aluno só cancela o próprio pedido (permissão *_propria exige titularidade)")
def _():
    c, ids = novo(); r = sub_exc(c, ids, aluno_idx=0)
    a = espera("NAO_AUTORIZADO", S.transicionar, c, ids["alunos"][1], r["id"], "CANCELADO", 1, "k-" + novo_id())
    S.transicionar(c, ids["alunos"][0], r["id"], "CANCELADO", 1, "k-" + novo_id())
    return f"outro aluno: {a}; titular: OK"

@caso("V-SEG-05", "seguranca", "atribuição expirada não concede acesso")
def _():
    c, ids = novo()
    aid = novo_id()
    ex(c, "INSERT INTO ace_atribuicao (id,pessoa_id,papel_codigo,escopo_tipo,valido_desde,valido_ate,motivo,concedido_por,concedido_em) VALUES (?,?,?,?,?,?,?,?,?)",
       (aid, ids["sem_papel"], "EQUIPE_LEITOR", "GLOBAL", "2026-01-01T00:00:00.000Z", "2026-02-01T00:00:00.000Z", "temporária", ids["admin"], T0))
    assert not S.pode(c, ids["sem_papel"], "solicitacao.ler")
    assert S.pode(c, ids["sem_papel"], "solicitacao.ler", quando="2026-01-15T00:00:00.000Z")
    return "fora da vigência=False; dentro=True"

@caso("V-SEG-06", "seguranca", "política CONFIRMAR: 2º pedido pendente exige confirmação explícita")
def _():
    c, ids = novo(); sub_exc(c, ids)
    a = espera("DUPLICIDADE", sub_exc, c, ids)
    sub_exc(c, ids, confirmado=True)
    return f"sem confirmação: {a}; com confirmação: OK"

# ============================ AUDITORIA ============================
@caso("V-AUD-01", "auditoria", "toda mudança de negócio do serviço gera evento no mesmo batch (INV-09)")
def _():
    c, ids = novo()
    rs = [sub_exc(c, ids, aluno_idx=i) for i in range(10)]
    for r in rs[:5]: S.transicionar(c, ids["operador"], r["id"], "CONCLUIDO", 1, "k-" + novo_id())
    sem_ev = c.execute("""SELECT count(*) FROM sol_historico_estado h WHERE NOT EXISTS (SELECT 1 FROM aud_evento e WHERE e.entidade_id = h.solicitacao_id
                          AND e.codigo IN ('SOLICITACAO.CRIAR','SOLICITACAO.TRANSICIONAR'))""").fetchone()[0]
    nev = c.execute("SELECT count(*) FROM aud_evento").fetchone()[0]; nh = c.execute("SELECT count(*) FROM sol_historico_estado").fetchone()[0]
    assert sem_ev == 0 and nev == nh == 15; return f"históricos={nh} eventos={nev} órfãos=0"

@caso("V-AUD-02", "auditoria", "selagem assíncrona encadeia todos os eventos; verificação recalcula sem divergência")
def _():
    c, ids = novo()
    for i in range(20): sub_exc(c, ids, aluno_idx=i)
    n1 = S.selar(c, limite=7); n2 = S.selar(c)
    pend = c.execute("SELECT count(*) FROM aud_evento e LEFT JOIN aud_selo s ON s.evento_id=e.id WHERE s.seq IS NULL").fetchone()[0]
    prob = S.verificar_cadeia(c)
    assert n1 + n2 == 20 and pend == 0 and prob == []; return f"selados={n1}+{n2} pendentes={pend} divergências={prob}"

@caso("V-AUD-03", "auditoria", "adulteração fora do banco (gatilho removido numa cópia) é detectada pela verificação da cadeia")
def _():
    c, ids = novo()
    for i in range(5): sub_exc(c, ids, aluno_idx=i)
    S.selar(c)
    c.execute("DROP TRIGGER trg_aud_evento_sem_update")   # simula acesso privilegiado indevido
    c.execute("UPDATE aud_evento SET resultado='NEGADO' WHERE id=(SELECT evento_id FROM aud_selo WHERE seq=3)")
    prob = S.verificar_cadeia(c)
    assert prob == [3]; return f"selos divergentes={prob}"

# ============================ CONCORRÊNCIA ============================
def _arquivo(nome):
    p = os.path.join("/tmp", f"gradip_grok_{nome}.db"); c = criar_banco(p); ids = semear(c, n_alunos=400); c.close(); return p, ids

@caso("V-CONC-01", "concorrencia", "duas sessões com a mesma versão: exatamente uma vence, a outra recebe CONFLITO_VERSAO")
def _():
    p, ids = _arquivo("conc1"); c0 = conectar(p); r = sub_exc(c0, ids)
    c1, c2 = conectar(p), conectar(p); res = []
    def tenta(cx, para, motivo):
        try: S.transicionar(cx, ids["operador"], r["id"], para, 1, "k-" + novo_id(), motivo=motivo); res.append("OK")
        except ErroBanco as e: res.append(e.codigo)
    ts = [threading.Thread(target=tenta, args=(c1, "CONCLUIDO", None)), threading.Thread(target=tenta, args=(c2, "INDEFERIDO", "motivo sintético"))]
    [t.start() for t in ts]; [t.join() for t in ts]
    assert sorted(res) == ["CONFLITO_VERSAO", "OK"], res
    v = c0.execute("SELECT versao FROM sol_solicitacao WHERE id=?", (r["id"],)).fetchone()[0]
    assert v == 2; return f"resultados={sorted(res)} versao_final={v}"

@caso("V-CONC-02", "concorrencia", "8 threads × 50 submissões: protocolos únicos e contíguos 1..400")
def _():
    p, ids = _arquivo("conc2"); erros = []
    def worker(k):
        cx = conectar(p)
        for i in range(50):
            idx = k * 50 + i
            try: S.submeter(cx, ids["alunos"][idx], "TRANCAMENTO_TOTAL", "2027-1", {"i": idx}, f"k-{k}-{i}-{novo_id()}",
                            detalhe=("sol_det_trancamento_total", {"ano_ingresso": 2024, "email_contato_id": None, "justificativa": None}))
            except Exception as e: erros.append(repr(e))
    t0 = time.perf_counter(); ts = [threading.Thread(target=worker, args=(k,)) for k in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
    dt = time.perf_counter() - t0
    c = conectar(p)
    nums = sorted(int(x[0][-5:]) for x in c.execute("SELECT protocolo FROM sol_solicitacao WHERE tipo_codigo='TRANCAMENTO_TOTAL'"))
    ult = c.execute("SELECT ultimo FROM sol_protocolo_seq WHERE tipo_codigo='TRANCAMENTO_TOTAL'").fetchone()[0]
    assert not erros and nums == list(range(1, 401)) and ult == 400, (erros[:3], len(nums), ult)
    return f"pedidos={len(nums)} contíguos=1..{nums[-1]} seq={ult} erros=0 tempo={dt:.2f}s"

@caso("V-CONC-03", "concorrencia", "4 executores disputando 200 jobs: cada job reservado exatamente uma vez")
def _():
    p, ids = _arquivo("conc3"); c = conectar(p)
    for i in range(200): sub_exc(c, ids, aluno_idx=i)
    pegos = []; lk = threading.Lock()
    def worker(nome):
        cx = conectar(p)
        while True:
            js = S.reservar_jobs(cx, nome, maximo=5)
            if not js:
                if cx.execute("SELECT count(*) FROM int_job WHERE estado='PENDENTE'").fetchone()[0] == 0: break
                continue
            with lk: pegos.extend(js)
            for j in js: S.concluir_job(cx, nome, j, {"ok": True}, ids["executor"])
    ts = [threading.Thread(target=worker, args=(f"exec-{k}",)) for k in range(4)]; [t.start() for t in ts]; [t.join() for t in ts]
    dup = len(pegos) - len(set(pegos))
    tent = c.execute("SELECT max(n) FROM (SELECT count(*) n FROM int_tentativa GROUP BY job_id)").fetchone()[0]
    conc = c.execute("SELECT count(*) FROM int_job WHERE estado='CONCLUIDO'").fetchone()[0]
    assert dup == 0 and len(pegos) == 200 and tent == 1 and conc == 200
    return f"reservas={len(pegos)} duplicadas={dup} tentativas_max_por_job={tent} concluidos={conc}"

# ============================ EXTENSIBILIDADE ============================
@caso("V-EXT-01", "extensibilidade", "módulo fictício 'Reserva de Sala de Estudo' entra sem alterar nenhum objeto do núcleo")
def _():
    c, ids = novo()
    h0, nomes = hash_esquema(c)
    c.executescript(open(os.path.join(AQUI, "..", "J_modulo_ficticio", "reserva_sala_estudo.sql"), encoding="utf-8").read())
    h1, _ = hash_esquema(c, nomes); _, todos = hash_esquema(c)
    novos = sorted(todos - nomes)
    # ciclo de vida completo do novo tipo, com o MESMO serviço genérico
    gestor = ids["sem_papel"]
    ex(c, "INSERT INTO ace_atribuicao (id,pessoa_id,papel_codigo,escopo_tipo,valido_desde,motivo,concedido_por,concedido_em) VALUES (?,?,?,?,?,?,?,?)",
       (novo_id(), gestor, "GESTOR_SALAS", "GLOBAL", T0, "fictício", ids["admin"], T0))
    r = S.submeter(c, ids["alunos"][0], "RESERVA_SALA_ESTUDO", "2027-1", {"motivo": "estudo"}, "k-" + novo_id(),
                   detalhe=("sol_det_reserva_sala_estudo", {"sala": "S-01", "inicio_em": "2027-03-01T13:00:00.000Z", "fim_em": "2027-03-01T15:00:00.000Z", "pessoas": 4}))
    d = espera("DUPLICIDADE", S.submeter, c, ids["alunos"][0], "RESERVA_SALA_ESTUDO", "2027-1", {"motivo": "outra"}, "k-" + novo_id(),
               detalhe=("sol_det_reserva_sala_estudo", {"sala": "S-02", "inicio_em": "2027-03-02T13:00:00.000Z", "fim_em": "2027-03-02T15:00:00.000Z", "pessoas": 2}))
    n = espera("NAO_AUTORIZADO", S.transicionar, c, ids["operador"], r["id"], "APROVADA", 1, "k-" + novo_id())
    S.transicionar(c, gestor, r["id"], "APROVADA", 1, "k-" + novo_id())
    est = c.execute("SELECT estado_codigo FROM sol_solicitacao WHERE id=?", (r["id"],)).fetchone()[0]
    assert h0 == h1 and est == "APROVADA" and r["protocolo"].startswith("RSE-")
    return f"hash_núcleo_antes={h0[:16]} depois={h1[:16]} (iguais); objetos novos={novos}; protocolo={r['protocolo']}; BLOQUEAR→{d}; operador→{n}; gestor→APROVADA"

# ============================ MIGRAÇÃO (dry-run com dados fictícios do legado) ============================
@caso("V-MIG-01", "migracao", "importação simulada do CSV FICTÍCIO de Abertura de Habilitações: linhagem por linha, mapa de valores, divergência bloqueante")
def _():
    caminho = os.environ.get("GRADIP_LEGADO", "/workspace/gradip/legacy") + "/docs/sistemas/abertura-habilitacoes/dados-ficticios/respostas-ao-formulario-2.csv"
    if not os.path.exists(caminho):
        return "PULADO: clone do legado ausente"
    c, ids = novo(); lote = novo_id(); t = agora()
    linhas = list(csv.reader(open(caminho, encoding="utf-8")))
    cab, dados = linhas[0], linhas[1:]
    i_sit = cab.index("Situação"); i_nusp = cab.index("Nº USP"); i_nome = cab.index("Nome")
    ex(c, "INSERT INTO mig_lote (id,origem_chave,aba,extracao_sha256,situacao,linhas_lidas,iniciado_por,criado_em) VALUES (?,?,?,?,?,?,?,?)",
       (lote, "ABERTURA_HABILITACOES", "Respostas ao formulário 2", sha256(open(caminho, encoding="utf-8").read()), "CARREGADO", len(dados), ids["admin"], t))
    mapa = {"pendente": "PENDENTE", "": "PENDENTE", "concluído": "CONCLUIDO"}
    for k, v in mapa.items():
        ex(c, "INSERT INTO mig_mapa_valor (id,dominio,valor_legado,valor_novo,aprovado_por,aprovado_em) VALUES (?,?,?,?,?,?)", (novo_id(), "SITUACAO_HABILITACAO", k, v, ids["admin"], t))
    vistos = {}; diverg = 0; importadas = 0
    for n, row in enumerate(dados, start=2):
        lid = novo_id(); sit = row[i_sit].strip().lower(); nusp = row[i_nusp].strip(); nome = row[i_nome].strip()
        problema = None
        if sit not in mapa: problema = ("VALOR_DESCONHECIDO", f"situação '{row[i_sit]}' sem mapeamento aprovado")
        elif not nusp.isdigit(): problema = ("FORMATO_INVALIDO", "nº USP não numérico")
        elif nusp in vistos and vistos[nusp] != nome: problema = ("CONFLITO_IDENTIDADE", "mesmo nº USP com nomes diferentes")
        vistos.setdefault(nusp, nome)
        ex(c, "INSERT INTO mig_linha_origem (id,lote_id,linha_numero,chave_origem,linha_sha256,entidade_tipo,entidade_id,situacao) VALUES (?,?,?,?,?,?,?,?)",
           (lid, lote, n, row[cab.index("Registro ID")] or None, sha256(canon(row)), "sol_solicitacao", None if problema else novo_id(), "DIVERGENTE" if problema else "IMPORTADA"))
        if problema:
            diverg += 1
            ex(c, "INSERT INTO mig_divergencia (id,lote_id,linha_origem_id,codigo,descricao,bloqueante,situacao) VALUES (?,?,?,?,?,1,'ABERTA')", (novo_id(), lote, lid, *problema))
        else: importadas += 1
    bloqueio = None
    if diverg:
        bloqueio = espera("DIVERGENCIA_BLOQUEANTE_ABERTA", ex, c, "UPDATE mig_lote SET situacao='APLICADO', aplicado_em=?, versao=versao+1 WHERE id=?", (t, lote))
    cods = c.execute("SELECT codigo, count(*) FROM mig_divergencia GROUP BY codigo").fetchall()
    return f"linhas={len(dados)} importáveis={importadas} divergentes={diverg} {dict(cods)} aplicar={'bloqueado: ' + bloqueio if bloqueio else 'livre'}"

# ============================ DESEMPENHO / CUSTO (medição local) ============================
@caso("V-PERF-01", "desempenho", "custo por submissão e por transição: tempo local e linhas gravadas (insumo para cotas D1)")
def _():
    p = "/tmp/gradip_grok_perf.db"; c = criar_banco(p); ids = semear(c, n_alunos=1000)
    base = contagem_linhas(c); tempos = []
    for i in range(1000):
        t = time.perf_counter(); sub_exc(c, ids, aluno_idx=i); tempos.append((time.perf_counter() - t) * 1000)
    meio = contagem_linhas(c)
    rows_sub = {k: meio[k] - base[k] for k in meio if meio[k] != base[k]}
    sids = [r[0] for r in c.execute("SELECT id FROM sol_solicitacao")]
    tt = []
    for sid in sids[:500]:
        t = time.perf_counter(); S.transicionar(c, ids["operador"], sid, "CONCLUIDO", 1, "k-" + novo_id()); tt.append((time.perf_counter() - t) * 1000)
    fim = contagem_linhas(c)
    rows_tr = {k: fim[k] - meio[k] for k in fim if fim[k] != meio[k]}
    t = time.perf_counter(); pend = c.execute("SELECT * FROM sol_pendencias_por_tipo").fetchall(); q = (time.perf_counter() - t) * 1000
    plan = " | ".join(r[3] for r in c.execute("EXPLAIN QUERY PLAN SELECT id FROM sol_solicitacao WHERE tipo_codigo='EXCLUSAO_DISCIPLINAS' AND estado_codigo='PENDENTE' ORDER BY submetida_em LIMIT 50"))
    c.close(); tam = os.path.getsize(p) + (os.path.getsize(p + "-wal") if os.path.exists(p + "-wal") else 0)
    q95 = lambda xs: sorted(xs)[int(len(xs) * .95) - 1]
    return (f"submissão: média={statistics.mean(tempos):.2f}ms p95={q95(tempos):.2f}ms; linhas inseridas/submissão={ {k: v/1000 for k, v in rows_sub.items()} }; "
            f"transição: média={statistics.mean(tt):.2f}ms p95={q95(tt):.2f}ms; linhas inseridas/transição={ {k: v/500 for k, v in rows_tr.items()} }; "
            f"pendências={q:.2f}ms; plano_fila='{plan}'; arquivo com 1000 pedidos+500 transições={tam/1024:.0f} KiB")

if __name__ == "__main__":
    log(f"GRADIP — verificação independente (Grok) — {agora()} UTC")
    log(f"Python {platform.python_version()} · SQLite {sqlite3.sqlite_version} · {platform.system()} {platform.machine()}")
    log("Somente dados sintéticos. Nenhum recurso de nuvem.\n")
    for r in REG: r()
    ok = sum(1 for r in RES if r["ok"]); log(f"\nTOTAL: {ok}/{len(RES)} PASS")
    porcat = {}
    for r in RES: porcat.setdefault(r["categoria"], [0, 0]); porcat[r["categoria"]][0] += r["ok"]; porcat[r["categoria"]][1] += 1
    for k, (a, b) in porcat.items(): log(f"  {k}: {a}/{b}")
    open(os.path.join(AQUI, "saida_verificacao.txt"), "w", encoding="utf-8").write("\n".join(SAIDA) + "\n")
    json.dump({"sqlite": sqlite3.sqlite_version, "python": platform.python_version(), "total": len(RES), "pass": ok, "casos": RES},
              open(os.path.join(AQUI, "resultado.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    sys.exit(0 if ok == len(RES) else 1)
