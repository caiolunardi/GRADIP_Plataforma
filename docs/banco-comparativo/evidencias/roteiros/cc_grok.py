#!/usr/bin/env python3
"""Confronto do mandato 03: casos comuns aplicados à proposta Grok (PR #1, 1e6297b).
Usa a camada de serviço de referência do próprio autor (G_verificacao/servico.py, lib.py,
dados_sinteticos.py) num SQLite temporário em memória, com dados sintéticos.
Uso: python3 cc_grok.py <caminho de G_verificacao>"""
import sys, os, json, time, hashlib, sqlite3, platform
G = os.path.abspath(sys.argv[1]); sys.path.insert(0, G)
from lib import criar_banco, batch, agora, novo_id, sha256, canon, ErroBanco
from dados_sinteticos import semear, T0
import servico as S

PROPOSTA, SHA = "Grok", "1e6297bf4290071979ab0407c38d3e238af6b0c3"
RES = []
def registrar(caso, exercido, esperado, observado, passou, **extra):
    r = {"proposta": PROPOSTA, "sha": SHA, "caso": caso, "exercido": exercido, "esperado": esperado, "observado": observado,
         "veredito": "CONFORME" if passou else "NAO_CONFORME", **extra}
    RES.append(r); print(json.dumps(r, ensure_ascii=False))

def novo():
    c = criar_banco(); ids = semear(c, n_alunos=10); return c, ids
def tt(c, ids, aluno=0, chave=None, conteudo=None, confirmado=False):
    return S.submeter(c, ids["alunos"][aluno], "TRANCAMENTO_TOTAL", "2027-1", conteudo if conteudo is not None else {}, chave or ("k-" + novo_id()),
                      detalhe=("sol_det_trancamento_total", {"ano_ingresso": 2024, "email_contato_id": None, "justificativa": None}), confirmado=confirmado)
def um(c, sql, p=()):
    return c.execute(sql, p).fetchone()[0]
def foto(c, sid):
    e, v = c.execute("SELECT estado_codigo, versao FROM sol_solicitacao WHERE id = ?", (sid,)).fetchone()
    return {"estado": e, "versao": v,
            "historico": um(c, "SELECT count(*) FROM sol_historico_estado WHERE solicitacao_id = ?", (sid,)),
            "sucessos": um(c, "SELECT count(*) FROM aud_evento WHERE entidade_id = ? AND resultado = 'OK'", (sid,)),
            "alteracoes": um(c, "SELECT count(*) FROM aud_alteracao"),
            "transitorio": um(c, "SELECT count(*) FROM sys_assercao"),
            "tarefas": um(c, "SELECT count(*) FROM int_job"),
            "idempotencia": um(c, "SELECT count(*) FROM sys_idempotencia"),
            "eventos_total": um(c, "SELECT count(*) FROM aud_evento")}
NEGOCIO = ["estado", "versao", "historico", "sucessos", "alteracoes", "transitorio", "tarefas", "idempotencia"]
def sem_negocio(a, b): return all(a[k] == b[k] for k in NEGOCIO)
def tentar(fn, *a, **k):
    try: return True, fn(*a, **k)
    except ErroBanco as e: return False, e.codigo
def atrib(c, pessoa, papel):
    return um(c, "SELECT id FROM ace_atribuicao WHERE pessoa_id = ? AND papel_codigo = ? AND revogado_em IS NULL", (pessoa, papel))
def concluir(c, ids, sid, chave=None, quem="operador", versao=1, t=None):
    return tentar(S.transicionar, c, ids[quem], sid, "CONCLUIDO", versao, chave or ("k-" + novo_id()), t=t)

# ---------------- A. Autorização e vigência ----------------
c, ids = novo(); r = tt(c, ids); a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"]); d = foto(c, r["id"])
registrar("CC-A0", "transição PENDENTE→CONCLUIDO pelo operador (EQUIPE_OPERADOR, GLOBAL) com a versão 1", "sucesso; v1→v2; +1 histórico; +1 evento OK; +1 tarefa (terminal)",
          {"ok": ok, "resposta": x, "antes": a, "depois": d}, ok and d["estado"] == "CONCLUIDO" and d["versao"] == 2 and d["historico"] == a["historico"] + 1 and d["sucessos"] == a["sucessos"] + 1 and d["transitorio"] == 0)

c, ids = novo(); r = tt(c, ids); previa = S.pode(c, ids["operador"], "solicitacao.tratar", escopo="TRANCAMENTO_TOTAL")
aid = atrib(c, ids["operador"], "EQUIPE_OPERADOR")
batch(c, [("UPDATE ace_atribuicao SET revogado_em = ?, revogado_por = ?, versao = versao + 1 WHERE id = ?", (agora(), ids["admin"], aid))])
a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"]); d = foto(c, r["id"])
registrar("CC-A1", "pode() verdadeiro; atribuição do operador revogada; mesma transição", "recusa NAO_AUTORIZADO no batch; nada do negócio muda (registro da recusa anotado à parte)",
          {"previa": previa, "ok": ok, "resposta": x, "antes": a, "depois": d, "recusaAuditada": d["eventos_total"] > a["eventos_total"]},
          previa and not ok and x == "NAO_AUTORIZADO" and sem_negocio(a, d), observacao="A recusa não deixa evento: o batch é desfeito e servico.py não grava ACE de recusa.")

# CC-A2: vigência vence entre a checagem e a decisão. O serviço compara com o instante t do Worker.
def preparar_a2():
    c, ids = novo(); r = tt(c, ids); aid = atrib(c, ids["operador"], "EQUIPE_OPERADOR")
    fim = agora(0.7); batch(c, [("UPDATE ace_atribuicao SET valido_ate = ?, versao = versao + 1 WHERE id = ?", (fim, aid))])
    return c, ids, r, fim
c, ids, r, fim = preparar_a2(); t_worker = agora(); previa = S.pode(c, ids["operador"], "solicitacao.tratar", quando=t_worker, escopo="TRANCAMENTO_TOTAL")
time.sleep(1.0); a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"], t=t_worker); d = foto(c, r["id"]); decisao = agora()
c2, ids2, r2, fim2 = preparar_a2(); time.sleep(1.0); ok2, x2 = concluir(c2, ids2, r2["id"])
registrar("CC-A2", f"valido_ate {fim}; t do Worker {t_worker} (capturado antes da latência); batch executado em {decisao}", "recusa: a atribuição já venceu no instante da decisão; nada muda",
          {"previa": previa, "ok": ok, "resposta": x, "antes": a, "depois": d, "controle_t_novo": {"ok": ok2, "resposta": x2}},
          (not ok) and sem_negocio(a, d),
          observacao="servico.transicionar compara valido_ate com o t que o Worker passa ao batch; com o t capturado antes do vencimento, a escrita passa depois dele. Mesmo resíduo que a reauditoria apontou na entrega a5e58d5 da Claude. Ajuste: a guarda ler o relógio do banco.")

c, ids = novo(); r = tt(c, ids)
ident = um(c, "SELECT id FROM pes_identificador WHERE pessoa_id = ? AND tipo = 'EMAIL_USP'", (ids["operador"],))
exp = agora(0.7); batch(c, [("INSERT INTO ace_sessao (id, pessoa_id, sessao_hash, emissor, identificador_id, criada_em, expira_em) VALUES (?,?,?,?,?,?,?)",
                             (novo_id(), ids["operador"], "c" * 64, "https://emissor.exemplo.invalid", ident, agora(-60), exp))])
time.sleep(1.0); a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"]); d = foto(c, r["id"])
registrar("CC-A3", f"sessão do operador em ace_sessao com expira_em {exp}; transição ~1 s depois, com t novo", "recusa por sessão expirada; nada muda",
          {"ok": ok, "resposta": x, "antes": a, "depois": d}, (not ok) and sem_negocio(a, d),
          observacao="ace_sessao existe, mas servico.transicionar não recebe nem confere a sessão no batch; a validade da sessão fica fora da decisão de escrita.")

c, ids = novo(); r = tt(c, ids); a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"], quem="leitor"); d = foto(c, r["id"])
registrar("CC-A4a", "transição pelo leitor (EQUIPE_LEITOR, sem solicitacao.tratar)", "recusa; nada muda", {"ok": ok, "resposta": x}, (not ok) and x == "NAO_AUTORIZADO" and sem_negocio(a, d))
c, ids = novo(); r = tt(c, ids); a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"], quem="operador_exc"); d = foto(c, r["id"])
outra = novo_id(); batch(c, [("INSERT INTO ace_atribuicao (id, pessoa_id, papel_codigo, escopo_tipo, escopo_ref, valido_desde, motivo, concedido_por, concedido_em) VALUES (?,?,?,?,?,?,?,?,?)",
                              (outra, ids["sem_papel"], "EQUIPE_OPERADOR", "UNIDADE", ids["dep_a"], T0, "escopo por unidade (confronto)", ids["admin"], T0))])
ok_u, x_u = concluir(c, ids, r["id"], quem="sem_papel"); d2 = foto(c, r["id"])
registrar("CC-A4b", "transição do TT pelo operador com escopo SOL_TIPO=EXCLUSAO_DISCIPLINAS; e por operador com escopo UNIDADE", "recusa nos dois; nada muda",
          {"escopoTipo": {"ok": ok, "resposta": x}, "escopoUnidade": {"ok": ok_u, "resposta": x_u}}, (not ok) and (not ok_u) and sem_negocio(a, d2),
          observacao="sol_solicitacao não tem unidade; transicionar só aceita escopo GLOBAL ou SOL_TIPO, então a dimensão UNIDADE nega sempre em pedidos.")

c, ids = novo(); r = tt(c, ids); k = "k-" + novo_id(); concluir(c, ids, r["id"], chave=k); a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"], chave=k); d = foto(c, r["id"])
registrar("CC-A5", "mesma transição repetida com a mesma chave depois do sucesso", "resposta registrada; nenhuma escrita nova",
          {"ok": ok, "resposta": x, "antes": a, "depois": d}, ok and x.get("repetida") is True and sem_negocio(a, d))

# ---------------- B. Atomicidade ----------------
c, ids = novo(); r = tt(c, ids); k = "k-" + novo_id()
c.execute(f"CREATE TRIGGER teste_falha_historico BEFORE INSERT ON sol_historico_estado WHEN NEW.solicitacao_id = '{r['id']}' AND NEW.para_codigo = 'CONCLUIDO' BEGIN SELECT RAISE(ABORT, 'FALHA_DE_TESTE_HISTORICO'); END")
a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"], chave=k); d = foto(c, r["id"]); c.execute("DROP TRIGGER teste_falha_historico")
ok2, x2 = concluir(c, ids, r["id"], chave=k); z = foto(c, r["id"])
registrar("CC-B1", "gatilho de teste aborta a gravação do histórico (gatilho do UPDATE de estado); depois, a mesma chave é refeita", "rollback total; refazer dá sucesso uma vez",
          {"primeira": {"ok": ok, "erro": x}, "antes": a, "depoisDaFalha": d, "refeita": ok2, "depoisDeRefazer": z},
          (not ok) and sem_negocio(a, d) and ok2 and z["versao"] == 2 and z["historico"] == a["historico"] + 1 and z["transitorio"] == 0)
c, ids = novo(); r = tt(c, ids); k = "k-" + novo_id()
c.execute("CREATE TRIGGER teste_falha_tarefa BEFORE INSERT ON int_job WHEN NEW.tipo = 'EMAIL_TRANSICAO' BEGIN SELECT RAISE(ABORT, 'FALHA_DE_TESTE_TAREFA'); END")
a = foto(c, r["id"]); ok, x = concluir(c, ids, r["id"], chave=k); d = foto(c, r["id"]); c.execute("DROP TRIGGER teste_falha_tarefa")
ok2, x2 = concluir(c, ids, r["id"], chave=k); z = foto(c, r["id"])
registrar("CC-B2", "gatilho de teste aborta a criação da tarefa externa (int_job EMAIL_TRANSICAO), depois do UPDATE e do histórico", "rollback total; sem tarefa; refazer cria uma tarefa",
          {"primeira": {"ok": ok, "erro": x}, "antes": a, "depoisDaFalha": d, "refeita": ok2, "depoisDeRefazer": z},
          (not ok) and sem_negocio(a, d) and ok2 and z["tarefas"] == a["tarefas"] + 1)

# ---------------- C. Idempotência e concorrência ----------------
def contagem_envio(c):
    return {"pedidos": um(c, "SELECT count(*) FROM sol_solicitacao WHERE tipo_codigo = 'TRANCAMENTO_TOTAL'"),
            "protocolos": um(c, "SELECT group_concat(protocolo) FROM sol_solicitacao WHERE tipo_codigo = 'TRANCAMENTO_TOTAL'"),
            "numeros": um(c, "SELECT coalesce(max(ultimo), 0) FROM sol_protocolo_seq WHERE tipo_codigo = 'TRANCAMENTO_TOTAL'"),
            "recibos": um(c, "SELECT count(*) FROM int_job WHERE tipo = 'EMAIL_RECIBO'"),
            "eventos": um(c, "SELECT count(*) FROM aud_evento WHERE codigo = 'SOLICITACAO.CRIAR'")}
c, ids = novo(); k = "k-" + novo_id(); r1 = tt(c, ids, chave=k); r2 = tt(c, ids, chave=k); n = contagem_envio(c)
registrar("CC-C1", "envio de TT repetido com a mesma chave e o mesmo corpo", "mesma resposta (id e protocolo); um pedido, um número, um recibo, um evento",
          {"primeira": r1, "segunda": r2, "depois": n}, r2.get("repetida") is True and r1["id"] == r2["id"] and n["pedidos"] == 1 and n["numeros"] == 1 and n["recibos"] == 1 and n["eventos"] == 1)
c, ids = novo(); k = "k-" + novo_id(); tt(c, ids, chave=k, confirmado=True); a = contagem_envio(c)
ok, x = tentar(tt, c, ids, chave=k, conteudo={"outro": 1}, confirmado=True); b = contagem_envio(c)
# Corrida: a leitura prévia da segunda requisição acontece antes do commit da primeira (emulada).
original = S._idem_pre; S._idem_pre = lambda c_, e, ch, corpo: (sha256(canon(corpo)), None)
ok_c, x_c = tentar(tt, c, ids, chave=k, conteudo={"corrida": 1}, confirmado=True); S._idem_pre = original; z = contagem_envio(c)
registrar("CC-C2", "mesma chave com corpo divergente; e corrida em que a leitura prévia não vê o registro do outro", "recusa tipada de divergência; nenhuma escrita",
          {"sequencial": {"ok": ok, "resposta": x}, "corrida": {"ok": ok_c, "resposta": x_c}, "antes": a, "depois": z},
          # Critério comum às três (ver cc_claude.mjs): divergência sequencial tipada e nada gravado; na corrida, sem escrita dupla.
          (not ok) and x == "IDEMPOTENCIA_CORPO_DIFERENTE" and (not ok_c) and a == z, corridaTipada=(x_c != "UNIQUE"),
          observacao="Na corrida, a chave primária de sys_idempotencia desfaz o batch inteiro (sem escrita dupla), mas a resposta é UNIQUE genérica, não a divergência; a conferência do corpo é uma leitura fora do batch.")
c, ids = novo(); r = tt(c, ids); a = foto(c, r["id"]); o1, x1 = concluir(c, ids, r["id"]); o2, x2 = concluir(c, ids, r["id"]); d = foto(c, r["id"])
registrar("CC-C3", "duas transições com a mesma versão lida (1) e chaves diferentes", "uma passa e a outra recebe conflito de versão tipado; um histórico",
          {"primeira": o1, "segunda": x2, "depois": d}, o1 and (not o2) and x2 == "CONFLITO_VERSAO" and d["versao"] == 2 and d["historico"] == a["historico"] + 1)

# ---------------- D. Evolução e migração ----------------
def resumo(c, t):
    linhas = sorted(json.dumps(list(r), ensure_ascii=False, default=str) for r in c.execute(f'SELECT * FROM "{t}"'))
    return {"n": len(linhas), "sha256": hashlib.sha256("\n".join(linhas).encode()).hexdigest()}
def tabelas(c): return [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
def filhas(c, t): return [x for x in tabelas(c) if x != t and any(fk[2] == t for fk in c.execute(f'PRAGMA foreign_key_list("{x}")'))]
def fecho(c, t):
    vistos, fila = set(), [t]
    while fila:
        x = fila.pop(0)
        for f in filhas(c, x):
            if f not in vistos and f != t: vistos.add(f); fila.append(f)
    return sorted(vistos)
def retrato(c, t): return {x: resumo(c, x) for x in [t] + fecho(c, t)}
def iguais(a, b): return all(k in b and a[k] == b[k] for k in a)
def objetos(c, t): return c.execute("SELECT type, name, sql FROM sqlite_master WHERE tbl_name = ? AND type IN ('index','trigger') AND sql IS NOT NULL ORDER BY type, name", (t,)).fetchall()
def colunas(c, t): return ", ".join(f'"{r[1]}"' for r in c.execute(f'PRAGMA table_xinfo("{t}")') if r[6] == 0)
def roda(c, script):
    try: c.executescript(script); return None
    except sqlite3.Error as e:
        if c.in_transaction: c.execute("ROLLBACK")
        return str(e)
def mesmo_nome(c, t, nova, extra="", falha_tardia=False):
    cols = colunas(c, t); objs = objetos(c, t)
    partes = ["BEGIN", "PRAGMA defer_foreign_keys = ON", f'CREATE TABLE "{t}__copia" AS SELECT {cols} FROM "{t}"', f'DROP TABLE "{t}"', nova,
              f'INSERT INTO "{t}" ({cols}) SELECT {cols} FROM "{t}__copia"', f'DROP TABLE "{t}__copia"'] + [o[2] for o in objs]
    if extra: partes.append(extra)
    if falha_tardia: partes += ['CREATE TABLE "__falha_de_teste" (x INTEGER CHECK (x > 0))', 'INSERT INTO "__falha_de_teste" VALUES (0)']
    return ";\n".join(partes + ["COMMIT"]) + ";"
def renomeando(c, t, nova_com_nome):
    cols = colunas(c, t); objs = objetos(c, t)
    return ";\n".join(["BEGIN", "PRAGMA defer_foreign_keys = ON", nova_com_nome, f'INSERT INTO "{t}__nova" ({cols}) SELECT {cols} FROM "{t}"', f'DROP TABLE "{t}"',
                       f'ALTER TABLE "{t}__nova" RENAME TO "{t}"'] + [o[2] for o in objs] + ["COMMIT"]) + ";"

LINHAS, INVALIDAS = 40, [7, 19, 33]
fonte = [{"linha": i + 2, "chave": f"TT-FICT-{i + 1:04d}", "ingresso": 1890 if (i + 1) in INVALIDAS else 2015 + (i % 8),
          "status": "Concluído" if i % 3 == 0 else "Pendente", "carimbo": f"2025-01-{(i % 28) + 1:02d}T12:00:00.000Z"} for i in range(LINHAS)]
snapshot = sha256(canon(fonte))
def carga(c, ids, falhar_na_linha=None):
    lote = novo_id(); cmds = [("INSERT INTO mig_lote (id, origem_chave, aba, extracao_sha256, situacao, linhas_lidas, iniciado_por, criado_em) VALUES (?,?,?,?,?,?,?,?)",
                               (lote, "TRT_FICTICIA", "Respostas", snapshot, "CARREGADO", LINHAS, ids["admin"], agora()))]
    seq = 0
    for i, f in enumerate(fonte):
        lid = novo_id()
        if falhar_na_linha == f["linha"]:
            cmds.append(("INSERT INTO tabela_inexistente_falha_de_teste VALUES (1)", ())); continue
        if (i + 1) in INVALIDAS:
            cmds.append(("INSERT INTO mig_linha_origem (id, lote_id, linha_numero, chave_origem, linha_sha256, situacao) VALUES (?,?,?,?,?,?)", (lid, lote, f["linha"], f["chave"], sha256(canon(f)), "DIVERGENTE")))
            cmds.append(("INSERT INTO mig_divergencia (id, lote_id, linha_origem_id, codigo, descricao, bloqueante, situacao) VALUES (?,?,?,?,?,?,?)", (novo_id(), lote, lid, "FORMATO_INVALIDO", "Ano de ingresso fora do domínio (fictício).", 0, "ABERTA")))
            continue
        seq += 1; sid = novo_id(); est = "CONCLUIDO" if f["status"] == "Concluído" else "PENDENTE"; aluno = ids["alunos"][i % len(ids["alunos"])]
        cmds.append(("""INSERT INTO sol_solicitacao (id, tipo_codigo, solicitante_id, semestre_id, protocolo, estado_codigo, submetida_em, concluido_em, origem, atualizado_por, criado_em, atualizado_em)
                        VALUES (?,?,?,?,?,?,?,?,'MIGRACAO',?,?,?)""", (sid, "TRANCAMENTO_TOTAL", aluno, "2027-1", f"TTO-20251-{seq:05d}", est, f["carimbo"], f["carimbo"] if est == "CONCLUIDO" else None, ids["admin"], f["carimbo"], f["carimbo"])))
        cmds.append(("INSERT INTO sol_det_trancamento_total (solicitacao_id, ano_ingresso) VALUES (?,?)", (sid, f["ingresso"])))
        cmds.append(("INSERT INTO mig_linha_origem (id, lote_id, linha_numero, chave_origem, linha_sha256, entidade_tipo, entidade_id, situacao) VALUES (?,?,?,?,?,?,?,?)", (lid, lote, f["linha"], f["chave"], sha256(canon(f)), "sol_solicitacao", sid, "IMPORTADA")))
    try: batch(c, cmds); return None
    except ErroBanco as e: return str(e.original or e.codigo)
c, ids = novo()
contar = lambda: {"migrados": um(c, "SELECT count(*) FROM sol_solicitacao WHERE origem = 'MIGRACAO'"), "linhagem": um(c, "SELECT count(*) FROM mig_linha_origem WHERE situacao = 'IMPORTADA'"),
                  "divergencias": um(c, "SELECT count(*) FROM mig_divergencia"), "lotes": um(c, "SELECT count(*) FROM mig_lote")}
e1 = carga(c, ids, falhar_na_linha=fonte[-2]["linha"]); c1 = contar(); e2 = carga(c, ids); c2 = contar(); e3 = carga(c, ids); c3 = contar()
# Histórico dos pedidos migrados: linhas de sol_historico_estado e quantas guardam a data da fonte (critério comum às três).
n_h, legado_h, de_h, ate_h = c.execute("""SELECT count(*), coalesce(sum(h.criado_em = s.submetida_em), 0), min(h.criado_em), max(h.criado_em)
    FROM sol_historico_estado h JOIN sol_solicitacao s ON s.id = h.solicitacao_id WHERE s.origem = 'MIGRACAO'""").fetchone()
hist = {"n": n_h, "comDataDoLegado": legado_h, "de": de_h, "ate": ate_h}
registrar("CC-D1-carga", f"carga fictícia de {LINHAS} linhas do TT (3 inválidas) por mig_lote, com linhagem e divergências; falha injetada; carga; reaplicação do mesmo instantâneo",
          "falha: nada fica; carga: 37 pedidos + 37 linhagens + 3 divergências; reaplicação: recusada sem duplicar; histórico dos migrados com a data do legado",
          {"falha": {"erro": e1, "depois": c1}, "carga": {"erro": e2, "depois": c2},
           "reaplicacao": {"erro": e3, "depois": c3, "barradaPor": "UNIQUE de sol_solicitacao.protocolo, que o carregador deriva da ordem das linhas (mig_lote aceita o mesmo extracao_sha256)"},
           "historicoMigrado": hist},
          bool(e1) and c1["migrados"] == 0 and (not e2) and c2["migrados"] == LINHAS - 3 and bool(e3) and c3["migrados"] == c2["migrados"]
          and hist["n"] > 0 and hist["comDataDoLegado"] == hist["n"],
          observacao="O esquema não impede registrar o mesmo instantâneo outra vez (mig_lote não tem unicidade por extracao_sha256); a reaplicação foi barrada pela unicidade do protocolo, que este carregador deriva da ordem das linhas. A garantia é do carregador, não do esquema.")
r = tt(c, ids, confirmado=True); concluir(c, ids, r["id"])
t = "sol_solicitacao"; antes = retrato(c, t); objs_antes = objetos(c, t); def_antes = um(c, "SELECT sql FROM sqlite_master WHERE name = ?", (t,))
ALVO = "origem IN ('API','MIGRACAO')"; nova = def_antes.replace(ALVO, "origem IN ('API','MIGRACAO','BALCAO')"); assert nova != def_antes
e_ren = roda(c, renomeando(c, t, nova.replace("CREATE TABLE sol_solicitacao", 'CREATE TABLE "sol_solicitacao__nova"', 1))); apos_ren = retrato(c, t)
e_rev = roda(c, mesmo_nome(c, t, nova, falha_tardia=True)); apos_rev = retrato(c, t); def_rev = um(c, "SELECT sql FROM sqlite_master WHERE name = ?", (t,))
e_ok = roda(c, mesmo_nome(c, t, nova)); depois = retrato(c, t); objs_depois = objetos(c, t)
fk = c.execute("PRAGMA foreign_key_check").fetchall(); integ = c.execute("PRAGMA integrity_check").fetchone()[0]
r2 = tt(c, ids, aluno=1, confirmado=True); ok_pos, x_pos = concluir(c, ids, r2["id"])
# Valor novo aceito (critério comum às três): pedido PENDENTE com a origem nova.
valor_novo = roda(c, f"""INSERT INTO sol_solicitacao (id, tipo_codigo, solicitante_id, semestre_id, protocolo, estado_codigo, submetida_em, origem, atualizado_por, criado_em, atualizado_em)
                  VALUES ('{novo_id()}', 'TRANCAMENTO_TOTAL', '{ids["alunos"][3]}', '2027-1', 'TTO-20271-09000', 'PENDENTE', '{agora()}', 'BALCAO', '{ids["admin"]}', '{agora()}', '{agora()}')""")
# Sondagem comum (anotada à parte): INSERT direto com a origem nova já em estado final. Por último, porque pode ficar no banco.
balcao = roda(c, f"""INSERT INTO sol_solicitacao (id, tipo_codigo, solicitante_id, semestre_id, protocolo, estado_codigo, submetida_em, origem, atualizado_por, criado_em, atualizado_em)
                  VALUES ('{novo_id()}', 'TRANCAMENTO_TOTAL', '{ids["alunos"][2]}', '2027-1', 'TTO-20271-09001', 'CONCLUIDO', '{agora()}', 'BALCAO', '{ids["admin"]}', '{agora()}', '{agora()}')""")
registrar("CC-D1-evolucao", f"reconstrução de sol_solicitacao (filhas diretas {len(filhas(c, t))}; fecho {len(fecho(c, t))}) para ampliar o CHECK de origem, na base populada",
          "receita comum falha sem efeito; falha tardia desfaz tudo; reconstrução preserva linhas, IDs e relações e recria índices e gatilhos; chaves conferidas; valor novo aceito; escrita do serviço intacta (reaplicação e estado final pela origem nova anotados à parte)",
          {"receitaComum": {"erro": e_ren, "nadaMudou": iguais(antes, apos_ren)}, "falhaTardia": {"erro": e_rev, "nadaMudou": iguais(antes, apos_rev) and def_rev == def_antes},
           "procedimentoMesmoNome": {"erro": e_ok, "retratosIguais": iguais(antes, depois), "objetosAntes": len(objs_antes), "objetosDepois": len(objs_depois),
                                      "gatilhosRecriados": [o[1] for o in objs_depois if o[0] == "trigger"], "foreign_key_check": len(fk), "integrity_check": integ},
           "valorNovo": valor_novo, "escritaDoServicoDepois": ok_pos,
           "registroDeMigracao": {"existe": False, "nota": "não há tabela de migrations aplicadas nem checksum no esquema; a reaplicação depende do executor externo (d1_migrations do Wrangler)"},
           "estadoFinalPelaOrigemNova": balcao if balcao else "aceito (os gatilhos de estado inicial só valem para origem = 'API')"},
          bool(e_ren) and iguais(antes, apos_ren) and bool(e_rev) and iguais(antes, apos_rev) and (not e_ok) and iguais(antes, depois) and len(objs_depois) == len(objs_antes) and not fk and integ == "ok"
          and valor_novo is None and ok_pos,
          observacao="O autor não publica procedimento de reconstrução de tabela referenciada (J_EXTENSIBILIDADE.md só diz 'recriar a tabela'); aqui foi aplicado o procedimento de mesmo nome. Os gatilhos de trg_sol_* usam origem = 'API': a origem nova (BALCAO) passa sem a checagem de estado inicial, como mostra o INSERT com estado CONCLUIDO aceito.")

# CC-F1 (fidelidade ao legado) saiu daqui: as mesmas regras do legado são
# sondadas nas três propostas por f1_claude.mjs, f1_grok.py e f1_gpt.mjs.

print(json.dumps({"resumo": {"proposta": PROPOSTA, "sha": SHA, "total": len(RES), "conformes": sum(r["veredito"] == "CONFORME" for r in RES),
                              "naoConformes": [r["caso"] for r in RES if r["veredito"] != "CONFORME"],
                              "ambiente": {"python": platform.python_version(), "sqlite": sqlite3.sqlite_version}}}, ensure_ascii=False))
