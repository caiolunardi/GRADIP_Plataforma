#!/usr/bin/env python3
"""Confronto do mandato 03, caso CC-F1: as regras de f1_regras.json sondadas na proposta
Grok (PR #1, 1e6297b), com a camada de serviço de referência do próprio autor
(G_verificacao/servico.py, lib.py, dados_sinteticos.py) num SQLite em memória com dados sintéticos.
Uso: python3 f1_grok.py <caminho de G_verificacao>"""
import sys, os, json, sqlite3, platform
G = os.path.abspath(sys.argv[1]); sys.path.insert(0, G)
from lib import criar_banco, batch, agora, novo_id, ErroBanco
from dados_sinteticos import semear
import servico as S

PROPOSTA, SHA = "Grok", "1e6297bf4290071979ab0407c38d3e238af6b0c3"
R = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "f1_regras.json"), encoding="utf-8"))
SAIDA = []
def reg(regra, onde, sondagem, observado, classe, fonte):
    enunciado, citacao = R["regras"][regra]
    r = {"proposta": PROPOSTA, "sha": SHA, "caso": "CC-F1", "regra": regra, "legado": f"{citacao} @ {R['legado'][:7]}", "enunciado": enunciado,
         "onde": onde, "sondagem": sondagem, "observado": observado, "classe": classe, "fonte": fonte}
    SAIDA.append(r); print(json.dumps(r, ensure_ascii=False))
def novo():
    c = criar_banco(); ids = semear(c, n_alunos=10); return c, ids
def um(c, sql, p=()):
    x = c.execute(sql, p).fetchone(); return x[0] if x else None
def tentar(fn, *a, **k):
    try: return True, fn(*a, **k)
    except ErroBanco as e: return False, e.codigo
def tt(c, ids, aluno=0, ano=2024, contato=None, confirmado=False):
    return tentar(S.submeter, c, ids["alunos"][aluno], "TRANCAMENTO_TOTAL", "2027-1", {}, "k-" + novo_id(),
                  detalhe=("sol_det_trancamento_total", {"ano_ingresso": ano, "email_contato_id": contato, "justificativa": None}), confirmado=confirmado)
def trans(c, ids, sid, para, versao, quem="operador", motivo=None):
    return tentar(S.transicionar, c, ids[quem], sid, para, versao, "k-" + novo_id(), motivo=motivo)
CAT = "F_DDL/30_catalogo_base.sql"; REGRAS = "B_CATALOGO_REGRAS.md"

# FL-01: estados e transições do tipo.
c, ids = novo()
estados = um(c, "SELECT group_concat(codigo) FROM (SELECT codigo FROM sol_estado WHERE tipo_codigo = 'TRANCAMENTO_TOTAL' ORDER BY ordem)")
transicoes = [list(x) for x in c.execute("SELECT de_codigo, para_codigo, permissao_codigo FROM sol_transicao WHERE tipo_codigo = 'TRANCAMENTO_TOTAL' ORDER BY de_codigo, para_codigo")]
ok, r = tt(c, ids); ok_ind, x_ind = trans(c, ids, r["id"], "INDEFERIDO", 1, motivo="motivo ficticio")
reg("FL-01", "catálogo sol_estado e sol_transicao, conferido no batch", "estados e transições do tipo; indeferimento pelo operador",
    {"estados": estados, "transicoes": transicoes, "indeferimento": {"ok": ok_ind, "resposta": x_ind}},
    "FIEL" if estados == "PENDENTE,CONCLUIDO" else "DIVERGENTE", f"{CAT} L129–132, L152–156; L_RISCOS_PENDENCIAS.md L10 (P-02 não cobre o Trancamento Total)")

# FL-02: concluir e reabrir pelo serviço.
c, ids = novo(); ok, r = tt(c, ids); sid = r["id"]
trans(c, ids, sid, "CONCLUIDO", 1); concluido = um(c, "SELECT concluido_em FROM sol_solicitacao WHERE id = ?", (sid,))
ok_re, x_re = trans(c, ids, sid, "PENDENTE", 2, motivo="reabertura ficticia")
depois = c.execute("SELECT estado_codigo, concluido_em FROM sol_solicitacao WHERE id = ?", (sid,)).fetchone()
reg("FL-02", "serviço (transicionar: concluido_em só em estado terminal)", "conclusão e reabertura com motivo",
    {"concluidoEm": concluido, "reabertura": {"ok": ok_re, "resposta": x_re}, "depois": {"estado": depois[0], "concluido_em": depois[1]}},
    "FIEL" if ok_re and depois[0] == "PENDENTE" and depois[1] is None else "DIVERGENTE", f"G_verificacao/servico.py L110–112; {REGRAS} L77 (SOL-09, P-09 aberta entre tipos)")

# FL-03: ciência. O serviço grava sol_versao sem declaracoes_json.
c, ids = novo(); ok, r = tt(c, ids)
decl = um(c, "SELECT declaracoes_json FROM sol_versao WHERE solicitacao_id = ?", (r["id"],)) if ok else None
reg("FL-03", "registrada (SOL-19, sol_versao.declaracoes_json); não imposta pelo DDL nem pelo serviço", "envio sem declaração de ciência",
    {"envio": ok, "declaracoesJson": decl}, "PREVISTO" if ok and decl is None else "FIEL", f"{REGRAS} L87 (SOL-19); F_DDL/06_per_sol.sql L160; G_verificacao/servico.py L61")

# FL-04: política de duplicidade CONFIRMAR, no batch.
c, ids = novo(); tt(c, ids); ok2, x2 = tt(c, ids); ok3, x3 = tt(c, ids, confirmado=True)
reg("FL-04", "batch (sys_assercao DUPLICIDADE pela politica_duplicidade do tipo)", "segundo pedido pendente sem e com confirmação",
    {"semConfirmacao": {"ok": ok2, "resposta": x2}, "comConfirmacao": {"ok": ok3}},
    "FIEL" if (not ok2) and x2 == "DUPLICIDADE" and ok3 else "DIVERGENTE", f"G_verificacao/servico.py L47–54; {CAT} L117; {REGRAS} L72 (SOL-04, P-07)")

# FL-05 e FL-06: ano de ingresso e contato.
c, ids = novo(); ok90, _ = tt(c, ids, ano=1990); ok49, x49 = tt(c, ids, aluno=1, ano=1949)
reg("FL-05", "DDL (CHECK 1950..2100); o serviço não valida", "ano 1990; ano 1949", {"ano1990": ok90, "ano1949": {"ok": ok49, "resposta": x49}},
    "DIVERGENTE" if ok90 else "FIEL", "F_DDL/06_per_sol.sql L217")
c, ids = novo(); okc, rc = tt(c, ids, contato=None)
reg("FL-06", "email_contato_id opcional; sem regra no catálogo", "envio com email_contato_id NULL", {"envio": okc},
    "LACUNA" if okc else "FIEL", "F_DDL/06_per_sol.sql L218; A_INVENTARIO_LEGADO.md L169 (a coluna está no inventário)")

# FL-07: recibo como tarefa no batch do envio.
c, ids = novo(); ok, r = tt(c, ids)
jobs = [x[0] for x in c.execute("SELECT tipo FROM int_job WHERE entidade_id = ?", (r["id"],))]
reg("FL-07", "batch do envio (int_job EMAIL_RECIBO)", "um envio", {"tarefas": jobs},
    "FIEL" if jobs == ["EMAIL_RECIBO"] else "DIVERGENTE", "G_verificacao/servico.py L75–77; I_INTEGRACOES_MIGRACAO.md L16")

# FL-08: aviso automático em estado terminal; novo aviso depois de reabrir e concluir de novo.
c, ids = novo(); ok, r = tt(c, ids); sid = r["id"]
trans(c, ids, sid, "CONCLUIDO", 1); a1 = [x[0] for x in c.execute("SELECT tipo FROM int_job WHERE entidade_id = ? ORDER BY criado_em, id", (sid,))]
trans(c, ids, sid, "PENDENTE", 2, motivo="reabertura ficticia"); okc2, _ = trans(c, ids, sid, "CONCLUIDO", 3)
a2 = [x[0] for x in c.execute("SELECT tipo FROM int_job WHERE entidade_id = ? ORDER BY criado_em, id", (sid,))]
reg("FL-08", "batch da transição (int_job EMAIL_TRANSICAO em todo estado terminal)", "conclusão; reabertura; nova conclusão, sem pedir aviso",
    {"depoisDaConclusao": a1, "depoisDaSegundaConclusao": a2, "segundaConclusao": okc2},
    "DIVERGENTE" if a2.count("EMAIL_TRANSICAO") == 2 else "FIEL", "G_verificacao/servico.py L113–116; I_INTEGRACOES_MIGRACAO.md L16")

# FL-09: versão.
c, ids = novo(); ok, r = tt(c, ids); o1, _ = trans(c, ids, r["id"], "CONCLUIDO", 1); o2, x2 = trans(c, ids, r["id"], "CONCLUIDO", 1)
reg("FL-09", "batch (asserção de versão)", "duas conclusões com a versão 1", {"primeira": o1, "segunda": {"ok": o2, "resposta": x2}},
    "FIEL" if o1 and (not o2) and x2 == "CONFLITO_VERSAO" else "DIVERGENTE", f"{REGRAS} L76 (SOL-08)")

# FL-10: o tipo abre por janela; sem janela ativa, o envio é recusado.
c, ids = novo(); modo = um(c, "SELECT modo_abertura FROM sol_tipo WHERE codigo = 'TRANCAMENTO_TOTAL'")
batch(c, [("UPDATE per_janela SET ativa = 0, versao = versao + 1, atualizado_em = ? WHERE tipo_codigo = 'TRANCAMENTO_TOTAL'", (agora(),))])
okj, xj = tt(c, ids)
reg("FL-10", "catálogo (sol_tipo.modo_abertura) conferido no batch", "envio sem janela ativa", {"modoAbertura": modo, "envio": {"ok": okj, "resposta": xj}},
    "DIVERGENTE" if modo == "JANELA" and not okj else "FIEL", f"{CAT} L117; G_verificacao/servico.py L44–46")

# FL-11: autorização na transição.
c, ids = novo(); ok, r = tt(c, ids); okl, xl = trans(c, ids, r["id"], "CONCLUIDO", 1, quem="leitor")
reg("FL-11", "batch (SQL_AUTORIZADO)", "conclusão pelo leitor", {"ok": okl, "resposta": xl},
    "DIFERENCA_DELIBERADA" if (not okl) and xl == "NAO_AUTORIZADO" else "DIVERGENTE", f"{REGRAS} L31 (ACE-10)")

# FL-12: histórico pelo banco.
c, ids = novo(); ok, r = tt(c, ids); trans(c, ids, r["id"], "CONCLUIDO", 1)
hist = [list(x) for x in c.execute("SELECT de_codigo, para_codigo FROM sol_historico_estado WHERE solicitacao_id = ? ORDER BY criado_em", (r["id"],))]
reg("FL-12", "gatilhos trg_sol_historico_* (o banco grava o histórico)", "envio e conclusão", {"historico": hist},
    "DIFERENCA_DELIBERADA" if len(hist) == 2 else "DIVERGENTE", "F_DDL/06_per_sol.sql L141–151")

cont = {}
for r in SAIDA: cont[r["classe"]] = cont.get(r["classe"], 0) + 1
print(json.dumps({"resumo": {"proposta": PROPOSTA, "sha": SHA, "caso": "CC-F1", "regras": len(SAIDA), "classes": cont,
                             "ambiente": {"python": platform.python_version(), "sqlite": sqlite3.sqlite_version}}}, ensure_ascii=False))
